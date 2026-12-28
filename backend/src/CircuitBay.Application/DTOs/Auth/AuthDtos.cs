namespace CircuitBay.Application.DTOs.Auth;

public record RegisterRequest(
    string Email,
    string Password,
    string FullName,
    string? Phone,
    string PreferredLocale = "en"
);

public record LoginRequest(
    string Email,
    string Password
);

public record AuthResponse(
    string UserId,
    string Email,
    string FullName,
    string Role,
    string AccessToken,
    DateTime AccessTokenExpires
);

public record AuthPublicResponse(
    string UserId,
    string Email,
    string FullName,
    string Role
);

public record TokenRefreshResponse(
    string AccessToken,
    DateTime AccessTokenExpires
);

public record ChangePasswordRequest(
    string CurrentPassword,
    string NewPassword
);

public record ForgotPasswordRequest(string Email);

public record ResetPasswordRequest(
    string Email,
    string Token,
    string NewPassword);

public record VerifyEmailRequest(
    string UserId,
    string Token);

public record ResendVerificationRequest(string Email);

public record UserProfileResponse(
    string UserId,
    string Email,
    string FullName,
    string? Phone,
    string PreferredLocale,
    string Role
);
