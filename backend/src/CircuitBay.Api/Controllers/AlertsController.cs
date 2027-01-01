using System.Security.Claims;
using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.Alerts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AlertsController : ControllerBase
{
    private readonly IAlertService _alertService;

    public AlertsController(IAlertService alertService) => _alertService = alertService;

    [Authorize]
    [HttpPost("restock")]
    public async Task<ActionResult<AlertResponse>> CreateRestockAlert(
        [FromBody] CreateStockAlertRequest request, CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var claimEmail = User.FindFirstValue(ClaimTypes.Email) ?? User.FindFirstValue("email");
        var effectiveRequest = !string.IsNullOrWhiteSpace(claimEmail)
            ? request with { Email = claimEmail }
            : request;
        var result = await _alertService.CreateStockAlertAsync(effectiveRequest, userId, ct);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [Authorize]
    [HttpPost("price-drop")]
    public async Task<ActionResult<AlertResponse>> CreatePriceDropAlert(
        [FromBody] CreatePriceAlertRequest request, CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var claimEmail = User.FindFirstValue(ClaimTypes.Email) ?? User.FindFirstValue("email");
        var effectiveRequest = !string.IsNullOrWhiteSpace(claimEmail)
            ? request with { Email = claimEmail }
            : request;
        var result = await _alertService.CreatePriceAlertAsync(effectiveRequest, userId, ct);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [Authorize(Policy = "RequireCustomer")]
    [HttpGet]
    public async Task<ActionResult<List<AlertResponse>>> GetMyAlerts(CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var result = await _alertService.GetUserAlertsAsync(userId, ct);
        return Ok(result);
    }
}
