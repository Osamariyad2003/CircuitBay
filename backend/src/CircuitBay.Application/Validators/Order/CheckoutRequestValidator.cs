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
        RuleFor(x => x.Items).NotEmpty().WithMessage("Cart must have at least one item.");
        RuleForEach(x => x.Items).ChildRules(item =>
        {
            item.RuleFor(i => i.VariantId).GreaterThan(0);
            item.RuleFor(i => i.Quantity).GreaterThan(0).LessThanOrEqualTo(50);
        });

        RuleFor(x => x.CustomerName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Email).NotEmpty().EmailAddress();
        RuleFor(x => x.Phone).NotEmpty().Matches(@"^(\+962|07)\d{8}$")
            .WithMessage("Phone must be a valid Jordanian number.");
        RuleFor(x => x.Address).NotEmpty().MaximumLength(500);
        RuleFor(x => x.DeliveryZone).IsInEnum();
        RuleFor(x => x.PaymentMethod).IsInEnum()
            .Must(pm => SupportedPaymentMethods.Contains(pm))
            .WithMessage("This payment method is not yet available. Please use Cash on Delivery or CliQ.");
    }
}
