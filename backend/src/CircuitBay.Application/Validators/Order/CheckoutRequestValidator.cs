using CircuitBay.Application.DTOs.Order;
using CircuitBay.Domain.Enums;
using FluentValidation;

namespace CircuitBay.Application.Validators.Order;

public class CheckoutRequestValidator : AbstractValidator<CheckoutRequest>
{
    private static readonly PaymentMethod[] SupportedPaymentMethods =
    [
        PaymentMethod.CashOnDelivery,
        PaymentMethod.ZainCash,
        PaymentMethod.ArabiMobiCash,
    ];

    public CheckoutRequestValidator()
    {
        RuleFor(x => x.Items)
            .NotEmpty().WithMessage("Cart must have at least one item.")
            .Must(items => items.Count <= 50).WithMessage("Cart cannot exceed 50 distinct items.")
            .Must(items => items.Select(i => i.VariantId).Distinct().Count() == items.Count)
            .WithMessage("Duplicate product variants in checkout request.");
        RuleForEach(x => x.Items).ChildRules(item =>
        {
            item.RuleFor(i => i.VariantId).GreaterThan(0);
            item.RuleFor(i => i.Quantity).GreaterThan(0).LessThanOrEqualTo(50);
            item.RuleFor(i => i.SelectedOptions).MaximumLength(500);
        });

        RuleFor(x => x.CustomerName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Email).NotEmpty().MaximumLength(254).EmailAddress();
        RuleFor(x => x.Phone).NotEmpty().Matches(@"^(\+9627|07)\d{8}$")
            .WithMessage("Phone must be a valid Jordanian number (07XXXXXXXX or +9627XXXXXXXX).");
        RuleFor(x => x.Address).NotEmpty().MaximumLength(500);
        RuleFor(x => x.City).MaximumLength(100);
        RuleFor(x => x.Notes).MaximumLength(1000);
        RuleFor(x => x.CouponCode).MaximumLength(50);
        RuleFor(x => x.DeliveryZone).IsInEnum();
        RuleFor(x => x.PaymentMethod).IsInEnum()
            .Must(pm => SupportedPaymentMethods.Contains(pm))
            .WithMessage("This payment method is not yet available. Please use Cash on Delivery, ZainCash, or ArabiMobiCash.");
    }
}
