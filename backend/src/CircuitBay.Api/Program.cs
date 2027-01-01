using System.Security.Claims;
using System.Text.Json;
using System.Threading.RateLimiting;
using CircuitBay.Api.Middleware;
using CircuitBay.Infrastructure;
using CircuitBay.Infrastructure.Persistence;
using FluentValidation;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

// Serilog
Log.Logger = new LoggerConfiguration()
    .ReadFrom.Configuration(builder.Configuration)
    .Enrich.FromLogContext()
    .Enrich.WithProperty("Application", "CircuitBay.Api")
    .WriteTo.Console()
    .CreateLogger();
builder.Host.UseSerilog();

// Infrastructure (EF Core + Identity)
builder.Services.AddInfrastructure(builder.Configuration);

// FluentValidation (scan Application assembly)
builder.Services.AddValidatorsFromAssemblyContaining<CircuitBay.Application.Common.Interfaces.IAppDbContext>();

// Clerk JWT Authentication (RS256 via JWKS)
var clerkAuthority = builder.Configuration["Clerk:Authority"]
    ?? throw new InvalidOperationException("Clerk:Authority is required.");

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.Authority = clerkAuthority;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidIssuer = clerkAuthority,
        ValidateAudience = false,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        NameClaimType = ClaimTypes.NameIdentifier,
        ClockSkew = TimeSpan.FromSeconds(30)
    };

    options.Events = new JwtBearerEvents
    {
        OnTokenValidated = context =>
        {
            var sub = context.Principal?.FindFirst("sub")?.Value
                   ?? context.Principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (sub != null && context.Principal?.Identity is ClaimsIdentity identity)
            {
                if (!identity.HasClaim(c => c.Type == ClaimTypes.NameIdentifier))
                    identity.AddClaim(new Claim(ClaimTypes.NameIdentifier, sub));

                // Map Clerk role claims (role / roles / public_metadata.role / metadata.role) to ClaimTypes.Role
                if (!identity.HasClaim(c => c.Type == ClaimTypes.Role))
                {
                    var role = context.Principal.FindFirst("role")?.Value;
                    if (string.IsNullOrWhiteSpace(role))
                    {
                        var metadataJson = context.Principal.FindFirst("public_metadata")?.Value
                                        ?? context.Principal.FindFirst("metadata")?.Value;
                        if (!string.IsNullOrWhiteSpace(metadataJson))
                        {
                            try
                            {
                                using var doc = JsonDocument.Parse(metadataJson);
                                if (doc.RootElement.TryGetProperty("role", out var roleProp) &&
                                    roleProp.ValueKind == JsonValueKind.String)
                                {
                                    role = roleProp.GetString();
                                }
                            }
                            catch (JsonException) { /* ignore malformed metadata claim */ }
                        }
                    }

                    if (!string.IsNullOrWhiteSpace(role))
                        identity.AddClaim(new Claim(ClaimTypes.Role, role));
                }
            }
            return Task.CompletedTask;
        }
    };
});

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("RequireCustomer", policy =>
        policy.RequireRole("Customer", "B2BBuyer", "SalesStaff", "WarehouseStaff", "Admin"));

    options.AddPolicy("RequireB2B", policy =>
        policy.RequireRole("B2BBuyer", "SalesStaff", "Admin"));

    options.AddPolicy("RequireSalesStaff", policy =>
        policy.RequireRole("SalesStaff", "Admin"));

    options.AddPolicy("RequireWarehouseStaff", policy =>
        policy.RequireRole("WarehouseStaff", "Admin"));

    options.AddPolicy("RequireStaff", policy =>
        policy.RequireRole("SalesStaff", "WarehouseStaff", "Admin"));

    options.AddPolicy("RequireAdmin", policy =>
        policy.RequireRole("Admin"));
});

// Rate limiting
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("public-write", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 30,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));
    options.AddPolicy("webhook", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 60,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));
});

// CORS
var allowedOrigins = (builder.Configuration["NEXT_PUBLIC_SITE_URL"] ?? "http://localhost:3000")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

// Controllers + ProblemDetails
builder.Services.AddControllers();
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

// Health checks
builder.Services.AddHealthChecks()
    .AddDbContextCheck<AppDbContext>("postgresql");

// Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "CircuitBay API",
        Version = "v1",
        Description = "Electronics & PC Hardware E-Commerce Platform API"
    });
});

var app = builder.Build();

// Apply pending migrations in all environments; seed sample data only in development
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await db.Database.MigrateAsync();
    if (app.Environment.IsDevelopment())
        await CircuitBay.Infrastructure.Persistence.SeedData.SeedAsync(app.Services);
}

app.UseExceptionHandler();
app.UseSerilogRequestLogging();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("AllowFrontend");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHealthChecks("/health/live", new Microsoft.AspNetCore.Diagnostics.HealthChecks.HealthCheckOptions
{
    Predicate = _ => false
});
app.MapHealthChecks("/health/ready");

app.Run();
