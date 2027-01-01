using System.Globalization;
using CircuitBay.Application.DTOs.Order;
using CircuitBay.Application.Validators.Order;
using CircuitBay.Domain.Enums;
using CircuitBay.Infrastructure.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;

namespace CircuitBay.Tests;

public class OrderAndCartTests
{
    private static OrderService CreateService(string secret = "test-secret")
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Payment:WebhookSecret"] = secret
            })
            .Build();

        return new OrderService(null!, NullLogger<OrderService>.Instance, config);
    }

    private static CheckoutRequest ValidCheckoutRequest(
        string phone = "+962791234567",
        PaymentMethod paymentMethod = PaymentMethod.CashOnDelivery,
        List<CheckoutItemDto>? items = null) => new(
        CustomerName: "Test User",
        Email: "test@example.com",
        Phone: phone,
        Address: "123 Main St",
        City: "Amman",
        DeliveryZone: DeliveryZone.AmmanStandard,
        PaymentMethod: paymentMethod,
        Items: items ?? [new CheckoutItemDto(1, 1)],
        CouponCode: null,
        Notes: null);

    [Fact]
    public async Task ShippingRates_FreeOverThreshold_ForStandardZones()
    {
        var service = CreateService();
        var rates = await service.GetShippingRatesAsync(100m);
        Assert.All(rates, r => Assert.Equal(0m, r.FeeJod));
    }

    [Fact]
    public async Task ShippingRates_AppliesFees_BelowThreshold()
    {
        var service = CreateService();
        var rates = await service.GetShippingRatesAsync(50m);
        var amman = rates.Single(r => r.Zone == DeliveryZone.AmmanStandard);
        var gov = rates.Single(r => r.Zone == DeliveryZone.GovernoratesStandard);
        var pickup = rates.Single(r => r.Zone == DeliveryZone.InStorePickup);

        Assert.Equal(3.500m, amman.FeeJod);
        Assert.Equal(5.000m, gov.FeeJod);
        Assert.Equal(0m, pickup.FeeJod);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("SET_VIA_ENV_OR_USER_SECRETS")]
    public void OrderService_RejectsMissingOrPlaceholderWebhookSecret(string badSecret)
    {
        Assert.Throws<InvalidOperationException>(() => CreateService(badSecret));
    }

    [Fact]
    public async Task Webhook_MissingTimestamp_ThrowsUnauthorized()
    {
        var service = CreateService();
        var request = new PaymentWebhookRequest("CB-TEST-1", "ref-1", "paid", 50m, "sig", null);

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            service.ProcessPaymentWebhookAsync(request));
    }

    [Fact]
    public async Task Webhook_NullSignature_ThrowsUnauthorized_NotArgumentNull()
    {
        var service = CreateService();
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var request = new PaymentWebhookRequest("CB-TEST-1", "ref-1", "paid", 50m, null!, now);

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            service.ProcessPaymentWebhookAsync(request));
    }

    [Fact]
    public async Task Webhook_ExpiredTimestamp_ThrowsUnauthorized()
    {
        var service = CreateService();
        var oldTimestamp = DateTimeOffset.UtcNow.AddMinutes(-10).ToUnixTimeSeconds();
        var request = new PaymentWebhookRequest("CB-TEST-1", "ref-1", "paid", 50m, "sig", oldTimestamp);

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            service.ProcessPaymentWebhookAsync(request));
    }

    [Fact]
    public async Task Webhook_InvalidSignature_ThrowsUnauthorized()
    {
        var service = CreateService();
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var request = new PaymentWebhookRequest("CB-TEST-1", "ref-1", "paid", 50m, "invalid-sig", now);

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            service.ProcessPaymentWebhookAsync(request));
    }

    [Fact]
    public async Task Webhook_SignatureUsesInvariantCulture_F3Format()
    {
        const string secret = "test-secret";
        var service = CreateService(secret);
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var originalCulture = CultureInfo.CurrentCulture;
        try
        {
            CultureInfo.CurrentCulture = new CultureInfo("fr-FR");
            var payload = $"CB-NONEXISTENT:50.500:paid:{now}";
            using var hmac = new System.Security.Cryptography.HMACSHA256(System.Text.Encoding.UTF8.GetBytes(secret));
            var sig = Convert.ToHexStringLower(hmac.ComputeHash(System.Text.Encoding.UTF8.GetBytes(payload)));

            var request = new PaymentWebhookRequest("CB-NONEXISTENT", "ref-1", "paid", 50.5m, sig, now);
            // Passes HMAC validation and hits _db (NullReferenceException since db is null!), NOT UnauthorizedAccessException.
            await Assert.ThrowsAsync<NullReferenceException>(() =>
                service.ProcessPaymentWebhookAsync(request));
        }
        finally
        {
            CultureInfo.CurrentCulture = originalCulture;
        }
    }

    [Fact]
    public void CheckoutValidator_RejectsEmptyItems()
    {
        var validator = new CheckoutRequestValidator();
        var result = validator.Validate(ValidCheckoutRequest(items: []));
        Assert.False(result.IsValid);
    }

    [Theory]
    [InlineData("+962791234567", true)]
    [InlineData("+962770001111", true)]
    [InlineData("0791234567", true)]
    [InlineData("+96279123456", false)]
    [InlineData("12345", false)]
    public void CheckoutValidator_ValidatesJordanianPhones(string phone, bool expectedValid)
    {
        var validator = new CheckoutRequestValidator();
        var result = validator.Validate(ValidCheckoutRequest(phone: phone));
        Assert.Equal(expectedValid, result.IsValid);
    }

    [Fact]
    public void CheckoutValidator_RejectsUnsupportedCardPaymentMethod()
    {
        var validator = new CheckoutRequestValidator();
        var result = validator.Validate(ValidCheckoutRequest(paymentMethod: PaymentMethod.Card));
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.ErrorMessage.Contains("ZainCash"));
    }

    [Fact]
    public void CheckoutValidator_RejectsDuplicateVariantIds()
    {
        var validator = new CheckoutRequestValidator();
        var result = validator.Validate(ValidCheckoutRequest(items:
        [
            new CheckoutItemDto(1, 1),
            new CheckoutItemDto(1, 2)
        ]));
        Assert.False(result.IsValid);
    }

    [Fact]
    public void CheckoutValidator_RejectsMoreThan50DistinctItems()
    {
        var validator = new CheckoutRequestValidator();
        var tooMany = Enumerable.Range(1, 51).Select(id => new CheckoutItemDto(id, 1)).ToList();
        var result = validator.Validate(ValidCheckoutRequest(items: tooMany));
        Assert.False(result.IsValid);
    }

    [Fact]
    public void CheckoutResponse_CarriesCodFeeJod()
    {
        var resp = new CheckoutResponse(1, "CB-1", 50m, 0m, 3.5m, 55.5m, "Pending", "Confirmed", null, 2.0m);
        Assert.Equal(2.0m, resp.CodFeeJod);
    }
}
