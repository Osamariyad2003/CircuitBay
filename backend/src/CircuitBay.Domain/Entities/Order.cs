using CircuitBay.Domain.Common;
using CircuitBay.Domain.Enums;

namespace CircuitBay.Domain.Entities;

public class Order : BaseEntity
{
    public string OrderNumber { get; set; } = string.Empty;
    public Guid IdempotencyKey { get; set; }
    public string? UserId { get; set; }

    public string CustomerName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string? City { get; set; }
    public string? Notes { get; set; }

    public DeliveryZone DeliveryZone { get; set; }
    public PaymentMethod PaymentMethod { get; set; }
    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.Pending;
    public OrderStatus Status { get; set; } = OrderStatus.Pending;

    public decimal SubtotalJod { get; set; }
    public decimal DiscountJod { get; set; }
    public decimal ShippingJod { get; set; }
    public decimal CodFeeJod { get; set; }
    public decimal TotalJod { get; set; }

    public string? CouponCode { get; set; }
    public string? PaymentReference { get; set; }

    public ICollection<OrderItem> Items { get; set; } = new List<OrderItem>();
}
