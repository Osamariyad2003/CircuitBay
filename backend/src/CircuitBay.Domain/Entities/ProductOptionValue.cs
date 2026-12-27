using CircuitBay.Domain.Common;

namespace CircuitBay.Domain.Entities;

public class ProductOptionValue : BaseEntity
{
    public int OptionGroupId { get; set; }
    public ProductOptionGroup OptionGroup { get; set; } = null!;
    public string Label { get; set; } = string.Empty;
    public string LabelAr { get; set; } = string.Empty;
    public decimal PriceAdjustmentJod { get; set; }
    public int SortOrder { get; set; }
}
