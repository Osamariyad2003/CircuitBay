using CircuitBay.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/inventory")]
public class InventoryController : ControllerBase
{
    private readonly AppDbContext _db;

    public InventoryController(AppDbContext db) => _db = db;

    [HttpGet("{variantId:int}")]
    public async Task<IActionResult> Check(int variantId, CancellationToken ct)
    {
        var exists = await _db.ProductVariants
            .AnyAsync(v => v.Id == variantId && v.Product.IsActive, ct);
        if (!exists)
            return NotFound(new ProblemDetails { Title = "Variant not found." });

        var available = await _db.InventoryItems
            .Where(i => i.VariantId == variantId)
            .SumAsync(i => Math.Max(0, i.OnHandQty - i.ReservedQty), ct);

        return Ok(new { available });
    }
}
