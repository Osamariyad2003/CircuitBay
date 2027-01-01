using CircuitBay.Application.Common.Exceptions;
using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.Account;
using CircuitBay.Domain.Entities;
using CircuitBay.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CircuitBay.Infrastructure.Services;

public class AccountService : IAccountService
{
    private readonly AppDbContext _db;

    public AccountService(AppDbContext db) => _db = db;

    public async Task<List<DeviceDto>> GetUserDevicesAsync(string userId, CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        return await _db.Set<CustomerDevice>()
            .Where(d => d.UserId == userId)
            .Include(d => d.Product)
            .OrderByDescending(d => d.PurchaseDate)
            .Select(d => new DeviceDto(
                d.Id,
                d.Product.Name,
                d.SerialNumber,
                d.Nickname,
                d.PurchaseDate,
                d.WarrantyMonths,
                d.WarrantyExpiresAt,
                d.WarrantyExpiresAt > now,
                (int)Math.Max(0, (d.WarrantyExpiresAt - now).TotalDays)))
            .ToListAsync(ct);
    }

    public async Task<RmaDto> CreateRmaAsync(CreateRmaRequest request, string userId, CancellationToken ct = default)
    {
        var device = await _db.Set<CustomerDevice>()
            .Include(d => d.Product)
            .FirstOrDefaultAsync(d => d.Id == request.DeviceId && d.UserId == userId, ct)
            ?? throw new NotFoundException("Device", request.DeviceId);

        if (device.WarrantyExpiresAt <= DateTime.UtcNow)
            throw new ConflictException("Warranty has expired for this device.");

        var hasOpenRma = await _db.Set<RmaRequest>().AnyAsync(r =>
            r.DeviceId == device.Id &&
            r.UserId == userId &&
            r.Status != Domain.Enums.RmaStatus.Completed &&
            r.Status != Domain.Enums.RmaStatus.Rejected, ct);
        if (hasOpenRma)
            throw new ConflictException("An active RMA request already exists for this device.");

        var rmaNumber = $"RMA-{DateTime.UtcNow:yyMMdd}-{Convert.ToHexStringLower(System.Security.Cryptography.RandomNumberGenerator.GetBytes(4))}";

        var rma = new RmaRequest
        {
            UserId = userId,
            DeviceId = device.Id,
            RmaNumber = rmaNumber,
            Reason = request.Reason,
            Description = request.Description,
            Status = Domain.Enums.RmaStatus.Submitted
        };

        _db.Set<RmaRequest>().Add(rma);
        await _db.SaveChangesAsync(ct);

        return new RmaDto(
            rma.Id, rma.RmaNumber, rma.DeviceId, device.Product.Name,
            device.SerialNumber, rma.Reason, rma.Description,
            rma.Status.ToString(), rma.TrackingNumber, rma.CreatedAt, rma.ResolvedAt);
    }

