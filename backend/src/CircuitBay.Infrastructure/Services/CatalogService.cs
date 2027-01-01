using System.Text.Json;
using CircuitBay.Application.Common.Exceptions;
using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.Catalog;
using CircuitBay.Domain.Enums;
using CircuitBay.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CircuitBay.Infrastructure.Services;

public class CatalogService : ICatalogService
{
    private readonly AppDbContext _db;

    public CatalogService(AppDbContext db) => _db = db;

    public async Task<List<CategoryDto>> GetCategoryTreeAsync(CancellationToken ct)
    {
        var categories = await _db.Categories
            .Where(c => c.IsActive)
            .OrderBy(c => c.SortOrder)
            .Select(c => new
            {
                c.Id, c.Name, c.NameAr, c.Slug, c.Description, c.DescriptionAr,
                c.ImageUrl, c.Path, c.ParentId, c.SortOrder,
                ProductCount = c.Products.Count(p => p.IsActive)
            })
            .ToListAsync(ct);

        var lookup = categories.ToDictionary(c => c.Id);
        var roots = new List<CategoryDto>();

        CategoryDto ToDto(int id)
        {
            var c = lookup[id];
            var children = categories
                .Where(x => x.ParentId == id)
                .OrderBy(x => x.SortOrder)
                .Select(x => ToDto(x.Id))
                .ToList();
            return new CategoryDto(c.Id, c.Name, c.NameAr, c.Slug, c.Description,
                c.DescriptionAr, c.ImageUrl, c.Path, c.ParentId, c.SortOrder,
                c.ProductCount, children);
        }

        foreach (var c in categories.Where(x => x.ParentId == null).OrderBy(x => x.SortOrder))
            roots.Add(ToDto(c.Id));

        return roots;
    }

    public async Task<SearchSuggestResult> SearchSuggestAsync(string query, int max, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(query) || query.Length < 2)
            return new SearchSuggestResult([], []);

        var trimmed = EscapeLikePattern(query.Trim());

        // pg_trgm similarity search on products
        var products = await _db.Products
            .Where(p => p.IsActive)
            .Where(p => EF.Functions.ILike(p.Name, $"%{trimmed}%")
                     || EF.Functions.ILike(p.NameAr, $"%{trimmed}%"))
            .OrderBy(p => p.Name)
            .Take(max)
            .Select(p => new ProductSuggestDto(
                p.Id, p.Name, p.NameAr, p.Slug, p.MainImageUrl,
                p.Variants.Where(v => v.InventoryItems.Any(i => i.OnHandQty - i.ReservedQty > 0))
                    .Min(v => (decimal?)v.PriceJod) ?? p.Variants.Min(v => (decimal?)v.PriceJod) ?? 0m
            ))
            .ToListAsync(ct);

        var catLimit = Math.Max(3, max - products.Count);
        var categories = await _db.Categories
            .Where(c => c.IsActive)
            .Where(c => EF.Functions.ILike(c.Name, $"%{trimmed}%")
                     || EF.Functions.ILike(c.NameAr, $"%{trimmed}%"))
            .OrderBy(c => c.Name)
            .Take(catLimit)
            .Select(c => new CategorySuggestDto(c.Id, c.Name, c.NameAr, c.Slug))
            .ToListAsync(ct);

