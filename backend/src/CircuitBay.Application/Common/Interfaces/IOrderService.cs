using CircuitBay.Application.DTOs.Order;

namespace CircuitBay.Application.Common.Interfaces;

public interface IOrderService
{
    Task<CheckoutResponse> CheckoutAsync(CheckoutRequest request, Guid idempotencyKey, string? userId, CancellationToken ct = default);
    Task<OrderDetailDto> GetOrderAsync(int orderId, string? userId, bool isAdmin = false, CancellationToken ct = default);
    Task<List<OrderSummaryDto>> GetUserOrdersAsync(string userId, CancellationToken ct = default);
    Task ProcessPaymentWebhookAsync(PaymentWebhookRequest request, CancellationToken ct = default);
    Task<List<ShippingQuoteDto>> GetShippingRatesAsync(decimal subtotalJod, CancellationToken ct = default);
}