    public async Task<List<RmaDto>> GetUserRmasAsync(string userId, CancellationToken ct = default)
    {
        return await _db.Set<RmaRequest>()
            .Where(r => r.UserId == userId)
            .Include(r => r.Device).ThenInclude(d => d.Product)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new RmaDto(
                r.Id, r.RmaNumber, r.DeviceId, r.Device.Product.Name,
                r.Device.SerialNumber, r.Reason, r.Description,
                r.Status.ToString(), r.TrackingNumber, r.CreatedAt, r.ResolvedAt))
            .ToListAsync(ct);
    }

    public async Task<B2BQuoteDto> CreateQuoteAsync(CreateB2BQuoteRequest request, string userId, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.CompanyName) || string.IsNullOrWhiteSpace(request.Email))
            throw new BadRequestException("Company name and email are required.");
        if (request.Items == null || request.Items.Count == 0)
            throw new BadRequestException("Quote must include at least one item.");
        if (request.Items.Any(i => i.Quantity <= 0))
            throw new BadRequestException("Item quantities must be greater than zero.");

        var productIds = request.Items.Select(i => i.ProductId).Distinct().ToList();
        var products = await _db.Products
            .Where(p => productIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id, ct);

        var missingProducts = productIds.Except(products.Keys).ToList();
        if (missingProducts.Count > 0)
            throw new NotFoundException("Product", missingProducts[0]);

        var variantIds = request.Items.Where(i => i.VariantId.HasValue).Select(i => i.VariantId!.Value).Distinct().ToList();
        if (variantIds.Count > 0)
        {
            var variantMap = await _db.ProductVariants
                .Where(v => variantIds.Contains(v.Id))
                .ToDictionaryAsync(v => v.Id, v => v.ProductId, ct);
            foreach (var item in request.Items.Where(i => i.VariantId.HasValue))
            {
                if (!variantMap.TryGetValue(item.VariantId!.Value, out var pid) || pid != item.ProductId)
                    throw new BadRequestException($"Variant {item.VariantId} does not belong to product {item.ProductId}.");
            }
        }

        var quote = new B2BQuote
        {
            UserId = userId,
            CompanyName = request.CompanyName,
            ContactName = request.ContactName,
            Email = request.Email,
            Phone = request.Phone,
            TaxId = request.TaxId,
            Requirements = request.Requirements,
            Status = QuoteStatus.Pending,
            Items = request.Items.Select(i => new B2BQuoteItem
            {
                ProductId = i.ProductId,
                VariantId = i.VariantId,
                Quantity = i.Quantity,
                Notes = i.Notes
            }).ToList()
        };

        _db.Set<B2BQuote>().Add(quote);
        await _db.SaveChangesAsync(ct);

        return new B2BQuoteDto(
            quote.Id, quote.CompanyName, quote.ContactName,
            quote.Status.ToString(), quote.QuotedTotalJod,
            quote.CreatedAt, quote.ExpiresAt,
            quote.Items.Select(i => new B2BQuoteItemDto(
                i.ProductId,
                products.TryGetValue(i.ProductId, out var p) ? p.Name : "Unknown",
                i.Quantity, i.UnitPriceJod, i.Notes)).ToList());
    }

    public async Task<List<B2BQuoteDto>> GetUserQuotesAsync(string userId, CancellationToken ct = default)
    {
        return await _db.Set<B2BQuote>()
            .Where(q => q.UserId == userId)
            .Include(q => q.Items).ThenInclude(i => i.Product)
            .OrderByDescending(q => q.CreatedAt)
            .Select(q => new B2BQuoteDto(
                q.Id, q.CompanyName, q.ContactName,
                q.Status.ToString(), q.QuotedTotalJod,
                q.CreatedAt, q.ExpiresAt,
                q.Items.Select(i => new B2BQuoteItemDto(
                    i.ProductId, i.Product.Name, i.Quantity, i.UnitPriceJod, i.Notes)).ToList()))
            .ToListAsync(ct);
    }

    public async Task<List<AddressDto>> GetAddressesAsync(string userId, CancellationToken ct = default)
    {
        return await _db.Addresses
            .Where(a => a.UserId == userId)
            .OrderByDescending(a => a.IsDefault)
            .ThenByDescending(a => a.CreatedAt)
            .Select(a => new AddressDto(a.Id, a.Label, a.FullName, a.Phone, a.Street, a.City, a.Country, a.IsDefault))
            .ToListAsync(ct);
    }

    public async Task<AddressDto> CreateAddressAsync(CreateAddressRequest request, string userId, CancellationToken ct = default)
    {
        var strategy = _db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await _db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, ct);
            var isFirst = !await _db.Addresses.AnyAsync(a => a.UserId == userId, ct);

            var address = new Address
            {
                UserId = userId,
                Label = request.Label,
                FullName = request.FullName,
                Phone = request.Phone,
                Street = request.Street,
                City = request.City,
                Country = request.Country,
                IsDefault = isFirst
            };

            _db.Addresses.Add(address);
            await _db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);

            return new AddressDto(address.Id, address.Label, address.FullName, address.Phone, address.Street, address.City, address.Country, address.IsDefault);
        });
    }

    public async Task<AddressDto> UpdateAddressAsync(int id, UpdateAddressRequest request, string userId, CancellationToken ct = default)
    {
        var address = await _db.Addresses.FirstOrDefaultAsync(a => a.Id == id && a.UserId == userId, ct)
            ?? throw new NotFoundException("Address", id);

        address.Label = request.Label;
        address.FullName = request.FullName;
        address.Phone = request.Phone;
        address.Street = request.Street;
        address.City = request.City;
        address.Country = request.Country;

        await _db.SaveChangesAsync(ct);

        return new AddressDto(address.Id, address.Label, address.FullName, address.Phone, address.Street, address.City, address.Country, address.IsDefault);
    }

    public async Task DeleteAddressAsync(int id, string userId, CancellationToken ct = default)
    {
        var strategy = _db.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await _db.Database.BeginTransactionAsync(ct);
            var address = await _db.Addresses.FirstOrDefaultAsync(a => a.Id == id && a.UserId == userId, ct)
                ?? throw new NotFoundException("Address", id);

            var wasDefault = address.IsDefault;
            _db.Addresses.Remove(address);
            await _db.SaveChangesAsync(ct);

            if (wasDefault)
            {
                var next = await _db.Addresses.Where(a => a.UserId == userId).OrderBy(a => a.CreatedAt).FirstOrDefaultAsync(ct);
                if (next != null)
                {
                    next.IsDefault = true;
                    await _db.SaveChangesAsync(ct);
                }
            }

            await tx.CommitAsync(ct);
        });
    }

    public async Task SetDefaultAddressAsync(int id, string userId, CancellationToken ct = default)
    {
        var strategy = _db.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await _db.Database.BeginTransactionAsync(ct);
            var addresses = await _db.Addresses.Where(a => a.UserId == userId).ToListAsync(ct);
            if (!addresses.Any(a => a.Id == id))
                throw new NotFoundException("Address", id);

            foreach (var a in addresses)
                a.IsDefault = a.Id == id;

            await _db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
        });
    }

    public async Task<FinancingDto> ApplyForFinancingAsync(CreateFinancingRequest request, string? userId, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.FullName) || string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.NationalId))
            throw new BadRequestException("Full name, email, and national ID are required.");
        if (request.MonthlyIncomeJod <= 0)
            throw new BadRequestException("Monthly income must be greater than zero.");
        if (request.RequestedAmountJod <= 0)
            throw new BadRequestException("Requested amount must be greater than zero.");
        if (request.TermMonths is < 1 or > 120)
            throw new BadRequestException("Term must be between 1 and 120 months.");
        if (request.ProductId.HasValue && !await _db.Products.AnyAsync(p => p.Id == request.ProductId.Value, ct))
            throw new NotFoundException("Product", request.ProductId.Value);

        // Mask national ID keeping only last 4 characters to minimize plaintext PII exposure
        var rawId = request.NationalId.Trim();
        var maskedId = rawId.Length > 4
            ? new string('*', rawId.Length - 4) + rawId[^4..]
            : new string('*', rawId.Length);

        var app = new FinancingApplication
        {
            UserId = userId,
            FullName = request.FullName.Trim(),
            Email = request.Email.Trim(),
            Phone = request.Phone.Trim(),
            NationalId = maskedId,
            MonthlyIncomeJod = request.MonthlyIncomeJod,
            EmployerName = request.EmployerName.Trim(),
            ProductId = request.ProductId,
            RequestedAmountJod = request.RequestedAmountJod,
            TermMonths = request.TermMonths,
            Status = FinancingStatus.Submitted
        };

        _db.Set<FinancingApplication>().Add(app);
        await _db.SaveChangesAsync(ct);

        return new FinancingDto(
            app.Id, app.FullName, app.Status.ToString(),
            app.RequestedAmountJod, app.TermMonths, app.CreatedAt);
    }
}
