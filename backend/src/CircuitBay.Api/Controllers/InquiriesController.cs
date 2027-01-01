using System.Security.Claims;
using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.Inquiry;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class InquiriesController : ControllerBase
{
    private readonly IInquiryService _inquiryService;

    public InquiriesController(IInquiryService inquiryService) => _inquiryService = inquiryService;

    [EnableRateLimiting("public-write")]
    [HttpPost]
    public async Task<ActionResult<InquiryResponse>> CreateInquiry(
        [FromBody] CreateInquiryRequest request, CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var result = await _inquiryService.CreateInquiryAsync(request, userId, ct);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [Authorize(Policy = "RequireStaff")]
    [HttpGet]
    public async Task<ActionResult<List<InquiryResponse>>> GetInquiries(
        [FromQuery] bool? resolved, CancellationToken ct)
    {
        var result = await _inquiryService.GetAllInquiriesAsync(resolved, ct);
        return Ok(result);
    }
}
