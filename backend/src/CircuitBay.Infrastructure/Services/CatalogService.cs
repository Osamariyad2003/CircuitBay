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

        var trimmed = query.Trim();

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
                    .Min(v => (decimal?)v.PriceJod) ?? p.Variants.Min(v => v.PriceJod)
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
            if (cat != null)
            {
                query = query.Where(p =>
                    p.Category.Path.StartsWith(cat.Path));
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
            var term = request.Search.Trim();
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

        // ── Facets (computed on the filtered set before pagination) ──
        var facetQuery = query;

        var brandFacetsTask = facetQuery
            .GroupBy(p => new { p.Brand.Slug, p.Brand.Name })
            .Select(g => new FacetBucket(g.Key.Slug, g.Key.Name, g.Count()))
            .OrderByDescending(f => f.Count)
            .ToListAsync(ct);

        var categoryFacetsTask = facetQuery
            .GroupBy(p => new { p.Category.Slug, p.Category.Name })
            .Select(g => new FacetBucket(g.Key.Slug, g.Key.Name, g.Count()))
            .OrderByDescending(f => f.Count)
            .ToListAsync(ct);

        var conditionFacetsTask = facetQuery
            .SelectMany(p => p.Variants)
            .GroupBy(v => v.Condition)
            .Select(g => new FacetBucket(
                g.Key.ToString(), g.Key.ToString(), g.Count()))
            .ToListAsync(ct);

        var priceMinTask = facetQuery
            .SelectMany(p => p.Variants)
            .MinAsync(v => (decimal?)v.PriceJod, ct);

        var priceMaxTask = facetQuery
            .SelectMany(p => p.Variants)
            .MaxAsync(v => (decimal?)v.PriceJod, ct);

        var totalCountTask = query.CountAsync(ct);

        await Task.WhenAll(brandFacetsTask, categoryFacetsTask, conditionFacetsTask,
            priceMinTask, priceMaxTask, totalCountTask);

        var brandFacets = await brandFacetsTask;
        var categoryFacets = await categoryFacetsTask;
        var conditionFacets = await conditionFacetsTask;
        var priceMin = (await priceMinTask) ?? 0;
        var priceMax = (await priceMaxTask) ?? 0;
        var totalCount = await totalCountTask;

        // Dynamic jsonb spec facets — extracted via raw SQL for top spec keys
        var specFacets = await BuildSpecFacetsAsync(facetQuery, ct);

        var facets = new FacetResult(brandFacets, categoryFacets, conditionFacets,
            specFacets, priceMin, priceMax);

        // ── Sorting ──
        query = request.SortBy switch
        {
            "price_asc" => query.OrderBy(p => p.Variants.Min(v => v.PriceJod)),
            "price_desc" => query.OrderByDescending(p => p.Variants.Min(v => v.PriceJod)),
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
                p.Variants.Min(v => v.PriceJod),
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
            throw new ArgumentException("Compare 1–4 products.");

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
            var primaryVariant = p.Variants.OrderBy(v => v.PriceJod).First();
            var mergedSpecs = new Dictionary<string, JsonElement>();
            foreach (var key in allSpecKeys)
            {
                if (primaryVariant.Specs.TryGetValue(key, out var val))
                    mergedSpecs[key] = val;
            }

            return new CompareProductDto(
                p.Id, p.Name, p.NameAr, p.Slug, p.MainImageUrl, p.Brand.Name,
                p.Variants.Min(v => v.PriceJod),
                p.Variants.Min(v => v.CompareAtPriceJod),
                p.Variants.Any(v => v.InventoryItems.Any(i => i.OnHandQty - i.ReservedQty > 0)),
                mergedSpecs
            );
        }).ToList();

        return new CompareResult(items, allSpecKeys);
    }

    public async Task<List<AvailabilityResult>> GetAvailabilityAsync(int productId, CancellationToken ct)
    {
        var variants = await _db.ProductVariants
            .Where(v => v.ProductId == productId)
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
