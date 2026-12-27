using CircuitBay.Application.Common.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/categories")]
public class CategoriesController : ControllerBase
{
    private readonly ICatalogService _catalog;

    public CategoriesController(ICatalogService catalog) => _catalog = catalog;

    [HttpGet]
    public async Task<IActionResult> GetTree(CancellationToken ct)
    {
        var tree = await _catalog.GetCategoryTreeAsync(ct);
        return Ok(tree);
    }
}
