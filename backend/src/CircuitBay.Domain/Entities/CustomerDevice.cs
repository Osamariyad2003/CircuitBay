using CircuitBay.Domain.Common;

namespace CircuitBay.Domain.Entities;

public class CustomerDevice : BaseEntity
{
    public string UserId { get; set; } = string.Empty;
    public int OrderItemId { get; set; }
    public OrderItem OrderItem { get; set; } = null!;
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
    public string? SerialNumber { get; set; }
    public string? Nickname { get; set; }
    public DateTime PurchaseDate { get; set; }
    public int WarrantyMonths { get; set; }
    public DateTime WarrantyExpiresAt { get; set; }
}
