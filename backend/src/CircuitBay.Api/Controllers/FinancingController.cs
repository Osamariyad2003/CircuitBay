using System.Security.Claims;
using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.Account;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class FinancingController : ControllerBase
{
    private readonly IAccountService _accountService;

    public FinancingController(IAccountService accountService) => _accountService = accountService;

    [HttpPost("apply")]
    public async Task<ActionResult<FinancingDto>> ApplyForFinancing(
        [FromBody] CreateFinancingRequest request, CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var result = await _accountService.ApplyForFinancingAsync(request, userId, ct);
        return StatusCode(StatusCodes.Status201Created, result);
    }
}
