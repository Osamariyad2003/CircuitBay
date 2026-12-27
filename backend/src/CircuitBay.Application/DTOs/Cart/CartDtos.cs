namespace CircuitBay.Application.DTOs.Cart;

public record CartItemDto(int VariantId, int Quantity, string? SelectedOptions = null);

public record CartMergeRequest(List<CartItemDto> Items);

public record CartMergeResponse(List<CartLineDto> Lines, decimal SubtotalJod);

public record CartLineDto(
    int VariantId,
    string Sku,
    string ProductName,
    string? VariantLabel,
    string? ImageUrl,
    decimal UnitPriceJod,
    int Quantity,
    decimal LineTotalJod,
    int AvailableQty,
    string? SelectedOptions);
