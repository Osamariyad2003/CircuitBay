using CircuitBay.Application.Common.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/bundles")]
public class BundlesController : ControllerBase
{
    private readonly IPcBuilderService _pcBuilder;

    public BundlesController(IPcBuilderService pcBuilder) => _pcBuilder = pcBuilder;

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        var bundles = await _pcBuilder.GetBundlesAsync(ct);
        return Ok(bundles);
    }
}
