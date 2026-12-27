using CircuitBay.Domain.Common;

namespace CircuitBay.Domain.Entities;

public class InventoryItem : BaseEntity
{
    public int VariantId { get; set; }
    public ProductVariant Variant { get; set; } = null!;
    public int WarehouseId { get; set; }
    public Warehouse Warehouse { get; set; } = null!;

    public int OnHandQty { get; set; }
    public int ReservedQty { get; set; }
    public int ReorderThreshold { get; set; }

    public int AvailableQty => OnHandQty - ReservedQty;

    public uint RowVersion { get; set; }
}
