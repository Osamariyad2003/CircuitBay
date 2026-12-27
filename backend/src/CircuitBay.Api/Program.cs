using System.Text;
using CircuitBay.Api.Middleware;
using CircuitBay.Infrastructure;
using CircuitBay.Infrastructure.Persistence;
using FluentValidation;
using Microsoft.AspNetCore.Authentication.JwtBearer;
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

// JWT Authentication
var jwtSecret = builder.Configuration["JWT:Secret"]
    ?? throw new InvalidOperationException("JWT:Secret is required.");
var jwtIssuer = builder.Configuration["JWT:Issuer"] ?? "CircuitBay";
var jwtAudience = builder.Configuration["JWT:Audience"] ?? "CircuitBay";

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtIssuer,
        ValidAudience = jwtAudience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
        ClockSkew = TimeSpan.Zero
    };

    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            context.Token = context.Request.Cookies["access_token"];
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

// CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(
                builder.Configuration["NEXT_PUBLIC_SITE_URL"] ?? "http://localhost:3000")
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

// Apply pending migrations and seed in development
if (app.Environment.IsDevelopment())
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await db.Database.MigrateAsync();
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
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHealthChecks("/health/live", new Microsoft.AspNetCore.Diagnostics.HealthChecks.HealthCheckOptions
{
    Predicate = _ => false
});
app.MapHealthChecks("/health/ready");

app.Run();
