using CircuitBay.Application.Common.Exceptions;
using CircuitBay.Domain.Entities;
using CircuitBay.Domain.Enums;
using CircuitBay.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Policy = "RequireStaff")]
public class AdminController : ControllerBase
{
    private readonly AppDbContext _db;

    public AdminController(AppDbContext db) => _db = db;

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard([FromQuery] string period = "today", CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        var since = period switch
        {
            "7d" => now.AddDays(-7),
            "30d" => now.AddDays(-30),
            "90d" => now.AddDays(-90),
            _ => now.Date
        };

        var periodOrders = _db.Orders.Where(o =>
            o.CreatedAt >= since &&
            o.Status != OrderStatus.Cancelled &&
            o.Status != OrderStatus.Refunded);

        var revenue = await periodOrders.SumAsync(o => (decimal?)o.TotalJod, ct) ?? 0m;
        var orderCount = await periodOrders.CountAsync(ct);
        var avgOrderValue = orderCount > 0 ? Math.Round(revenue / orderCount, 3) : 0m;
        var pendingRma = await _db.RmaRequests.CountAsync(r => r.Status == RmaStatus.Submitted || r.Status == RmaStatus.Approved, ct);
        var lowStockCount = await _db.InventoryItems.CountAsync(i => (i.OnHandQty - i.ReservedQty) <= i.ReorderThreshold, ct);
        var activeProducts = await _db.Products.CountAsync(p => p.IsActive, ct);

        var recentOrders = await _db.Orders
            .OrderByDescending(o => o.CreatedAt)
            .Take(8)
            .Select(o => new
            {
                id = o.Id,
                orderNumber = o.OrderNumber,
                customer = o.CustomerName,
                totalJod = o.TotalJod,
                status = o.Status.ToString(),
                paymentStatus = o.PaymentStatus.ToString(),
                itemCount = o.Items.Count,
                createdAt = o.CreatedAt
            })
            .ToListAsync(ct);

        var topProducts = await _db.OrderItems
            .Where(oi => oi.Order.CreatedAt >= since && oi.Order.Status != OrderStatus.Cancelled && oi.Order.Status != OrderStatus.Refunded)
            .GroupBy(oi => oi.Variant.Product.Name)
            .Select(g => new
            {
                name = g.Key,
                sold = g.Sum(x => x.Quantity),
                revenueJod = g.Sum(x => x.LineTotalJod)
            })
            .OrderByDescending(x => x.revenueJod)
            .Take(5)
            .ToListAsync(ct);

        return Ok(new
        {
            period,
            revenueJod = revenue,
            orderCount,
            avgOrderValueJod = avgOrderValue,
            pendingRma,
            lowStockCount,
            activeProducts,
            recentOrders,
            topProducts
        });
    }

