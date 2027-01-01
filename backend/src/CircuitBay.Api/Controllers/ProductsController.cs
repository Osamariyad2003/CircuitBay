using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.Catalog;
using CircuitBay.Domain.Enums;
using Microsoft.AspNetCore.Mvc;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    private readonly ICatalogService _catalog;

    public ProductsController(ICatalogService catalog) => _catalog = catalog;

    [HttpGet]
    public async Task<IActionResult> List(
        [FromQuery] string? category,
        [FromQuery] string? brand,
        [FromQuery] string? search,
        [FromQuery] decimal? minPrice,
        [FromQuery] decimal? maxPrice,
        [FromQuery] bool? inStock,
        [FromQuery] ProductCondition? condition,
        [FromQuery] string? sortBy,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 24,
        [FromQuery] bool? featured = null,
        CancellationToken ct = default)
    {
        // Extract dynamic spec filters from query string (spec.key=value)
        var specs = new Dictionary<string, string>();
        foreach (var key in Request.Query.Keys.Where(k => k.StartsWith("spec.")))
        {
            var specKey = key["spec.".Length..];
            var specVal = Request.Query[key].ToString();
            if (!string.IsNullOrEmpty(specKey) && !string.IsNullOrEmpty(specVal))
                specs[specKey] = specVal;
        }

        var request = new ProductListRequest
        {
            CategorySlug = category,
            BrandSlug = brand,
            Search = search,
            MinPrice = minPrice,
            MaxPrice = maxPrice,
            InStock = inStock,
            Condition = condition,
            Specs = specs.Count > 0 ? specs : null,
            SortBy = sortBy ?? "relevance",
            Page = Math.Max(1, page),
            PageSize = Math.Clamp(pageSize, 1, 60),
            IsFeatured = featured
        };

        var result = await _catalog.GetProductsAsync(request, ct);
        return Ok(result);
    }

    [HttpGet("{slug}")]
    public async Task<IActionResult> GetBySlug(string slug, CancellationToken ct)
    {
        var product = await _catalog.GetProductBySlugAsync(slug, ct);
        return Ok(product);
    }

    [HttpGet("compare")]
    public async Task<IActionResult> Compare(
        [FromQuery] string ids,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(ids))
            return BadRequest(new ProblemDetails { Title = "ids query parameter is required." });

        var rawTokens = ids.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        var idList = new List<int>();
        foreach (var token in rawTokens)
        {
            if (!int.TryParse(token, out var id) || id <= 0)
                return BadRequest(new ProblemDetails { Title = $"Invalid product ID: '{token}'." });
            if (!idList.Contains(id))
                idList.Add(id);
        }

        if (idList.Count is 0 or > 4)
            return BadRequest(new ProblemDetails { Title = "Provide 1–4 valid product IDs." });

        var result = await _catalog.CompareProductsAsync(idList, ct);
        return Ok(result);
    }

    [HttpGet("{id:int}/availability")]
    public async Task<IActionResult> Availability(int id, CancellationToken ct)
    {
        var result = await _catalog.GetAvailabilityAsync(id, ct);
        return Ok(result);
    }
}
