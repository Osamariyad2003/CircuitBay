using CircuitBay.Application.DTOs.Auth;
using FluentValidation;

namespace CircuitBay.Application.Validators.Auth;

public class RegisterRequestValidator : AbstractValidator<RegisterRequest>
{
    public RegisterRequestValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().EmailAddress().MaximumLength(256);

        RuleFor(x => x.Password)
            .NotEmpty().MinimumLength(8).MaximumLength(128);

        RuleFor(x => x.FullName)
            .NotEmpty().MaximumLength(200);

        RuleFor(x => x.Phone)
            .Matches(@"^(\+962|07)\d{8}$")
            .When(x => !string.IsNullOrEmpty(x.Phone))
            .WithMessage("Phone must be a valid Jordanian number.");

        RuleFor(x => x.PreferredLocale)
            .Must(x => x is "en" or "ar")
            .WithMessage("Locale must be 'en' or 'ar'.");
    }
}
