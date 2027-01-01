using CircuitBay.Domain.Enums;

namespace CircuitBay.Application.DTOs.Order;

public record CheckoutRequest(
    List<CheckoutItemDto> Items,
    string CustomerName,
    string Email,
    string Phone,
    string Address,
    string? City,
    string? Notes,
    DeliveryZone DeliveryZone,
    PaymentMethod PaymentMethod,
    string? CouponCode);

public record CheckoutItemDto(int VariantId, int Quantity, string? SelectedOptions = null);

public record CheckoutResponse(
    int OrderId,
    string OrderNumber,
    decimal SubtotalJod,
    decimal DiscountJod,
    decimal ShippingJod,
    decimal TotalJod,
    string PaymentStatus,
    string OrderStatus,
    string? PaymentRedirectUrl,
    decimal CodFeeJod = 0m);

public record OrderSummaryDto(
    int Id,
    string OrderNumber,
    string Status,
    string PaymentStatus,
    decimal TotalJod,
    int ItemCount,
    DateTime CreatedAt);

public record OrderDetailDto(
    int Id,
    string OrderNumber,
    string CustomerName,
    string Email,
    string Phone,
    string Address,
    string? City,
    string? Notes,
    string DeliveryZone,
    string PaymentMethod,
    string PaymentStatus,
    string Status,
    decimal SubtotalJod,
    decimal DiscountJod,
    decimal ShippingJod,
    decimal TotalJod,
    string? CouponCode,
    string? PaymentReference,
    DateTime CreatedAt,
    List<OrderItemDetailDto> Items,
    decimal CodFeeJod = 0m);

public record OrderItemDetailDto(
    int VariantId,
    string Sku,
    string ProductName,
    string? VariantLabel,
    int Quantity,
    decimal UnitPriceJod,
    decimal LineTotalJod,
    string? SerialNumber);

public record PaymentWebhookRequest(
    string OrderNumber,
    string PaymentReference,
    string Status,
    decimal AmountJod,
    string Signature,
    long? Timestamp = null);

public record ShippingQuoteDto(
    DeliveryZone Zone,
    string ZoneLabel,
    decimal FeeJod,
    string EstimatedDays);
