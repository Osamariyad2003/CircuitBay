using System.Security.Claims;
using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.Account;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "RequireCustomer")]
public class AccountController : ControllerBase
{
    private readonly IAccountService _accountService;

    public AccountController(IAccountService accountService) => _accountService = accountService;

    [HttpGet("devices")]
    public async Task<ActionResult<List<DeviceDto>>> GetDevices(CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var result = await _accountService.GetUserDevicesAsync(userId, ct);
        return Ok(result);
    }

    [HttpPost("rma")]
    public async Task<ActionResult<RmaDto>> CreateRma(
        [FromBody] CreateRmaRequest request, CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var result = await _accountService.CreateRmaAsync(request, userId, ct);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpGet("rma")]
    public async Task<ActionResult<List<RmaDto>>> GetRmas(CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var result = await _accountService.GetUserRmasAsync(userId, ct);
        return Ok(result);
    }
}