        return new SearchSuggestResult(products, categories);
    }

    public async Task<ProductListResponse> GetProductsAsync(ProductListRequest request, CancellationToken ct)
    {
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 60);

        var query = _db.Products
            .Where(p => p.IsActive)
            .AsQueryable();

        // Category filter (include subcategories via Path prefix)
        if (!string.IsNullOrEmpty(request.CategorySlug))
        {
            var cat = await _db.Categories.FirstOrDefaultAsync(
                c => c.Slug == request.CategorySlug && c.IsActive, ct);
            if (cat == null)
            {
                query = query.Where(_ => false);
            }
            else
            {
                var catPath = cat.Path;
                var catPathPrefix = catPath.EndsWith('/') ? catPath : catPath + "/";
                query = query.Where(p =>
                    p.Category.Path == catPath || p.Category.Path.StartsWith(catPathPrefix));
            }
        }

        // Brand filter
        if (!string.IsNullOrEmpty(request.BrandSlug))
            query = query.Where(p => p.Brand.Slug == request.BrandSlug);

        // Featured filter
        if (request.IsFeatured == true)
            query = query.Where(p => p.IsFeatured);

        // Text search
        if (!string.IsNullOrEmpty(request.Search))
        {
            var term = EscapeLikePattern(request.Search.Trim());
            query = query.Where(p =>
                EF.Functions.ILike(p.Name, $"%{term}%")
                || EF.Functions.ILike(p.NameAr, $"%{term}%")
                || EF.Functions.ILike(p.Brand.Name, $"%{term}%"));
        }

        // Price range filter
        if (request.MinPrice.HasValue)
            query = query.Where(p => p.Variants.Any(v => v.PriceJod >= request.MinPrice.Value));
        if (request.MaxPrice.HasValue)
            query = query.Where(p => p.Variants.Any(v => v.PriceJod <= request.MaxPrice.Value));

        // In-stock filter
        if (request.InStock == true)
            query = query.Where(p => p.Variants.Any(v =>
                v.InventoryItems.Any(i => i.OnHandQty - i.ReservedQty > 0)));

        // Condition filter
        if (request.Condition.HasValue)
            query = query.Where(p => p.Variants.Any(v => v.Condition == request.Condition.Value));

        // Dynamic JSONB spec filters (spec.key=value)
        if (request.Specs is { Count: > 0 } && _db.Database.IsNpgsql())
        {
            foreach (var (specKey, specValue) in request.Specs)
            {
                if (string.IsNullOrWhiteSpace(specKey) || string.IsNullOrWhiteSpace(specValue))
                    continue;
                var filterJson = JsonSerializer.Serialize(new Dictionary<string, string> { [specKey] = specValue });
                query = query.Where(p => p.Variants.Any(v => EF.Functions.JsonContains(v.Specs, filterJson)));
            }
        }

        // ── Facets (computed on the filtered set before pagination) ──
        // EF Core DbContext is not thread-safe — run queries sequentially.
        var facetQuery = query;

        var totalCount = await facetQuery.CountAsync(ct);

        var brandFacets = await facetQuery
            .GroupBy(p => new { Slug = p.Brand.Slug, Name = p.Brand.Name })
            .Select(g => new { g.Key.Slug, g.Key.Name, Count = g.Count() })
            .OrderByDescending(f => f.Count)
            .ToListAsync(ct);

        var categoryFacets = await facetQuery
            .GroupBy(p => new { Slug = p.Category.Slug, Name = p.Category.Name })
            .Select(g => new { g.Key.Slug, g.Key.Name, Count = g.Count() })
            .OrderByDescending(f => f.Count)
            .ToListAsync(ct);

        var conditionFacets = await facetQuery
            .SelectMany(p => p.Variants)
            .GroupBy(v => v.Condition)
            .Select(g => new { Key = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        var priceMin = await facetQuery
            .SelectMany(p => p.Variants)
            .MinAsync(v => (decimal?)v.PriceJod, ct) ?? 0;

        var priceMax = await facetQuery
            .SelectMany(p => p.Variants)
            .MaxAsync(v => (decimal?)v.PriceJod, ct) ?? 0;

        // Dynamic jsonb spec facets — extracted via raw SQL for top spec keys
        var specFacets = await BuildSpecFacetsAsync(facetQuery, ct);

        var facets = new FacetResult(
            brandFacets.Select(f => new FacetBucket(f.Slug, f.Name, f.Count)).ToList(),
            categoryFacets.Select(f => new FacetBucket(f.Slug, f.Name, f.Count)).ToList(),
            conditionFacets.Select(f => new FacetBucket(f.Key.ToString(), f.Key.ToString(), f.Count)).ToList(),
            specFacets, priceMin, priceMax);

        // ── Sorting ──
        query = request.SortBy switch
        {
            "price_asc" => query.OrderBy(p => p.Variants.Min(v => (decimal?)v.PriceJod) ?? decimal.MaxValue),
            "price_desc" => query.OrderByDescending(p => p.Variants.Min(v => (decimal?)v.PriceJod) ?? 0m),
            "newest" => query.OrderByDescending(p => p.CreatedAt),
            "name_asc" => query.OrderBy(p => p.Name),
            "name_desc" => query.OrderByDescending(p => p.Name),
            _ => !string.IsNullOrEmpty(request.Search)
                ? query.OrderBy(p => p.Name) // relevance fallback
                : query.OrderByDescending(p => p.IsFeatured).ThenByDescending(p => p.CreatedAt)
        };

        // ── Pagination + projection ──
        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new ProductCardDto(
                p.Id, p.Name, p.NameAr, p.Slug, p.MainImageUrl,
                p.Brand.Name, p.Brand.Slug,
                p.Category.Name, p.Category.Slug,
                p.Variants.Min(v => (decimal?)v.PriceJod) ?? 0m,
                p.Variants.Min(v => v.CompareAtPriceJod),
                p.Variants.Any(v => v.InventoryItems.Any(i => i.OnHandQty - i.ReservedQty > 0)),
                p.IsFeatured
            ))
            .ToListAsync(ct);

        var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);

        return new ProductListResponse(items, totalCount, page, pageSize, totalPages, facets);
    }

    public async Task<ProductDetailDto> GetProductBySlugAsync(string slug, CancellationToken ct)
    {
        var product = await _db.Products
            .Include(p => p.Brand)
            .Include(p => p.Category)
            .Include(p => p.Variants).ThenInclude(v => v.InventoryItems)
            .Include(p => p.OptionGroups).ThenInclude(g => g.Values)
            .Include(p => p.Images)
            .Where(p => p.IsActive && p.Slug == slug)
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("Product", slug);

        var brand = new BrandDto(product.Brand.Id, product.Brand.Name,
            product.Brand.Slug, product.Brand.LogoUrl);

        var category = new CategoryBreadcrumbDto(product.Category.Id,
            product.Category.Name, product.Category.NameAr,
            product.Category.Slug, product.Category.Path);

        var variants = product.Variants
            .OrderBy(v => v.PriceJod)
            .Select(v => new VariantDto(
                v.Id, v.Sku, v.VariantLabel, v.Condition,
                v.PriceJod, v.CompareAtPriceJod, v.WeightGrams, v.ImageUrl,
                v.Specs,
                v.InventoryItems.Sum(i => Math.Max(0, i.OnHandQty - i.ReservedQty))
            ))
            .ToList();

        var optionGroups = product.OptionGroups
            .OrderBy(g => g.SortOrder)
            .Select(g => new OptionGroupDto(
                g.Id, g.Name, g.NameAr, g.SortOrder,
                g.Values.OrderBy(v => v.SortOrder)
                    .Select(v => new OptionValueDto(v.Id, v.Label, v.LabelAr, v.PriceAdjustmentJod, v.SortOrder))
                    .ToList()
            ))
            .ToList();

        var images = product.Images
            .OrderBy(i => i.SortOrder)
            .Select(i => new ProductImageDto(i.Id, i.Url, i.AltText, i.SortOrder))
            .ToList();

        return new ProductDetailDto(
            product.Id, product.Name, product.NameAr, product.Slug,
            product.Description, product.DescriptionAr, product.MainImageUrl,
            brand, category, product.IsFeatured,
            variants, optionGroups, images
        );
    }

    public async Task<CompareResult> CompareProductsAsync(List<int> ids, CancellationToken ct)
    {
        if (ids.Count is 0 or > 4)
            throw new BadRequestException("Compare 1–4 products.");

        var products = await _db.Products
            .Where(p => ids.Contains(p.Id) && p.IsActive)
            .Include(p => p.Brand)
            .Include(p => p.Variants).ThenInclude(v => v.InventoryItems)
            .ToListAsync(ct);

        var allSpecKeys = products
            .SelectMany(p => p.Variants.SelectMany(v => v.Specs.Keys))
            .Distinct()
            .OrderBy(k => k)
            .ToList();

        var items = products.Select(p =>
        {
            var primaryVariant = p.Variants.OrderBy(v => v.PriceJod).FirstOrDefault();
            var mergedSpecs = new Dictionary<string, JsonElement>();
            if (primaryVariant != null)
            {
                foreach (var key in allSpecKeys)
                {
                    if (primaryVariant.Specs.TryGetValue(key, out var val))
                        mergedSpecs[key] = val;
                }
            }

            return new CompareProductDto(
                p.Id, p.Name, p.NameAr, p.Slug, p.MainImageUrl, p.Brand.Name,
                primaryVariant?.PriceJod ?? 0m,
                p.Variants.Count > 0 ? p.Variants.Min(v => v.CompareAtPriceJod) : null,
                p.Variants.Any(v => v.InventoryItems.Any(i => i.OnHandQty - i.ReservedQty > 0)),
                mergedSpecs
            );
        }).ToList();

        return new CompareResult(items, allSpecKeys);
    }

    public async Task<List<AvailabilityResult>> GetAvailabilityAsync(int productId, CancellationToken ct)
    {
        var variants = await _db.ProductVariants
            .Where(v => v.ProductId == productId && v.Product.IsActive)
            .Include(v => v.InventoryItems).ThenInclude(i => i.Warehouse)
            .ToListAsync(ct);

        if (variants.Count == 0)
            throw new NotFoundException("Product", productId);

        return variants.Select(v => new AvailabilityResult(
            v.Id, v.Sku,
            v.InventoryItems.Sum(i => Math.Max(0, i.OnHandQty - i.ReservedQty)),
            v.InventoryItems
                .Where(i => i.OnHandQty - i.ReservedQty > 0)
                .Select(i => new WarehouseStockDto(
                    i.WarehouseId, i.Warehouse.Name,
                    Math.Max(0, i.OnHandQty - i.ReservedQty)))
                .ToList()
        )).ToList();
    }

    public async Task<List<BrandDto>> GetBrandsAsync(CancellationToken ct)
    {
        return await _db.Brands
            .Where(b => b.IsActive)
            .OrderBy(b => b.Name)
            .Select(b => new BrandDto(b.Id, b.Name, b.Slug, b.LogoUrl))
            .ToListAsync(ct);
    }

    public async Task<AdminProductDto> CreateProductAsync(CreateProductRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
            throw new BadRequestException("Product name is required.");
        if (string.IsNullOrWhiteSpace(request.Slug))
            throw new BadRequestException("Product slug is required.");
        if (string.IsNullOrWhiteSpace(request.Sku))
            throw new BadRequestException("Product SKU is required.");
        if (request.PriceJod < 0)
            throw new BadRequestException("Price cannot be negative.");
        if (request.CompareAtPriceJod.HasValue && request.CompareAtPriceJod.Value < 0)
            throw new BadRequestException("Compare-at price cannot be negative.");
        if (request.StockQuantity < 0)
            throw new BadRequestException("Stock quantity cannot be negative.");

        var normalizedSlug = request.Slug.Trim().ToLowerInvariant();
        var normalizedSku = request.Sku.Trim();

        if (await _db.Products.AnyAsync(p => p.Slug == normalizedSlug, ct))
            throw new ConflictException($"A product with slug '{normalizedSlug}' already exists.");
        if (await _db.ProductVariants.AnyAsync(v => v.Sku == normalizedSku, ct))
            throw new ConflictException($"A product variant with SKU '{normalizedSku}' already exists.");

        var category = await _db.Categories.FindAsync([request.CategoryId], ct)
            ?? throw new NotFoundException("Category", request.CategoryId);
        var brand = await _db.Brands.FindAsync([request.BrandId], ct)
            ?? throw new NotFoundException("Brand", request.BrandId);

        var strategy = _db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await _db.Database.BeginTransactionAsync(ct);

            var product = new Domain.Entities.Product
            {
                Name = request.Name.Trim(),
                NameAr = request.NameAr?.Trim() ?? string.Empty,
                Slug = normalizedSlug,
                Description = request.Description,
                DescriptionAr = request.DescriptionAr,
                CategoryId = request.CategoryId,
                BrandId = request.BrandId,
                IsFeatured = request.IsFeatured,
                MainImageUrl = request.MainImageUrl,
                IsActive = true
            };

            _db.Products.Add(product);
            await _db.SaveChangesAsync(ct);

            var variant = new Domain.Entities.ProductVariant
            {
                ProductId = product.Id,
                Sku = normalizedSku,
                PriceJod = request.PriceJod,
                CompareAtPriceJod = request.CompareAtPriceJod,
                Condition = Domain.Enums.ProductCondition.New
            };

            _db.ProductVariants.Add(variant);
            await _db.SaveChangesAsync(ct);

            var initialStock = 0;
            if (request.StockQuantity > 0)
            {
                var warehouse = await _db.Warehouses.FirstOrDefaultAsync(ct)
                    ?? throw new ConflictException("No warehouse configured to hold initial stock.");
                _db.InventoryItems.Add(new Domain.Entities.InventoryItem
                {
                    VariantId = variant.Id,
                    WarehouseId = warehouse.Id,
                    OnHandQty = request.StockQuantity
                });
                await _db.SaveChangesAsync(ct);
                initialStock = request.StockQuantity;
            }

            await tx.CommitAsync(ct);

            return new AdminProductDto(
                product.Id, product.Name, product.NameAr, product.Slug,
                product.MainImageUrl, brand.Name, category.Name,
                variant.Sku, variant.PriceJod, variant.CompareAtPriceJod,
                initialStock, product.IsFeatured, product.IsActive,
                product.CreatedAt
            );
        });
    }

    public async Task<AdminProductDto> UpdateProductAsync(int id, UpdateProductRequest request, CancellationToken ct)
    {
        if (request.PriceJod.HasValue && request.PriceJod.Value < 0)
            throw new BadRequestException("Price cannot be negative.");
        if (request.CompareAtPriceJod.HasValue && request.CompareAtPriceJod.Value < 0)
            throw new BadRequestException("Compare-at price cannot be negative.");

        var product = await _db.Products
            .Include(p => p.Brand)
            .Include(p => p.Category)
            .Include(p => p.Variants).ThenInclude(v => v.InventoryItems)
            .FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new NotFoundException("Product", id);

        if (request.CategoryId.HasValue)
        {
            if (!await _db.Categories.AnyAsync(c => c.Id == request.CategoryId.Value, ct))
                throw new NotFoundException("Category", request.CategoryId.Value);
            product.CategoryId = request.CategoryId.Value;
        }
        if (request.BrandId.HasValue)
        {
            if (!await _db.Brands.AnyAsync(b => b.Id == request.BrandId.Value, ct))
                throw new NotFoundException("Brand", request.BrandId.Value);
            product.BrandId = request.BrandId.Value;
        }

        if (request.Name != null) product.Name = request.Name.Trim();
        if (request.NameAr != null) product.NameAr = request.NameAr.Trim();
        if (request.Description != null) product.Description = request.Description;
        if (request.DescriptionAr != null) product.DescriptionAr = request.DescriptionAr;
        if (request.IsFeatured.HasValue) product.IsFeatured = request.IsFeatured.Value;
        if (request.IsActive.HasValue) product.IsActive = request.IsActive.Value;
        if (request.MainImageUrl != null) product.MainImageUrl = request.MainImageUrl;

        var primaryVariant = product.Variants.OrderBy(v => v.PriceJod).FirstOrDefault();
        if (primaryVariant != null)
        {
            if (request.PriceJod.HasValue) primaryVariant.PriceJod = request.PriceJod.Value;
            if (request.CompareAtPriceJod.HasValue) primaryVariant.CompareAtPriceJod = request.CompareAtPriceJod.Value;
        }

        await _db.SaveChangesAsync(ct);

        await _db.Entry(product).Reference(p => p.Brand).LoadAsync(ct);
        await _db.Entry(product).Reference(p => p.Category).LoadAsync(ct);

        var variant = product.Variants.OrderBy(v => v.PriceJod).FirstOrDefault();
        var totalStock = product.Variants
            .SelectMany(v => v.InventoryItems)
            .Sum(i => Math.Max(0, i.OnHandQty - i.ReservedQty));

        return new AdminProductDto(
            product.Id, product.Name, product.NameAr, product.Slug,
            product.MainImageUrl, product.Brand.Name, product.Category.Name,
            variant?.Sku ?? "", variant?.PriceJod ?? 0, variant?.CompareAtPriceJod,
            totalStock, product.IsFeatured, product.IsActive,
            product.CreatedAt
        );
    }

    public async Task DeleteProductAsync(int id, CancellationToken ct)
    {
        var product = await _db.Products.FindAsync([id], ct)
            ?? throw new NotFoundException("Product", id);

        product.IsActive = false;
        await _db.SaveChangesAsync(ct);
    }

    private static string EscapeLikePattern(string input) =>
        input.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");

    private async Task<Dictionary<string, List<FacetBucket>>> BuildSpecFacetsAsync(
        IQueryable<Domain.Entities.Product> query, CancellationToken ct)
    {
        // Get all spec key-value pairs from variants of matching products
        var specData = await query
            .SelectMany(p => p.Variants)
            .Select(v => v.Specs)
            .ToListAsync(ct);

        var facets = new Dictionary<string, Dictionary<string, int>>();

        foreach (var specs in specData)
        {
            foreach (var (key, value) in specs)
            {
                var strVal = value.ValueKind == JsonValueKind.String
                    ? value.GetString() ?? ""
                    : value.ToString();

                if (string.IsNullOrEmpty(strVal)) continue;

                if (!facets.TryGetValue(key, out var bucket))
                {
                    bucket = new Dictionary<string, int>();
                    facets[key] = bucket;
                }

                bucket.TryGetValue(strVal, out var count);
                bucket[strVal] = count + 1;
            }
        }

        return facets.ToDictionary(
            kv => kv.Key,
            kv => kv.Value
                .OrderByDescending(b => b.Value)
                .Take(20)
                .Select(b => new FacetBucket(b.Key, b.Key, b.Value))
                .ToList()
        );
    }
}
