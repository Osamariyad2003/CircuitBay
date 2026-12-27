using CircuitBay.Domain.Common;

namespace CircuitBay.Domain.Entities;

public class StockAlert : BaseEntity
{
    public int VariantId { get; set; }
    public ProductVariant Variant { get; set; } = null!;
    public string? UserId { get; set; }
    public string Email { get; set; } = string.Empty;
    public bool IsTriggered { get; set; }
    public DateTime? TriggeredAt { get; set; }
}
