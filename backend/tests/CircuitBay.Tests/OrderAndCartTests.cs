using CircuitBay.Application.DTOs.Order;
using CircuitBay.Application.Validators.Order;
using CircuitBay.Domain.Enums;
using CircuitBay.Infrastructure.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;

namespace CircuitBay.Tests;

public class OrderAndCartTests
{
    [Fact]
    public async Task ShippingRates_FreeOverThreshold_ForStandardZones()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Payment:WebhookSecret"] = "test-secret"
            })
            .Build();

        var service = new OrderService(null!, NullLogger<OrderService>.Instance, config);

        var rates = await service.GetShippingRatesAsync(100m);

        Assert.All(rates, r => Assert.Equal(0m, r.FeeJod));
    }

    [Fact]
    public async Task ShippingRates_AppliesFees_BelowThreshold()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Payment:WebhookSecret"] = "test-secret"
            })
            .Build();

        var service = new OrderService(null!, NullLogger<OrderService>.Instance, config);

        var rates = await service.GetShippingRatesAsync(50m);
        var amman = rates.Single(r => r.Zone == DeliveryZone.AmmanStandard);
        var pickup = rates.Single(r => r.Zone == DeliveryZone.InStorePickup);

        Assert.Equal(3.500m, amman.FeeJod);
        Assert.Equal(0m, pickup.FeeJod);
    }

    [Fact]
    public async Task Webhook_MissingTimestamp_ThrowsUnauthorized()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Payment:WebhookSecret"] = "test-secret"
            })
            .Build();

        var service = new OrderService(null!, NullLogger<OrderService>.Instance, config);
        var request = new PaymentWebhookRequest("CB-TEST-1", "paid", "ref-1", 50m, "sig", null);

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            service.ProcessPaymentWebhookAsync(request));
    }

    [Fact]
    public async Task Webhook_ExpiredTimestamp_ThrowsUnauthorized()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Payment:WebhookSecret"] = "test-secret"
            })
            .Build();

        var service = new OrderService(null!, NullLogger<OrderService>.Instance, config);
        var oldTimestamp = DateTimeOffset.UtcNow.AddMinutes(-10).ToUnixTimeSeconds();
        var request = new PaymentWebhookRequest("CB-TEST-1", "paid", "ref-1", 50m, "sig", oldTimestamp);

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            service.ProcessPaymentWebhookAsync(request));
    }

    [Fact]
    public async Task Webhook_InvalidSignature_ThrowsUnauthorized()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Payment:WebhookSecret"] = "test-secret"
            })
            .Build();

        var service = new OrderService(null!, NullLogger<OrderService>.Instance, config);
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var request = new PaymentWebhookRequest("CB-TEST-1", "paid", "ref-1", 50m, "invalid-sig", now);

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            service.ProcessPaymentWebhookAsync(request));
    }

    [Fact]
    public void CheckoutValidator_RejectsEmptyItems()
    {
        var validator = new CheckoutRequestValidator();
        var request = new CheckoutRequest(
            CustomerName: "Test User",
            Email: "test@example.com",
            Phone: "+962790000000",
            Address: "123 Main St",
            City: "Amman",
            DeliveryZone: DeliveryZone.AmmanStandard,
            PaymentMethod: PaymentMethod.CashOnDelivery,
            Items: new List<CheckoutItemDto>(),
            CouponCode: null,
            Notes: null);

        var result = validator.Validate(request);

        Assert.False(result.IsValid);
    }
}
