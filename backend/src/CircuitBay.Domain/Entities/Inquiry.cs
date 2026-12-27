using CircuitBay.Domain.Common;
using CircuitBay.Domain.Enums;

namespace CircuitBay.Domain.Entities;

public class Inquiry : BaseEntity
{
    public InquiryType Type { get; set; }
    public int? ProductId { get; set; }
    public Product? Product { get; set; }
    public int? VariantId { get; set; }
    public string? UserId { get; set; }
    public string? CustomerName { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Message { get; set; }
    public bool IsResolved { get; set; }
}
