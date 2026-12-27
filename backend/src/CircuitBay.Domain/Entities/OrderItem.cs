using CircuitBay.Domain.Common;

namespace CircuitBay.Domain.Entities;

public class OrderItem : BaseEntity
{
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public int VariantId { get; set; }
    public ProductVariant Variant { get; set; } = null!;
    public int Quantity { get; set; }
    public decimal UnitPriceJod { get; set; }
    public decimal LineTotalJod { get; set; }
    public string? SerialNumber { get; set; }
    public string? SelectedOptions { get; set; }
}
