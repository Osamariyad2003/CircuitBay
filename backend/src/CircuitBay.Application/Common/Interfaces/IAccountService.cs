using CircuitBay.Application.DTOs.Account;

namespace CircuitBay.Application.Common.Interfaces;

public interface IAccountService
{
    Task<List<DeviceDto>> GetUserDevicesAsync(string userId, CancellationToken ct = default);
    Task<RmaDto> CreateRmaAsync(CreateRmaRequest request, string userId, CancellationToken ct = default);
    Task<List<RmaDto>> GetUserRmasAsync(string userId, CancellationToken ct = default);
    Task<B2BQuoteDto> CreateQuoteAsync(CreateB2BQuoteRequest request, string userId, CancellationToken ct = default);
    Task<List<B2BQuoteDto>> GetUserQuotesAsync(string userId, CancellationToken ct = default);
    Task<FinancingDto> ApplyForFinancingAsync(CreateFinancingRequest request, string? userId, CancellationToken ct = default);

    Task<List<AddressDto>> GetAddressesAsync(string userId, CancellationToken ct = default);
    Task<AddressDto> CreateAddressAsync(CreateAddressRequest request, string userId, CancellationToken ct = default);
    Task<AddressDto> UpdateAddressAsync(int id, UpdateAddressRequest request, string userId, CancellationToken ct = default);
    Task DeleteAddressAsync(int id, string userId, CancellationToken ct = default);
    Task SetDefaultAddressAsync(int id, string userId, CancellationToken ct = default);
}
