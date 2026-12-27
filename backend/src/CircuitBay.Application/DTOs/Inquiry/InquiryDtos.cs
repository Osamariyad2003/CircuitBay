using CircuitBay.Domain.Enums;

namespace CircuitBay.Application.DTOs.Inquiry;

public record CreateInquiryRequest(
    InquiryType Type,
    int? ProductId,
    int? VariantId,
    string? CustomerName,
    string? Email,
    string? Phone,
    string? Message);

public record InquiryResponse(
    int Id,
    string Type,
    int? ProductId,
    string? ProductName,
    string? CustomerName,
    string? Email,
    bool IsResolved,
    DateTime CreatedAt);
