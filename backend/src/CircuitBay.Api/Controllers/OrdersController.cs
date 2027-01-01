using System.Security.Claims;
using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.Order;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orderService;
    private readonly IValidator<CheckoutRequest> _checkoutValidator;

    public OrdersController(IOrderService orderService, IValidator<CheckoutRequest> checkoutValidator)
    {
        _orderService = orderService;
        _checkoutValidator = checkoutValidator;
    }

    [Authorize]
    [HttpPost("checkout")]
    public async Task<ActionResult<CheckoutResponse>> Checkout(
        [FromBody] CheckoutRequest request,
        [FromHeader(Name = "Idempotency-Key")] Guid? idempotencyKey,
        CancellationToken ct)
    {
        var validation = await _checkoutValidator.ValidateAsync(request, ct);
        if (!validation.IsValid)
            return ValidationProblem(new ValidationProblemDetails(
                validation.Errors.GroupBy(e => e.PropertyName)
                    .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray())));

        if (!idempotencyKey.HasValue || idempotencyKey.Value == Guid.Empty)
            return BadRequest(new ProblemDetails { Title = "Idempotency-Key header is required and must be a valid GUID." });

        var key = idempotencyKey.Value;
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;

        var result = await _orderService.CheckoutAsync(request, key, userId, ct);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [Authorize]
    [HttpGet]
    public async Task<ActionResult<List<OrderSummaryDto>>> GetMyOrders(CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var result = await _orderService.GetUserOrdersAsync(userId, ct);
        return Ok(result);
    }

    [Authorize]
    [HttpGet("{id:int}")]
    public async Task<ActionResult<OrderDetailDto>> GetOrder(int id, CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var isAdmin = User.IsInRole("Admin") || User.IsInRole("SalesStaff");
        var result = await _orderService.GetOrderAsync(id, userId, isAdmin, ct);
        return Ok(result);
    }

    [HttpGet("shipping-rates")]
    public async Task<ActionResult<List<ShippingQuoteDto>>> GetShippingRates(
        [FromQuery] decimal subtotalJod, CancellationToken ct)
    {
        if (subtotalJod < 0)
            return BadRequest(new ProblemDetails { Title = "Subtotal cannot be negative." });

        var result = await _orderService.GetShippingRatesAsync(subtotalJod, ct);
        return Ok(result);
    }
}
