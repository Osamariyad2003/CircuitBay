using CircuitBay.Domain.Common;
using CircuitBay.Domain.Enums;

namespace CircuitBay.Domain.Entities;

public class InventoryTransaction : BaseEntity
{
    public int VariantId { get; set; }
    public ProductVariant Variant { get; set; } = null!;
    public int WarehouseId { get; set; }
    public Warehouse Warehouse { get; set; } = null!;
    public InventoryTransactionType Type { get; set; }
    public int QuantityChange { get; set; }
    public string? Reference { get; set; }
    public string? Notes { get; set; }
}
