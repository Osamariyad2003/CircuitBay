using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CircuitBay.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    [Authorize]
    [HttpGet("profile")]
    public IActionResult GetProfile()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";
        var email = User.FindFirstValue(ClaimTypes.Email)
                 ?? User.FindFirstValue("email") ?? "";
        var fullName = User.FindFirstValue(ClaimTypes.Name)
                    ?? User.FindFirstValue("name") ?? "";
        var role = User.FindFirstValue(ClaimTypes.Role)
                ?? User.FindFirstValue("role") ?? "Customer";

        return Ok(new
        {
            userId,
            email,
            fullName,
            phone = (string?)null,
            preferredLocale = "en",
            role
        });
    }
}
