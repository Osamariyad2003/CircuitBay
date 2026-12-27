using CircuitBay.Domain.Common;

namespace CircuitBay.Domain.Entities;

public class InventoryReservation : BaseEntity
{
    public int VariantId { get; set; }
    public ProductVariant Variant { get; set; } = null!;
    public int WarehouseId { get; set; }
    public Warehouse Warehouse { get; set; } = null!;
    public int Quantity { get; set; }
    public DateTime ExpiresAt { get; set; }
    public int? OrderId { get; set; }
    public Order? Order { get; set; }
    public bool IsConsumed { get; set; }
}
