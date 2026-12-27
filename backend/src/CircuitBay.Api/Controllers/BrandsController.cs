using CircuitBay.Application.Common.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/brands")]
public class BrandsController : ControllerBase
{
    private readonly ICatalogService _catalog;

    public BrandsController(ICatalogService catalog) => _catalog = catalog;

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        var brands = await _catalog.GetBrandsAsync(ct);
        return Ok(brands);
    }
}
