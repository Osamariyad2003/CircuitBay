using CircuitBay.Application.DTOs.Alerts;

namespace CircuitBay.Application.Common.Interfaces;

public interface IAlertService
{
    Task<AlertResponse> CreateStockAlertAsync(CreateStockAlertRequest request, string? userId, CancellationToken ct = default);
    Task<AlertResponse> CreatePriceAlertAsync(CreatePriceAlertRequest request, string? userId, CancellationToken ct = default);
    Task<List<AlertResponse>> GetUserAlertsAsync(string userId, CancellationToken ct = default);
}
