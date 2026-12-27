namespace CircuitBay.Application.DTOs.Alerts;

public record CreateStockAlertRequest(int VariantId, string Email);
public record CreatePriceAlertRequest(int VariantId, string Email, decimal TargetPriceJod);

public record AlertResponse(int Id, string Type, int VariantId, string Email, bool IsTriggered, DateTime CreatedAt);
