using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using CircuitBay.Application.Common.Exceptions;
using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.Auth;
using CircuitBay.Domain.Entities;
using CircuitBay.Domain.Enums;
using CircuitBay.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace CircuitBay.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;

    public AuthService(
        UserManager<ApplicationUser> userManager,
        AppDbContext db,
        IConfiguration config)
    {
        _userManager = userManager;
        _db = db;
        _config = config;
    }

    public async Task<(AuthResponse Auth, string RefreshToken)> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        var existing = await _userManager.FindByEmailAsync(request.Email);
        if (existing != null)
            throw new ConflictException("A user with this email already exists.");

        var user = new ApplicationUser
        {
            UserName = request.Email,
            Email = request.Email,
            FullName = request.FullName,
            Phone = request.Phone,
            PreferredLocale = request.PreferredLocale
        };

        var result = await _userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded)
        {
            var errors = string.Join("; ", result.Errors.Select(e => e.Description));
            throw new InvalidOperationException($"Registration failed: {errors}");
        }

        await _userManager.AddToRoleAsync(user, UserRole.Customer.ToString());

        var role = UserRole.Customer.ToString();
        var (accessToken, expires) = GenerateAccessToken(user, role);
        var refreshToken = await CreateRefreshTokenAsync(user.Id, ct);

        var auth = new AuthResponse(user.Id, user.Email!, user.FullName, role, accessToken, expires);
        return (auth, refreshToken);
    }

    public async Task<(AuthResponse Auth, string RefreshToken)> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        var user = await _userManager.FindByEmailAsync(request.Email)
            ?? throw new AuthenticationException("Invalid email or password.");

        var valid = await _userManager.CheckPasswordAsync(user, request.Password);
        if (!valid)
            throw new AuthenticationException("Invalid email or password.");

        var roles = await _userManager.GetRolesAsync(user);
        var primaryRole = roles.FirstOrDefault() ?? UserRole.Customer.ToString();

        var (accessToken, expires) = GenerateAccessToken(user, primaryRole);
        var refreshToken = await CreateRefreshTokenAsync(user.Id, ct);

        var auth = new AuthResponse(user.Id, user.Email!, user.FullName, primaryRole, accessToken, expires);
        return (auth, refreshToken);
    }

    public async Task<(TokenRefreshResponse Token, string NewRefreshToken)> RefreshAsync(string refreshToken, CancellationToken ct)
    {
        var strategy = _db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async () =>
        {
            await using var transaction = await _db.Database.BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable, ct);

            var stored = await _db.RefreshTokens
                .FirstOrDefaultAsync(x => x.Token == refreshToken, ct)
                ?? throw new NotFoundException("Invalid refresh token.");

            if (!stored.IsActive)
                throw new ConflictException("Refresh token is expired or revoked.");

            stored.RevokedAt = DateTime.UtcNow;

            var user = await _userManager.FindByIdAsync(stored.UserId)
                ?? throw new NotFoundException("User not found.");

            var roles = await _userManager.GetRolesAsync(user);
            var primaryRole = roles.FirstOrDefault() ?? UserRole.Customer.ToString();

            var (accessToken, expires) = GenerateAccessToken(user, primaryRole);
            var newRefreshToken = await CreateRefreshTokenAsync(user.Id, ct);

            stored.ReplacedByToken = newRefreshToken;
            await _db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);

            return (new TokenRefreshResponse(accessToken, expires), newRefreshToken);
        });
    }

    public async Task RevokeRefreshTokenAsync(string refreshToken, CancellationToken ct)
    {
        var stored = await _db.RefreshTokens
            .FirstOrDefaultAsync(x => x.Token == refreshToken, ct);

        if (stored is { IsActive: true })
        {
            stored.RevokedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
        }
    }

    public async Task<UserProfileResponse> GetProfileAsync(string userId, CancellationToken ct)
    {
        var user = await _userManager.FindByIdAsync(userId)
            ?? throw new NotFoundException("User not found.");

        var roles = await _userManager.GetRolesAsync(user);
        var primaryRole = roles.FirstOrDefault() ?? UserRole.Customer.ToString();

        return new UserProfileResponse(
            user.Id, user.Email!, user.FullName,
            user.Phone, user.PreferredLocale, primaryRole);
    }

    public async Task ChangePasswordAsync(string userId, ChangePasswordRequest request, CancellationToken ct)
    {
        var user = await _userManager.FindByIdAsync(userId)
            ?? throw new NotFoundException("User not found.");

        var result = await _userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
        if (!result.Succeeded)
        {
            var errors = string.Join("; ", result.Errors.Select(e => e.Description));
            throw new InvalidOperationException($"Password change failed: {errors}");
        }
    }

    public async Task<string> GeneratePasswordResetTokenAsync(string email, CancellationToken ct = default)
    {
        var user = await _userManager.FindByEmailAsync(email);
        if (user == null)
            return string.Empty;

        return await _userManager.GeneratePasswordResetTokenAsync(user);
    }

    public async Task ResetPasswordAsync(ResetPasswordRequest request, CancellationToken ct = default)
    {
        var user = await _userManager.FindByEmailAsync(request.Email)
            ?? throw new NotFoundException("User not found.");

        var result = await _userManager.ResetPasswordAsync(user, request.Token, request.NewPassword);
        if (!result.Succeeded)
        {
            var errors = string.Join("; ", result.Errors.Select(e => e.Description));
            throw new InvalidOperationException($"Password reset failed: {errors}");
        }
    }

    public async Task<string> GenerateEmailVerificationTokenAsync(string userId, CancellationToken ct = default)
    {
        var user = await _userManager.FindByIdAsync(userId)
            ?? throw new NotFoundException("User not found.");

        return await _userManager.GenerateEmailConfirmationTokenAsync(user);
    }

    public async Task VerifyEmailAsync(VerifyEmailRequest request, CancellationToken ct = default)
    {
        var user = await _userManager.FindByIdAsync(request.UserId)
            ?? throw new NotFoundException("User not found.");

        var result = await _userManager.ConfirmEmailAsync(user, request.Token);
        if (!result.Succeeded)
        {
            var errors = string.Join("; ", result.Errors.Select(e => e.Description));
            throw new InvalidOperationException($"Email verification failed: {errors}");
        }
    }

    private (string Token, DateTime Expires) GenerateAccessToken(ApplicationUser user, string role)
    {
        var secret = _config["JWT:Secret"]!;
        var issuer = _config["JWT:Issuer"] ?? "CircuitBay";
        var audience = _config["JWT:Audience"] ?? "CircuitBay";
        var expiryMinutes = int.TryParse(_config["JWT:AccessTokenExpiryMinutes"], out var m) ? m : 15;

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expires = DateTime.UtcNow.AddMinutes(expiryMinutes);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id),
            new(JwtRegisteredClaimNames.Email, user.Email!),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.Role, role)
        };

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: expires,
            signingCredentials: creds);

        return (new JwtSecurityTokenHandler().WriteToken(token), expires);
    }

    private async Task<string> CreateRefreshTokenAsync(string userId, CancellationToken ct)
    {
        var token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
        var refreshDays = int.TryParse(_config["JWT:RefreshTokenExpiryDays"], out var d) ? d : 7;

        var refreshToken = new RefreshToken
        {
            UserId = userId,
            Token = token,
            ExpiresAt = DateTime.UtcNow.AddDays(refreshDays)
        };

        _db.RefreshTokens.Add(refreshToken);
        await _db.SaveChangesAsync(ct);

        return token;
    }
}
