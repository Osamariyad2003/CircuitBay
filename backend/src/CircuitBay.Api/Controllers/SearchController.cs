using CircuitBay.Application.Common.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/search")]
public class SearchController : ControllerBase
{
    private readonly ICatalogService _catalog;

    public SearchController(ICatalogService catalog) => _catalog = catalog;

    [HttpGet("suggest")]
    public async Task<IActionResult> Suggest(
        [FromQuery] string q,
        [FromQuery] int max = 15,
        CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(q))
            return Ok(new { products = Array.Empty<object>(), categories = Array.Empty<object>() });

        var result = await _catalog.SearchSuggestAsync(q, Math.Clamp(max, 1, 15), ct);
        return Ok(result);
    }
}
