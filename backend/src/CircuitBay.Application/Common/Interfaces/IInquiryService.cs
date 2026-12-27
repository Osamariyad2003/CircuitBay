using CircuitBay.Application.DTOs.Inquiry;

namespace CircuitBay.Application.Common.Interfaces;

public interface IInquiryService
{
    Task<InquiryResponse> CreateInquiryAsync(CreateInquiryRequest request, string? userId, CancellationToken ct = default);
    Task<List<InquiryResponse>> GetAllInquiriesAsync(bool? resolved, CancellationToken ct = default);
}
