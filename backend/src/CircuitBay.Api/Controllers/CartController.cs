using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.Cart;
using Microsoft.AspNetCore.Mvc;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CartController : ControllerBase
{
    private readonly IInventoryService _inventoryService;

    public CartController(IInventoryService inventoryService)
    {
        _inventoryService = inventoryService;
    }

    [HttpPost("merge")]
    public async Task<ActionResult<CartMergeResponse>> MergeCart(
        [FromBody] CartMergeRequest request, CancellationToken ct)
    {
        if (request.Items.Count > 50)
            return BadRequest(new ProblemDetails { Title = "Cart cannot exceed 50 distinct items." });

        var result = await _inventoryService.MergeCartAsync(request, ct);
        return Ok(result);
    }
}
