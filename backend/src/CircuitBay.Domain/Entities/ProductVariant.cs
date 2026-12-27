using System.Text.Json;
using CircuitBay.Domain.Common;
using CircuitBay.Domain.Enums;

namespace CircuitBay.Domain.Entities;

public class ProductVariant : BaseEntity
{
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;

    public string Sku { get; set; } = string.Empty;
    public string? VariantLabel { get; set; }
    public ProductCondition Condition { get; set; } = ProductCondition.New;
    public decimal PriceJod { get; set; }
    public decimal? CompareAtPriceJod { get; set; }
    public int WeightGrams { get; set; }
    public string? ImageUrl { get; set; }

    public Dictionary<string, JsonElement> Specs { get; set; } = new();

    public uint RowVersion { get; set; }

    public ICollection<InventoryItem> InventoryItems { get; set; } = new List<InventoryItem>();
}
