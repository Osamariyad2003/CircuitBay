using CircuitBay.Application.DTOs.Auth;

namespace CircuitBay.Application.Common.Interfaces;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default);
    Task<(AuthResponse Auth, string RefreshToken)> LoginAsync(LoginRequest request, CancellationToken ct = default);
    Task<(TokenRefreshResponse Token, string NewRefreshToken)> RefreshAsync(string refreshToken, CancellationToken ct = default);
    Task RevokeRefreshTokenAsync(string refreshToken, CancellationToken ct = default);
    Task<UserProfileResponse> GetProfileAsync(string userId, CancellationToken ct = default);
    Task ChangePasswordAsync(string userId, ChangePasswordRequest request, CancellationToken ct = default);
}
