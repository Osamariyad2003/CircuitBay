using CircuitBay.Application.DTOs.Cart;

namespace CircuitBay.Application.Common.Interfaces;

public interface IInventoryService
{
    Task<CartMergeResponse> MergeCartAsync(CartMergeRequest request, CancellationToken ct = default);
    Task ReleaseExpiredReservationsAsync(CancellationToken ct = default);
}
