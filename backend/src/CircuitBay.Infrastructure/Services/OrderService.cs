using CircuitBay.Application.Common.Exceptions;
using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.Order;
using CircuitBay.Domain.Entities;
using CircuitBay.Domain.Enums;
using CircuitBay.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Security.Cryptography;
using System.Text;

namespace CircuitBay.Infrastructure.Services;

public class OrderService : IOrderService
{
    private readonly AppDbContext _db;
    private readonly ILogger<OrderService> _logger;
    private readonly string _webhookSecret;

    private const decimal FreeShippingThreshold = 100m;
    private const decimal CodFeeJod = 2.000m;

    private static readonly Dictionary<DeliveryZone, (decimal Fee, string EstDays, string Label)> ShippingRates = new()
    {
        { DeliveryZone.AmmanStandard, (3.500m, "2-3 days", "Amman Standard") },
        { DeliveryZone.GovernoratesStandard, (5.000m, "3-5 days", "Governorates Standard") },
        { DeliveryZone.AmmanExpressSameDay, (7.000m, "Same day", "Amman Express (Same Day)") },
        { DeliveryZone.InStorePickup, (0.000m, "Ready in 1h", "In-Store Pickup") },
    };

    public OrderService(AppDbContext db, ILogger<OrderService> logger, IConfiguration config)
    {
        _db = db;
        _logger = logger;
        _webhookSecret = config["Payment:WebhookSecret"]
            ?? throw new InvalidOperationException("Payment:WebhookSecret configuration is required.");
    }

    private const int MaxConcurrencyRetries = 3;

    public async Task<CheckoutResponse> CheckoutAsync(
        CheckoutRequest request, Guid idempotencyKey, string? userId, CancellationToken ct = default)
    {
        var existingOrder = await _db.Orders
            .FirstOrDefaultAsync(o => o.IdempotencyKey == idempotencyKey, ct);
        if (existingOrder != null)
        {
            return new CheckoutResponse(
                existingOrder.Id, existingOrder.OrderNumber,
                existingOrder.SubtotalJod, existingOrder.DiscountJod,
                existingOrder.ShippingJod, existingOrder.TotalJod,
                existingOrder.PaymentStatus.ToString(), existingOrder.Status.ToString(), null);
        }

        for (int attempt = 0; attempt < MaxConcurrencyRetries; attempt++)
        {
            try
            {
                return await ExecuteCheckoutAsync(request, idempotencyKey, userId, ct);
            }
            catch (DbUpdateConcurrencyException) when (attempt < MaxConcurrencyRetries - 1)
            {
                _logger.LogWarning("Checkout concurrency conflict (attempt {Attempt}), retrying...", attempt + 1);
                _db.ChangeTracker.Clear();
            }
            catch (DbUpdateException)
            {
                _db.ChangeTracker.Clear();
                var racedOrder = await _db.Orders
                    .FirstOrDefaultAsync(o => o.IdempotencyKey == idempotencyKey, ct);
                if (racedOrder != null)
                {
                    return new CheckoutResponse(
                        racedOrder.Id, racedOrder.OrderNumber,
                        racedOrder.SubtotalJod, racedOrder.DiscountJod,
                        racedOrder.ShippingJod, racedOrder.TotalJod,
                        racedOrder.PaymentStatus.ToString(), racedOrder.Status.ToString(), null);
                }
                throw;
            }
        }

        throw new ConflictException("Unable to complete checkout due to concurrent inventory changes. Please try again.");
    }