    [HttpGet("orders")]
    public async Task<IActionResult> ListOrders(
        [FromQuery] string? status,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _db.Orders.AsQueryable();
        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<OrderStatus>(status, true, out var parsedStatus))
            query = query.Where(o => o.Status == parsedStatus);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(o =>
                o.OrderNumber.ToLower().Contains(term) ||
                o.CustomerName.ToLower().Contains(term) ||
                o.Email.ToLower().Contains(term));
        }

        var totalCount = await query.CountAsync(ct);
        var items = await query
            .OrderByDescending(o => o.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(o => new
            {
                id = o.Id,
                orderNumber = o.OrderNumber,
                customerName = o.CustomerName,
                email = o.Email,
                phone = o.Phone,
                city = o.City,
                status = o.Status.ToString(),
                paymentMethod = o.PaymentMethod.ToString(),
                paymentStatus = o.PaymentStatus.ToString(),
                subtotalJod = o.SubtotalJod,
                discountJod = o.DiscountJod,
                shippingJod = o.ShippingJod,
                codFeeJod = o.CodFeeJod,
                totalJod = o.TotalJod,
                itemCount = o.Items.Count,
                createdAt = o.CreatedAt
            })
            .ToListAsync(ct);

        return Ok(new
        {
            items,
            totalCount,
            page,
            pageSize,
            totalPages = (int)Math.Ceiling(totalCount / (double)pageSize)
        });
    }

    public record UpdateOrderStatusRequest(string Status);

    [HttpPatch("orders/{id:int}/status")]
    public async Task<IActionResult> UpdateOrderStatus(int id, [FromBody] UpdateOrderStatusRequest request, CancellationToken ct)
    {
        if (!Enum.TryParse<OrderStatus>(request.Status, true, out var targetStatus))
            throw new BadRequestException($"Invalid order status: '{request.Status}'.");

        var strategy = _db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync<IActionResult>(async () =>
        {
            await using var tx = await _db.Database.BeginTransactionAsync(ct);
            var order = await _db.Orders
                .Include(o => o.Items)
                .FirstOrDefaultAsync(o => o.Id == id, ct)
                ?? throw new NotFoundException("Order", id);

            var previousStatus = order.Status;
            order.Status = targetStatus;

            var alreadyReversed = previousStatus is OrderStatus.Cancelled or OrderStatus.Refunded;
            var reversing = targetStatus is OrderStatus.Cancelled or OrderStatus.Refunded;
            if (reversing && !alreadyReversed)
            {
                var reservations = await _db.InventoryReservations
                    .Where(r => r.OrderId == order.Id && !r.IsConsumed)
                    .ToListAsync(ct);

                if (reservations.Count > 0)
                {
                    foreach (var res in reservations)
                    {
                        var inv = await _db.InventoryItems
                            .FirstOrDefaultAsync(i => i.VariantId == res.VariantId && i.WarehouseId == res.WarehouseId, ct);
                        if (inv != null)
                            inv.ReservedQty = Math.Max(0, inv.ReservedQty - res.Quantity);
                        _db.InventoryReservations.Remove(res);
                    }
                }
                else if (order.PaymentMethod == PaymentMethod.CashOnDelivery || order.PaymentStatus == PaymentStatus.Paid)
                {
                    foreach (var item in order.Items)
                    {
                        var inv = await _db.InventoryItems
                            .Where(i => i.VariantId == item.VariantId)
                            .OrderByDescending(i => i.OnHandQty)
                            .FirstOrDefaultAsync(ct);
                        if (inv != null)
                        {
                            inv.OnHandQty += item.Quantity;
                            _db.InventoryTransactions.Add(new InventoryTransaction
                            {
                                VariantId = item.VariantId,
                                WarehouseId = inv.WarehouseId,
                                Type = InventoryTransactionType.Return,
                                QuantityChange = item.Quantity,
                                Reference = $"Admin {targetStatus}: {order.OrderNumber}"
                            });
                        }
                    }
                }
            }

            if (targetStatus == OrderStatus.Delivered && order.PaymentMethod == PaymentMethod.CashOnDelivery)
                order.PaymentStatus = PaymentStatus.Paid;

            await _db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);

            return Ok(new { order.Id, order.OrderNumber, status = order.Status.ToString(), paymentStatus = order.PaymentStatus.ToString() });
        });
    }

    [HttpGet("inventory")]
    public async Task<IActionResult> GetInventory(CancellationToken ct)
    {
        var items = await _db.InventoryItems
            .Include(i => i.Variant).ThenInclude(v => v.Product)
            .Include(i => i.Warehouse)
            .OrderBy(i => i.OnHandQty - i.ReservedQty)
            .Select(i => new
            {
                id = i.Id,
                variantId = i.VariantId,
                sku = i.Variant.Sku,
                productName = i.Variant.Product.Name,
                warehouseId = i.WarehouseId,
                warehouseName = i.Warehouse.Name,
                onHandQty = i.OnHandQty,
                reservedQty = i.ReservedQty,
                availableQty = Math.Max(0, i.OnHandQty - i.ReservedQty),
                reorderThreshold = i.ReorderThreshold
            })
            .ToListAsync(ct);

        return Ok(items);
    }

    public record TransferStockRequest(string Sku, string FromWarehouse, string ToWarehouse, int Quantity);

    [Authorize(Policy = "RequireWarehouseStaff")]
    [HttpPost("inventory/transfer")]
    public async Task<IActionResult> TransferStock([FromBody] TransferStockRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Sku) || string.IsNullOrWhiteSpace(request.FromWarehouse) || string.IsNullOrWhiteSpace(request.ToWarehouse))
            throw new BadRequestException("SKU, source warehouse, and destination warehouse are required.");
        if (request.FromWarehouse.Equals(request.ToWarehouse, StringComparison.OrdinalIgnoreCase))
            throw new BadRequestException("Source and destination warehouses must differ.");
        if (request.Quantity <= 0)
            throw new BadRequestException("Transfer quantity must be greater than zero.");

        var strategy = _db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync<IActionResult>(async () =>
        {
            await using var tx = await _db.Database.BeginTransactionAsync(ct);
            var variant = await _db.ProductVariants.FirstOrDefaultAsync(v => v.Sku == request.Sku, ct)
                ?? throw new NotFoundException("ProductVariant", request.Sku);

            var fromWh = await _db.Warehouses.FirstOrDefaultAsync(w => w.Name == request.FromWarehouse, ct)
                ?? throw new NotFoundException("Warehouse", request.FromWarehouse);
            var toWh = await _db.Warehouses.FirstOrDefaultAsync(w => w.Name == request.ToWarehouse, ct)
                ?? throw new NotFoundException("Warehouse", request.ToWarehouse);

            var fromInv = await _db.InventoryItems
                .FirstOrDefaultAsync(i => i.VariantId == variant.Id && i.WarehouseId == fromWh.Id, ct)
                ?? throw new NotFoundException("InventoryItem", $"{request.Sku}@{request.FromWarehouse}");

            if (fromInv.AvailableQty < request.Quantity)
                throw new ConflictException($"Insufficient available stock at {fromWh.Name}. Available: {fromInv.AvailableQty}, requested: {request.Quantity}.");

            var toInv = await _db.InventoryItems
                .FirstOrDefaultAsync(i => i.VariantId == variant.Id && i.WarehouseId == toWh.Id, ct);
            if (toInv == null)
            {
                toInv = new InventoryItem
                {
                    VariantId = variant.Id,
                    WarehouseId = toWh.Id,
                    OnHandQty = 0,
                    ReservedQty = 0,
                    ReorderThreshold = fromInv.ReorderThreshold
                };
                _db.InventoryItems.Add(toInv);
            }

            fromInv.OnHandQty -= request.Quantity;
            toInv.OnHandQty += request.Quantity;

            _db.InventoryTransactions.AddRange(
                new InventoryTransaction
                {
                    VariantId = variant.Id,
                    WarehouseId = fromWh.Id,
                    Type = InventoryTransactionType.Transfer,
                    QuantityChange = -request.Quantity,
                    Reference = $"Transfer to {toWh.Name}"
                },
                new InventoryTransaction
                {
                    VariantId = variant.Id,
                    WarehouseId = toWh.Id,
                    Type = InventoryTransactionType.Transfer,
                    QuantityChange = request.Quantity,
                    Reference = $"Transfer from {fromWh.Name}"
                });

            await _db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);

            return Ok(new { sku = request.Sku, from = fromWh.Name, to = toWh.Name, quantity = request.Quantity });
        });
    }

    public record ReceiveStockRequest(string Sku, string Warehouse, int Quantity);

    [Authorize(Policy = "RequireWarehouseStaff")]
    [HttpPost("inventory/receive")]
    public async Task<IActionResult> ReceiveStock([FromBody] ReceiveStockRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Sku) || string.IsNullOrWhiteSpace(request.Warehouse))
            throw new BadRequestException("SKU and warehouse are required.");
        if (request.Quantity <= 0)
            throw new BadRequestException("Quantity must be greater than zero.");

        var strategy = _db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync<IActionResult>(async () =>
        {
            await using var tx = await _db.Database.BeginTransactionAsync(ct);
            var variant = await _db.ProductVariants.FirstOrDefaultAsync(v => v.Sku == request.Sku, ct)
                ?? throw new NotFoundException("ProductVariant", request.Sku);
            var warehouse = await _db.Warehouses.FirstOrDefaultAsync(w => w.Name == request.Warehouse, ct)
                ?? throw new NotFoundException("Warehouse", request.Warehouse);

            var inv = await _db.InventoryItems
                .FirstOrDefaultAsync(i => i.VariantId == variant.Id && i.WarehouseId == warehouse.Id, ct);
            if (inv == null)
            {
                inv = new InventoryItem
                {
                    VariantId = variant.Id,
                    WarehouseId = warehouse.Id,
                    OnHandQty = 0,
                    ReservedQty = 0,
                    ReorderThreshold = 5
                };
                _db.InventoryItems.Add(inv);
            }

            inv.OnHandQty += request.Quantity;
            _db.InventoryTransactions.Add(new InventoryTransaction
            {
                VariantId = variant.Id,
                WarehouseId = warehouse.Id,
                Type = InventoryTransactionType.PurchaseOrder,
                QuantityChange = request.Quantity,
                Reference = $"Admin receive into {warehouse.Name}"
            });

            await _db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);

            return Ok(new { sku = request.Sku, warehouse = warehouse.Name, onHandQty = inv.OnHandQty });
        });
    }

    [HttpGet("analytics")]
    public async Task<IActionResult> GetAnalytics([FromQuery] string period = "6m", CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        var since = period switch
        {
            "7d" => now.AddDays(-7),
            "30d" => now.AddDays(-30),
            "1y" => now.AddYears(-1),
            _ => now.AddMonths(-6)
        };

        var validOrders = _db.Orders
            .Where(o => o.CreatedAt >= since && o.Status != OrderStatus.Cancelled && o.Status != OrderStatus.Refunded);

        var totalRevenue = await validOrders.SumAsync(o => (decimal?)o.TotalJod, ct) ?? 0m;
        var totalOrders = await validOrders.CountAsync(ct);
        var allPeriodOrders = await _db.Orders.CountAsync(o => o.CreatedAt >= since, ct);
        var returnedOrders = await _db.Orders.CountAsync(
            o => o.CreatedAt >= since && (o.Status == OrderStatus.Refunded || o.Status == OrderStatus.Cancelled), ct);
        var returnRate = allPeriodOrders > 0 ? Math.Round((decimal)returnedOrders / allPeriodOrders * 100m, 1) : 0m;
        var avgOrderValue = totalOrders > 0 ? Math.Round(totalRevenue / totalOrders, 3) : 0m;

        var orderDates = await validOrders
            .Select(o => new { o.CreatedAt, o.TotalJod })
            .ToListAsync(ct);

        var revenueSeries = orderDates
            .GroupBy(o => period is "7d" or "30d"
                ? o.CreatedAt.ToString("MMM dd")
                : o.CreatedAt.ToString("yyyy-MM"))
            .OrderBy(g => g.Key)
            .Select(g => new { label = g.Key, revenueJod = g.Sum(x => x.TotalJod), orders = g.Count() })
            .ToList();

        var catRows = await _db.OrderItems
            .Where(oi => oi.Order.CreatedAt >= since && oi.Order.Status != OrderStatus.Cancelled && oi.Order.Status != OrderStatus.Refunded)
            .GroupBy(oi => oi.Variant.Product.Category.Name)
            .Select(g => new
            {
                category = g.Key,
                revenueJod = g.Sum(x => x.LineTotalJod),
                orders = g.Select(x => x.OrderId).Distinct().Count()
            })
            .OrderByDescending(x => x.revenueJod)
            .Take(6)
            .ToListAsync(ct);

        var catSum = catRows.Sum(c => c.revenueJod);
        var categoryBreakdown = catRows.Select(c => new
        {
            c.category,
            c.revenueJod,
            c.orders,
            percentage = catSum > 0 ? Math.Round(c.revenueJod / catSum * 100m, 1) : 0m
        }).ToList();

        var topCustomers = await validOrders
            .GroupBy(o => new { o.Email, o.CustomerName })
            .Select(g => new
            {
                name = g.Key.CustomerName,
                email = g.Key.Email,
                orders = g.Count(),
                spentJod = g.Sum(x => x.TotalJod)
            })
            .OrderByDescending(x => x.spentJod)
            .Take(5)
            .ToListAsync(ct);

        return Ok(new
        {
            period,
            totalRevenueJod = totalRevenue,
            totalOrders,
            avgOrderValueJod = avgOrderValue,
            returnRatePercent = returnRate,
            revenueSeries,
            categoryBreakdown,
            topCustomers
        });
    }
}
