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

    [HttpGet("addresses")]
    public async Task<ActionResult<List<AddressDto>>> GetAddresses(CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        return Ok(await _accountService.GetAddressesAsync(userId, ct));
    }

    [HttpPost("addresses")]
    public async Task<ActionResult<AddressDto>> CreateAddress([FromBody] CreateAddressRequest request, CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var result = await _accountService.CreateAddressAsync(request, userId, ct);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpPut("addresses/{id:int}")]
    public async Task<ActionResult<AddressDto>> UpdateAddress(int id, [FromBody] UpdateAddressRequest request, CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        return Ok(await _accountService.UpdateAddressAsync(id, request, userId, ct));
    }

    [HttpDelete("addresses/{id:int}")]
    public async Task<IActionResult> DeleteAddress(int id, CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        await _accountService.DeleteAddressAsync(id, userId, ct);
        return NoContent();
    }

    [HttpPatch("addresses/{id:int}/default")]
    public async Task<IActionResult> SetDefaultAddress(int id, CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        await _accountService.SetDefaultAddressAsync(id, userId, ct);
        return NoContent();
    }
}
