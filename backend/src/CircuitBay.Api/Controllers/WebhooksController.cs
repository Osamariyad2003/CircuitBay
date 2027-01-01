using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.Order;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Mvc;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class WebhooksController : ControllerBase
{
    private readonly IOrderService _orderService;
    private readonly ILogger<WebhooksController> _logger;

    public WebhooksController(IOrderService orderService, ILogger<WebhooksController> logger)
    {
        _orderService = orderService;
        _logger = logger;
    }

    [EnableRateLimiting("webhook")]
    [HttpPost("payment")]
    public async Task<IActionResult> PaymentWebhook(
        [FromBody] PaymentWebhookRequest request, CancellationToken ct)
    {
        try
        {
            await _orderService.ProcessPaymentWebhookAsync(request, ct);
            return Ok(new { status = "processed" });
        }
        catch (UnauthorizedAccessException)
        {
            _logger.LogWarning("Invalid webhook signature for order {OrderNumber}", request.OrderNumber);
            return Unauthorized(new { error = "Invalid signature" });
        }
    }
}
