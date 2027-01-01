using CircuitBay.Application.Common.Exceptions;
using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.Inquiry;
using CircuitBay.Domain.Entities;
using CircuitBay.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CircuitBay.Infrastructure.Services;

public class InquiryService : IInquiryService
{
    private readonly AppDbContext _db;

    public InquiryService(AppDbContext db) => _db = db;

    public async Task<InquiryResponse> CreateInquiryAsync(CreateInquiryRequest request, string? userId, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.CustomerName) || string.IsNullOrWhiteSpace(request.Message))
            throw new BadRequestException("Customer name and message are required.");
        if (request.Message.Length > 2000)
            throw new BadRequestException("Message cannot exceed 2000 characters.");
        if (request.ProductId.HasValue && !await _db.Products.AnyAsync(p => p.Id == request.ProductId.Value, ct))
            throw new NotFoundException("Product", request.ProductId.Value);
        if (request.VariantId.HasValue && !await _db.ProductVariants.AnyAsync(v => v.Id == request.VariantId.Value, ct))
            throw new NotFoundException("ProductVariant", request.VariantId.Value);

        var inquiry = new Inquiry
        {
            Type = request.Type,
            ProductId = request.ProductId,
            VariantId = request.VariantId,
            UserId = userId,
            CustomerName = request.CustomerName,
            Email = request.Email,
            Phone = request.Phone,
            Message = request.Message,
            IsResolved = false
        };

        _db.Inquiries.Add(inquiry);
        await _db.SaveChangesAsync(ct);

        string? productName = null;
        if (request.ProductId.HasValue)
        {
            productName = await _db.Products
                .Where(p => p.Id == request.ProductId.Value)
                .Select(p => p.Name)
                .FirstOrDefaultAsync(ct);
        }

        return new InquiryResponse(
            inquiry.Id, inquiry.Type.ToString(), inquiry.ProductId, productName,
            inquiry.CustomerName, inquiry.Email, inquiry.IsResolved, inquiry.CreatedAt);
    }

    public async Task<List<InquiryResponse>> GetAllInquiriesAsync(bool? resolved, CancellationToken ct = default)
    {
        var query = _db.Inquiries.Include(i => i.Product).AsQueryable();

        if (resolved.HasValue)
            query = query.Where(i => i.IsResolved == resolved.Value);

        return await query
            .OrderByDescending(i => i.CreatedAt)
            .Take(200)
            .Select(i => new InquiryResponse(
                i.Id, i.Type.ToString(), i.ProductId, i.Product != null ? i.Product.Name : null,
                i.CustomerName, i.Email, i.IsResolved, i.CreatedAt))
            .ToListAsync(ct);
    }
}
