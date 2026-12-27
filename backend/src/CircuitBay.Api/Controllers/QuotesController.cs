using System.Security.Claims;
using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.Account;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "RequireB2B")]
public class QuotesController : ControllerBase
{
    private readonly IAccountService _accountService;

    public QuotesController(IAccountService accountService) => _accountService = accountService;

    [HttpPost]
    public async Task<ActionResult<B2BQuoteDto>> CreateQuote(
        [FromBody] CreateB2BQuoteRequest request, CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var result = await _accountService.CreateQuoteAsync(request, userId, ct);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpGet]
    public async Task<ActionResult<List<B2BQuoteDto>>> GetQuotes(CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var result = await _accountService.GetUserQuotesAsync(userId, ct);
        return Ok(result);
    }
}
