using CircuitBay.Application.Common.Exceptions;
using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.Alerts;
using CircuitBay.Domain.Entities;
using CircuitBay.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CircuitBay.Infrastructure.Services;

public class AlertService : IAlertService
{
    private readonly AppDbContext _db;

    public AlertService(AppDbContext db) => _db = db;

    public async Task<AlertResponse> CreateStockAlertAsync(CreateStockAlertRequest request, string? userId, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.Email))
            throw new BadRequestException("Email is required.");

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var variant = await _db.ProductVariants.FindAsync([request.VariantId], ct)
            ?? throw new NotFoundException("ProductVariant", request.VariantId);

        var existing = await _db.Set<StockAlert>()
            .FirstOrDefaultAsync(a =>
                a.VariantId == request.VariantId &&
                a.UserId == userId &&
                a.Email == normalizedEmail &&
                !a.IsTriggered, ct);

        if (existing != null)
            return new AlertResponse(existing.Id, "Restock", existing.VariantId, existing.Email, existing.IsTriggered, existing.CreatedAt);

        var alert = new StockAlert
        {
            VariantId = request.VariantId,
            UserId = userId,
            Email = normalizedEmail,
            IsTriggered = false
        };

        _db.Set<StockAlert>().Add(alert);
        await _db.SaveChangesAsync(ct);

        return new AlertResponse(alert.Id, "Restock", alert.VariantId, alert.Email, alert.IsTriggered, alert.CreatedAt);
    }

    public async Task<AlertResponse> CreatePriceAlertAsync(CreatePriceAlertRequest request, string? userId, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.Email))
            throw new BadRequestException("Email is required.");
        if (request.TargetPriceJod <= 0)
            throw new BadRequestException("Target price must be greater than zero.");

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var variant = await _db.ProductVariants.FindAsync([request.VariantId], ct)
            ?? throw new NotFoundException("ProductVariant", request.VariantId);

        var existing = await _db.Set<PriceAlert>()
            .FirstOrDefaultAsync(a =>
                a.VariantId == request.VariantId &&
                a.UserId == userId &&
                a.Email == normalizedEmail &&
                !a.IsTriggered, ct);

        if (existing != null)
        {
            existing.TargetPriceJod = request.TargetPriceJod;
            await _db.SaveChangesAsync(ct);
            return new AlertResponse(existing.Id, "PriceDrop", existing.VariantId, existing.Email, existing.IsTriggered, existing.CreatedAt);
        }

        var alert = new PriceAlert
        {
            VariantId = request.VariantId,
            UserId = userId,
            Email = normalizedEmail,
            TargetPriceJod = request.TargetPriceJod,
            IsTriggered = false
        };

        _db.Set<PriceAlert>().Add(alert);
        await _db.SaveChangesAsync(ct);

        return new AlertResponse(alert.Id, "PriceDrop", alert.VariantId, alert.Email, alert.IsTriggered, alert.CreatedAt);
    }

    public async Task<List<AlertResponse>> GetUserAlertsAsync(string userId, CancellationToken ct = default)
    {
        var stockAlerts = await _db.Set<StockAlert>()
            .Where(a => a.UserId == userId)
            .OrderByDescending(a => a.CreatedAt)
            .Select(a => new AlertResponse(a.Id, "Restock", a.VariantId, a.Email, a.IsTriggered, a.CreatedAt))
            .ToListAsync(ct);

        var priceAlerts = await _db.Set<PriceAlert>()
            .Where(a => a.UserId == userId)
            .OrderByDescending(a => a.CreatedAt)
            .Select(a => new AlertResponse(a.Id, "PriceDrop", a.VariantId, a.Email, a.IsTriggered, a.CreatedAt))
            .ToListAsync(ct);

        return stockAlerts.Concat(priceAlerts).OrderByDescending(a => a.CreatedAt).ToList();
    }
}
