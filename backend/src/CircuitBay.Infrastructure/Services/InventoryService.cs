using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.Cart;
using CircuitBay.Domain.Enums;
using CircuitBay.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace CircuitBay.Infrastructure.Services;

public class InventoryService : IInventoryService
{
    private readonly AppDbContext _db;
    private readonly ILogger<InventoryService> _logger;

    public InventoryService(AppDbContext db, ILogger<InventoryService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task<CartMergeResponse> MergeCartAsync(CartMergeRequest request, CancellationToken ct = default)
    {
        var variantIds = request.Items.Select(i => i.VariantId).Distinct().ToList();

        var variants = await _db.ProductVariants
            .Include(v => v.Product)
            .Include(v => v.InventoryItems)
            .Where(v => variantIds.Contains(v.Id))
            .ToListAsync(ct);

        var lines = new List<CartLineDto>();
        var groupedItems = request.Items
            .Where(i => i.Quantity > 0)
            .GroupBy(i => i.VariantId)
            .Select(g => new
            {
                VariantId = g.Key,
                Quantity = (int)Math.Min(50L, g.Sum(x => (long)x.Quantity)),
                SelectedOptions = g.FirstOrDefault(x => !string.IsNullOrEmpty(x.SelectedOptions))?.SelectedOptions
            });

        foreach (var item in groupedItems)
        {
            var variant = variants.FirstOrDefault(v => v.Id == item.VariantId);
            if (variant == null) continue;

            var totalAvailable = Math.Max(variant.InventoryItems.Sum(i => i.AvailableQty), 0);
            var qty = totalAvailable > 0
                ? Math.Clamp(item.Quantity, 0, totalAvailable)
                : 0;

            lines.Add(new CartLineDto(
                VariantId: variant.Id,
                Sku: variant.Sku,
                ProductName: variant.Product.Name,
                VariantLabel: variant.VariantLabel,
                ImageUrl: variant.ImageUrl ?? variant.Product.MainImageUrl,
                UnitPriceJod: variant.PriceJod,
                Quantity: qty,
                LineTotalJod: variant.PriceJod * qty,
                AvailableQty: totalAvailable,
                SelectedOptions: item.SelectedOptions));
        }

        var subtotal = lines.Sum(l => l.LineTotalJod);
        return new CartMergeResponse(lines, subtotal);
    }

    public async Task ReleaseExpiredReservationsAsync(CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;

        var strategy = _db.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var transaction = await _db.Database.BeginTransactionAsync(ct);
            try
            {
                var expired = await _db.InventoryReservations
                    .FromSqlInterpolated($@"
                        SELECT * FROM ""InventoryReservations""
                        WHERE NOT ""IsConsumed"" AND ""ExpiresAt"" <= {now}
                        FOR UPDATE SKIP LOCKED")
                    .ToListAsync(ct);

                if (!expired.Any())
                {
                    await transaction.CommitAsync(ct);
                    return;
                }

                var affectedOrderIds = expired
                    .Where(r => r.OrderId.HasValue)
                    .Select(r => r.OrderId!.Value)
                    .Distinct()
                    .ToList();

                var affectedOrders = await _db.Orders
                    .Where(o => affectedOrderIds.Contains(o.Id))
                    .ToDictionaryAsync(o => o.Id, ct);

                var releasedCount = 0;
                foreach (var reservation in expired)
                {
                    // Defense in depth: never release reservations belonging to COD orders
                    if (reservation.OrderId.HasValue &&
                        affectedOrders.TryGetValue(reservation.OrderId.Value, out var order) &&
                        order.PaymentMethod == PaymentMethod.CashOnDelivery)
                    {
                        continue;
                    }

                    var inventoryItem = await _db.InventoryItems
                        .FirstOrDefaultAsync(i =>
                            i.VariantId == reservation.VariantId &&
                            i.WarehouseId == reservation.WarehouseId, ct);

                    if (inventoryItem != null)
                    {
                        inventoryItem.ReservedQty = Math.Max(0, inventoryItem.ReservedQty - reservation.Quantity);
                    }

                    _db.InventoryTransactions.Add(new Domain.Entities.InventoryTransaction
                    {
                        VariantId = reservation.VariantId,
                        WarehouseId = reservation.WarehouseId,
                        Type = InventoryTransactionType.Adjustment,
                        QuantityChange = reservation.Quantity,
                        Reference = $"Reservation expired: {reservation.Id}",
                        Notes = "Auto-released by cleanup job"
                    });

                    _db.InventoryReservations.Remove(reservation);
                    releasedCount++;
                }

                // Cancel non-COD orders that are still Pending/unpaid and had their reservations released
                foreach (var order in affectedOrders.Values)
                {
                    if (order.PaymentMethod != PaymentMethod.CashOnDelivery &&
                        order.Status == OrderStatus.Pending &&
                        order.PaymentStatus == PaymentStatus.Pending)
                    {
                        order.Status = OrderStatus.Cancelled;
                        order.PaymentStatus = PaymentStatus.Failed;

                        if (!string.IsNullOrWhiteSpace(order.CouponCode))
                        {
                            var coupon = await _db.Coupons.FirstOrDefaultAsync(c => c.Code == order.CouponCode, ct);
                            if (coupon != null && coupon.UsedCount > 0)
                                coupon.UsedCount--;
                        }
                    }
                }

                await _db.SaveChangesAsync(ct);
                await transaction.CommitAsync(ct);
                _logger.LogInformation("Released {Count} expired inventory reservations", releasedCount);
            }
            catch
            {
                await transaction.RollbackAsync(ct);
                throw;
            }
        });
    }
}
