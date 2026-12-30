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
                Quantity = g.Sum(x => x.Quantity),
                SelectedOptions = g.First().SelectedOptions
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

        await using var transaction = await _db.Database.BeginTransactionAsync(ct);
        try
        {
            var expired = await _db.InventoryReservations
                .FromSqlInterpolated($@"
                    SELECT * FROM ""InventoryReservations""
                    WHERE NOT ""IsConsumed"" AND ""ExpiresAt"" <= {now}
                    FOR UPDATE SKIP LOCKED")
                .ToListAsync(ct);

            if (!expired.Any()) return;

            foreach (var reservation in expired)
            {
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
            }

            await _db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
            _logger.LogInformation("Released {Count} expired inventory reservations", expired.Count);
        }
        catch
        {
            await transaction.RollbackAsync(ct);
            throw;
        }
    }
}
