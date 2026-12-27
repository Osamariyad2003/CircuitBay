using CircuitBay.Domain.Common;

namespace CircuitBay.Domain.Entities;

public class PcBuild : BaseEntity
{
    public string? UserId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string ShareCode { get; set; } = string.Empty;
    public bool IsPublic { get; set; }

    public ICollection<PcBuildComponent> Components { get; set; } = new List<PcBuildComponent>();
}

public class PcBuildComponent : BaseEntity
{
    public int BuildId { get; set; }
    public PcBuild Build { get; set; } = null!;
    public int VariantId { get; set; }
    public ProductVariant Variant { get; set; } = null!;
    public string Slot { get; set; } = string.Empty;
    public int Quantity { get; set; } = 1;
}
