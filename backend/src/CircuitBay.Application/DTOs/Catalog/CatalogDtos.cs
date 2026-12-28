using System.Text.Json;
using CircuitBay.Domain.Enums;

namespace CircuitBay.Application.DTOs.Catalog;

// ── Categories ──

public record CategoryDto(
    int Id,
    string Name,
    string NameAr,
    string Slug,
    string? Description,
    string? DescriptionAr,
    string? ImageUrl,
    string Path,
    int? ParentId,
    int SortOrder,
    int ProductCount,
    List<CategoryDto> Children
);

// ── Brands ──

public record BrandDto(int Id, string Name, string Slug, string? LogoUrl);

// ── Search Suggest ──

public record SearchSuggestResult(
    List<ProductSuggestDto> Products,
    List<CategorySuggestDto> Categories
);

public record ProductSuggestDto(int Id, string Name, string NameAr, string Slug, string? ImageUrl, decimal MinPrice);
public record CategorySuggestDto(int Id, string Name, string NameAr, string Slug);

// ── Product Listing ──

public record ProductListRequest
{
    public string? CategorySlug { get; init; }
    public string? BrandSlug { get; init; }
    public string? Search { get; init; }
    public decimal? MinPrice { get; init; }
    public decimal? MaxPrice { get; init; }
    public bool? InStock { get; init; }
    public ProductCondition? Condition { get; init; }
    public Dictionary<string, string>? Specs { get; init; }
    public string SortBy { get; init; } = "relevance";
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 24;
    public bool? IsFeatured { get; init; }
}

public record ProductListResponse(
    List<ProductCardDto> Items,
    int TotalCount,
    int Page,
    int PageSize,
    int TotalPages,
    FacetResult Facets
);

public record ProductCardDto(
    int Id,
    string Name,
    string NameAr,
    string Slug,
    string? MainImageUrl,
    string BrandName,
    string BrandSlug,
    string CategoryName,
    string CategorySlug,
    decimal MinPrice,
    decimal? CompareAtPrice,
    bool InStock,
    bool IsFeatured
);

public record FacetResult(
    List<FacetBucket> Brands,
    List<FacetBucket> Categories,
    List<FacetBucket> Conditions,
    Dictionary<string, List<FacetBucket>> Specs,
    decimal PriceMin,
    decimal PriceMax
);

public record FacetBucket(string Key, string Label, int Count);

// ── Product Detail ──

public record ProductDetailDto(
    int Id,
    string Name,
    string NameAr,
    string Slug,
    string? Description,
    string? DescriptionAr,
    string? MainImageUrl,
    BrandDto Brand,
    CategoryBreadcrumbDto Category,
    bool IsFeatured,
    List<VariantDto> Variants,
    List<OptionGroupDto> OptionGroups,
    List<ProductImageDto> Images
);

public record CategoryBreadcrumbDto(int Id, string Name, string NameAr, string Slug, string Path);

public record VariantDto(
    int Id,
    string Sku,
    string? VariantLabel,
    ProductCondition Condition,
    decimal PriceJod,
    decimal? CompareAtPriceJod,
    int WeightGrams,
    string? ImageUrl,
    Dictionary<string, JsonElement> Specs,
    int TotalStock
);

public record OptionGroupDto(
    int Id,
    string Name,
    string NameAr,
    int SortOrder,
    List<OptionValueDto> Values
);

public record OptionValueDto(
    int Id,
    string Label,
    string LabelAr,
    decimal PriceAdjustmentJod,
    int SortOrder
);

public record ProductImageDto(int Id, string Url, string? AltText, int SortOrder);

// ── Compare ──

public record CompareResult(
    List<CompareProductDto> Products,
    List<string> AllSpecKeys
);

public record CompareProductDto(
    int Id,
    string Name,
    string NameAr,
    string Slug,
    string? MainImageUrl,
    string BrandName,
    decimal MinPrice,
    decimal? CompareAtPrice,
    bool InStock,
    Dictionary<string, JsonElement> Specs
);

// ── Availability ──

public record AvailabilityResult(
    int VariantId,
    string Sku,
    int TotalAvailable,
    List<WarehouseStockDto> Warehouses
);

public record WarehouseStockDto(
    int WarehouseId,
    string WarehouseName,
    int Available
);

// ── Admin Product Management ──

public record CreateProductRequest
{
    public string Name { get; init; } = string.Empty;
    public string NameAr { get; init; } = string.Empty;
    public string Slug { get; init; } = string.Empty;
    public string? Description { get; init; }
    public string? DescriptionAr { get; init; }
    public int CategoryId { get; init; }
    public int BrandId { get; init; }
    public bool IsFeatured { get; init; }
    public string? MainImageUrl { get; init; }
    public string Sku { get; init; } = string.Empty;
    public decimal PriceJod { get; init; }
    public decimal? CompareAtPriceJod { get; init; }
    public int StockQuantity { get; init; }
}

public record UpdateProductRequest
{
    public string? Name { get; init; }
    public string? NameAr { get; init; }
    public string? Description { get; init; }
    public string? DescriptionAr { get; init; }
    public int? CategoryId { get; init; }
    public int? BrandId { get; init; }
    public bool? IsFeatured { get; init; }
    public bool? IsActive { get; init; }
    public string? MainImageUrl { get; init; }
    public decimal? PriceJod { get; init; }
    public decimal? CompareAtPriceJod { get; init; }
}

public record AdminProductDto(
    int Id,
    string Name,
    string NameAr,
    string Slug,
    string? MainImageUrl,
    string BrandName,
    string CategoryName,
    string Sku,
    decimal PriceJod,
    decimal? CompareAtPriceJod,
    int TotalStock,
    bool IsFeatured,
    bool IsActive,
    DateTime CreatedAt
);