    private async Task<CheckoutResponse> ExecuteCheckoutAsync(
        CheckoutRequest request, Guid idempotencyKey, string? userId, CancellationToken ct)
    {
        var strategy = _db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async () =>
        {
        await using var transaction = await _db.Database.BeginTransactionAsync(ct);
        try
        {
            var variantIds = request.Items.Select(i => i.VariantId).Distinct().ToList();
            var variants = await _db.ProductVariants
                .Include(v => v.Product)
                .Include(v => v.InventoryItems)
                .Where(v => variantIds.Contains(v.Id))
                .ToListAsync(ct);

            var orderItems = new List<OrderItem>();
            decimal subtotal = 0m;
            var reservations = new List<InventoryReservation>();

            foreach (var lineItem in request.Items)
            {
                var variant = variants.FirstOrDefault(v => v.Id == lineItem.VariantId)
                    ?? throw new NotFoundException("ProductVariant", lineItem.VariantId);

                var serverPrice = variant.PriceJod;
                var lineTotal = serverPrice * lineItem.Quantity;
                subtotal += lineTotal;

                orderItems.Add(new OrderItem
                {
                    VariantId = variant.Id,
                    Quantity = lineItem.Quantity,
                    UnitPriceJod = serverPrice,
                    LineTotalJod = lineTotal,
                    SelectedOptions = lineItem.SelectedOptions
                });

                var remaining = lineItem.Quantity;
                var inventoryItems = variant.InventoryItems.OrderByDescending(i => i.AvailableQty).ToList();

                foreach (var inv in inventoryItems)
                {
                    if (remaining <= 0) break;
                    var available = inv.AvailableQty;
                    if (available <= 0) continue;

                    var reserveQty = Math.Min(remaining, available);
                    inv.ReservedQty += reserveQty;
                    remaining -= reserveQty;

                    reservations.Add(new InventoryReservation
                    {
                        VariantId = variant.Id,
                        WarehouseId = inv.WarehouseId,
                        Quantity = reserveQty,
                        ExpiresAt = DateTime.UtcNow.AddMinutes(15),
                        IsConsumed = false
                    });

                    _db.InventoryTransactions.Add(new InventoryTransaction
                    {
                        VariantId = variant.Id,
                        WarehouseId = inv.WarehouseId,
                        Type = InventoryTransactionType.Sale,
                        QuantityChange = -reserveQty,
                        Reference = $"Checkout reservation",
                        Notes = $"IdempotencyKey: {idempotencyKey}"
                    });
                }

                if (remaining > 0)
                    throw new ConflictException($"Insufficient stock for variant {variant.Sku}. Requested {lineItem.Quantity}, available {lineItem.Quantity - remaining}.");
            }

            decimal discountJod = 0m;
            if (!string.IsNullOrWhiteSpace(request.CouponCode))
            {
                var coupon = await _db.Set<Coupon>()
                    .FirstOrDefaultAsync(c =>
                        c.Code == request.CouponCode &&
                        c.IsActive &&
                        (c.ExpiresAt == null || c.ExpiresAt > DateTime.UtcNow), ct);

                if (coupon == null)
                    throw new ConflictException("Invalid or expired coupon code.");

                if (coupon.MaxUsageCount.HasValue && coupon.UsedCount >= coupon.MaxUsageCount.Value)
                {
                    throw new ConflictException("Coupon has reached its maximum usage limit.");
                }
                else if (coupon.MinOrderJod.HasValue && subtotal < coupon.MinOrderJod.Value)
                {
                    throw new ConflictException($"Minimum order of {coupon.MinOrderJod.Value:F3} JOD required for this coupon.");
                }
                else
                {
                        discountJod = coupon.IsPercentage
                            ? subtotal * coupon.Value / 100m
                            : coupon.Value;

                        if (coupon.MaxDiscountJod.HasValue)
                            discountJod = Math.Min(discountJod, coupon.MaxDiscountJod.Value);

                        discountJod = Math.Min(discountJod, subtotal);
                        discountJod = Math.Round(discountJod, 3);

                        coupon.UsedCount++;
                    }
            }

            var afterDiscount = subtotal - discountJod;
            var shippingJod = CalculateShipping(request.DeliveryZone, afterDiscount);
            var codFee = request.PaymentMethod == PaymentMethod.CashOnDelivery ? CodFeeJod : 0m;
            var totalJod = afterDiscount + shippingJod + codFee;

            var orderNumber = GenerateOrderNumber();

            var order = new Order
            {
                OrderNumber = orderNumber,
                IdempotencyKey = idempotencyKey,
                UserId = userId,
                CustomerName = request.CustomerName.Trim(),
                Email = request.Email,
                Phone = request.Phone,
                Address = request.Address,
                City = request.City,
                Notes = request.Notes,
                DeliveryZone = request.DeliveryZone,
                PaymentMethod = request.PaymentMethod,
                PaymentStatus = request.PaymentMethod == PaymentMethod.CashOnDelivery
                    ? PaymentStatus.Pending
                    : PaymentStatus.Pending,
                Status = OrderStatus.Pending,
                SubtotalJod = subtotal,
                DiscountJod = discountJod,
                ShippingJod = shippingJod,
                CodFeeJod = codFee,
                TotalJod = totalJod,
                CouponCode = request.CouponCode,
                Items = orderItems
            };

            _db.Orders.Add(order);
            await _db.SaveChangesAsync(ct);

            foreach (var res in reservations)
            {
                res.OrderId = order.Id;
                _db.InventoryReservations.Add(res);
            }
            await _db.SaveChangesAsync(ct);

            await transaction.CommitAsync(ct);

            _logger.LogInformation("Order {OrderNumber} created for {Total} JOD", orderNumber, totalJod);

            return new CheckoutResponse(
                order.Id, order.OrderNumber,
                subtotal, discountJod, shippingJod, totalJod,
                order.PaymentStatus.ToString(), order.Status.ToString(), null);
        }
        catch
        {
            await transaction.RollbackAsync(ct);
            throw;
        }
        }); // end strategy.ExecuteAsync
    }

    public async Task<OrderDetailDto> GetOrderAsync(int orderId, string? userId, CancellationToken ct = default)
    {
        var order = await _db.Orders
            .Include(o => o.Items).ThenInclude(i => i.Variant).ThenInclude(v => v.Product)
            .FirstOrDefaultAsync(o => o.Id == orderId, ct)
            ?? throw new NotFoundException("Order", orderId);

        if (order.UserId != userId)
            throw new UnauthorizedAccessException("Cannot access this order.");

        return MapOrderDetail(order);
    }

    public async Task<List<OrderSummaryDto>> GetUserOrdersAsync(string userId, CancellationToken ct = default)
    {
        return await _db.Orders
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAt)
            .Select(o => new OrderSummaryDto(
                o.Id, o.OrderNumber, o.Status.ToString(), o.PaymentStatus.ToString(),
                o.TotalJod, o.Items.Count, o.CreatedAt))
            .ToListAsync(ct);
    }

    public async Task ProcessPaymentWebhookAsync(PaymentWebhookRequest request, CancellationToken ct = default)
    {
        if (!request.Timestamp.HasValue)
            throw new UnauthorizedAccessException("Webhook timestamp is required.");

        var webhookTime = DateTimeOffset.FromUnixTimeSeconds(request.Timestamp.Value);
        var drift = DateTimeOffset.UtcNow - webhookTime;
        if (drift.Duration() > TimeSpan.FromMinutes(5))
            throw new UnauthorizedAccessException("Webhook timestamp outside allowed window.");

        var sigPayload = $"{request.OrderNumber}:{request.AmountJod}:{request.Status}:{request.Timestamp}";
        var expectedSig = ComputeHmac(sigPayload);
        if (!CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(expectedSig), Encoding.UTF8.GetBytes(request.Signature)))
        {
            throw new UnauthorizedAccessException("Invalid webhook signature.");
        }

        var order = await _db.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.OrderNumber == request.OrderNumber, ct)
            ?? throw new NotFoundException("Order", request.OrderNumber);

        var newStatus = request.Status.ToLowerInvariant() switch
        {
            "paid" or "success" or "approved" => PaymentStatus.Paid,
            "failed" or "declined" => PaymentStatus.Failed,
            "refunded" => PaymentStatus.Refunded,
            _ => PaymentStatus.Pending
        };

        if (order.PaymentStatus == PaymentStatus.Paid && newStatus != PaymentStatus.Refunded)
            return;

        if (order.PaymentStatus == PaymentStatus.Refunded)
            return;

        if (!string.IsNullOrEmpty(request.PaymentReference) && order.PaymentReference == request.PaymentReference)
            return;

        if (request.AmountJod != order.TotalJod)
            throw new ConflictException($"Webhook amount mismatch: expected {order.TotalJod:F3} JOD, received {request.AmountJod:F3} JOD.");

        await using var transaction = await _db.Database.BeginTransactionAsync(ct);
        try
        {
            order.PaymentStatus = newStatus;
            order.PaymentReference = request.PaymentReference;

            if (newStatus == PaymentStatus.Paid)
            {
                order.Status = OrderStatus.Confirmed;

                var reservations = await _db.InventoryReservations
                    .Where(r => r.OrderId == order.Id && !r.IsConsumed)
                    .ToListAsync(ct);

                foreach (var res in reservations)
                {
                    res.IsConsumed = true;

                    var inv = await _db.InventoryItems
                        .FirstOrDefaultAsync(i =>
                            i.VariantId == res.VariantId && i.WarehouseId == res.WarehouseId, ct);

                    if (inv != null)
                    {
                        inv.ReservedQty = Math.Max(0, inv.ReservedQty - res.Quantity);
                        inv.OnHandQty = Math.Max(0, inv.OnHandQty - res.Quantity);
                    }
                }
            }
            else if (newStatus == PaymentStatus.Failed)
            {
                order.Status = OrderStatus.Cancelled;

                var reservations = await _db.InventoryReservations
                    .Where(r => r.OrderId == order.Id && !r.IsConsumed)
                    .ToListAsync(ct);

                foreach (var res in reservations)
                {
                    var inv = await _db.InventoryItems
                        .FirstOrDefaultAsync(i =>
                            i.VariantId == res.VariantId && i.WarehouseId == res.WarehouseId, ct);

                    if (inv != null)
                        inv.ReservedQty = Math.Max(0, inv.ReservedQty - res.Quantity);

                    _db.InventoryReservations.Remove(res);
                }
            }
            else if (newStatus == PaymentStatus.Refunded)
            {
                order.Status = OrderStatus.Cancelled;
            }

            await _db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
        }
        catch
        {
            await transaction.RollbackAsync(ct);
            throw;
        }
        _logger.LogInformation("Payment webhook processed for order {OrderNumber}: {Status}",
            request.OrderNumber, newStatus);
    }

    public Task<List<ShippingQuoteDto>> GetShippingRatesAsync(decimal subtotalJod, CancellationToken ct = default)
    {
        var rates = ShippingRates.Select(kv => new ShippingQuoteDto(
            kv.Key,
            kv.Value.Label,
            CalculateShipping(kv.Key, subtotalJod),
            kv.Value.EstDays)).ToList();

        return Task.FromResult(rates);
    }

    private static decimal CalculateShipping(DeliveryZone zone, decimal subtotalAfterDiscount)
    {
        if (zone == DeliveryZone.InStorePickup) return 0m;
        if (subtotalAfterDiscount >= FreeShippingThreshold) return 0m;

        return ShippingRates.TryGetValue(zone, out var rate) ? rate.Fee : 5.000m;
    }

    private static string GenerateOrderNumber()
    {
        var timestamp = DateTime.UtcNow.ToString("yyMMdd");
        var uniquePart = Convert.ToHexStringLower(System.Security.Cryptography.RandomNumberGenerator.GetBytes(4));
        return $"CB-{timestamp}-{uniquePart}";
    }

    private string ComputeHmac(string data)
    {
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(_webhookSecret));
        var hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(data));
        return Convert.ToHexStringLower(hash);
    }

    private static OrderDetailDto MapOrderDetail(Order order)
    {
        return new OrderDetailDto(
            order.Id, order.OrderNumber, order.CustomerName,
            order.Email, order.Phone, order.Address, order.City, order.Notes,
            order.DeliveryZone.ToString(), order.PaymentMethod.ToString(),
            order.PaymentStatus.ToString(), order.Status.ToString(),
            order.SubtotalJod, order.DiscountJod, order.ShippingJod, order.TotalJod,
            order.CouponCode, order.PaymentReference, order.CreatedAt,
            order.Items.Select(i => new OrderItemDetailDto(
                i.VariantId, i.Variant.Sku, i.Variant.Product.Name,
                i.Variant.VariantLabel, i.Quantity, i.UnitPriceJod,
                i.LineTotalJod, i.SerialNumber)).ToList());
    }
}
