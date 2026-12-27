using CircuitBay.Domain.Common;

namespace CircuitBay.Domain.Entities;

public class Bundle : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? DescriptionAr { get; set; }
    public string? ImageUrl { get; set; }
    public decimal DiscountPercent { get; set; }
    public bool IsActive { get; set; } = true;

    public ICollection<BundleItem> Items { get; set; } = new List<BundleItem>();
}

public class BundleItem : BaseEntity
{
    public int BundleId { get; set; }
    public Bundle Bundle { get; set; } = null!;
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
    public string SlotLabel { get; set; } = string.Empty;
    public int SortOrder { get; set; }
}
