using CircuitBay.Domain.Entities;

namespace CircuitBay.Application.DTOs.Account;

public record DeviceDto(
    int Id,
    string ProductName,
    string? SerialNumber,
    string? Nickname,
    DateTime PurchaseDate,
    int WarrantyMonths,
    DateTime WarrantyExpiresAt,
    bool IsUnderWarranty,
    int DaysRemaining);

public record CreateRmaRequest(
    int DeviceId,
    string Reason,
    string? Description);

public record RmaDto(
    int Id,
    string RmaNumber,
    int DeviceId,
    string ProductName,
    string? SerialNumber,
    string Reason,
    string? Description,
    string Status,
    string? TrackingNumber,
    DateTime CreatedAt,
    DateTime? ResolvedAt);

public record CreateB2BQuoteRequest(
    string CompanyName,
    string ContactName,
    string Email,
    string Phone,
    string? TaxId,
    string Requirements,
    List<B2BQuoteItemRequest> Items);

public record B2BQuoteItemRequest(
    int ProductId,
    int? VariantId,
    int Quantity,
    string? Notes);

public record B2BQuoteDto(
    int Id,
    string CompanyName,
    string ContactName,
    string Status,
    decimal? QuotedTotalJod,
    DateTime CreatedAt,
    DateTime? ExpiresAt,
    List<B2BQuoteItemDto> Items);

public record B2BQuoteItemDto(
    int ProductId,
    string ProductName,
    int Quantity,
    decimal? UnitPriceJod,
    string? Notes);

public record AddressDto(
    int Id,
    string Label,
    string FullName,
    string Phone,
    string Street,
    string City,
    string Country,
    bool IsDefault);

public record CreateAddressRequest(
    string Label,
    string FullName,
    string Phone,
    string Street,
    string City,
    string Country = "Jordan");

public record UpdateAddressRequest(
    string Label,
    string FullName,
    string Phone,
    string Street,
    string City,
    string Country = "Jordan");

public record CreateFinancingRequest(
    string FullName,
    string Email,
    string Phone,
    string NationalId,
    decimal MonthlyIncomeJod,
    string EmployerName,
    int? ProductId,
    decimal RequestedAmountJod,
    int TermMonths);

public record FinancingDto(
    int Id,
    string FullName,
    string Status,
    decimal RequestedAmountJod,
    int TermMonths,
    DateTime CreatedAt);
