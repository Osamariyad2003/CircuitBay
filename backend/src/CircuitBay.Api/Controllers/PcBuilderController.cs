using System.Security.Claims;
using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.PcBuilder;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/pc-builder")]
public class PcBuilderController : ControllerBase
{
    private readonly IPcBuilderService _pcBuilder;

    public PcBuilderController(IPcBuilderService pcBuilder) => _pcBuilder = pcBuilder;

    [HttpPost("validate")]
    public async Task<IActionResult> Validate([FromBody] ValidateBuildRequest request, CancellationToken ct)
    {
        if (request.Components.Count == 0)
            return BadRequest(new ProblemDetails { Title = "At least one component is required." });

        var result = await _pcBuilder.ValidateAsync(request, ct);
        return Ok(result);
    }

    [Authorize]
    [EnableRateLimiting("public-write")]
    [HttpPost("builds")]
    public async Task<IActionResult> SaveBuild([FromBody] SaveBuildRequest request, CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest(new ProblemDetails { Title = "Build name is required." });

        if (request.Components.Count is 0 or > 30)
            return BadRequest(new ProblemDetails { Title = "Provide between 1 and 30 components." });

        var result = await _pcBuilder.SaveBuildAsync(userId, request, ct);
        return Created($"/api/pc-builder/builds/{result.ShareCode}", result);
    }

    [HttpGet("builds/{shareCode}")]
    public async Task<IActionResult> GetBuild(string shareCode, CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var build = await _pcBuilder.GetBuildByShareCodeAsync(shareCode, userId, ct);
        if (build == null)
            return NotFound(new ProblemDetails { Title = "Build not found." });
        return Ok(build);
    }

    [Authorize]
    [HttpGet("builds")]
    public async Task<IActionResult> GetMyBuilds(CancellationToken ct)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var builds = await _pcBuilder.GetUserBuildsAsync(userId, ct);
        return Ok(builds);
    }
}
