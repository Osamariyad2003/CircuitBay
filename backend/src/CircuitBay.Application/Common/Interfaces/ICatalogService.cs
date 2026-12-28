using CircuitBay.Application.DTOs.Catalog;

namespace CircuitBay.Application.Common.Interfaces;

public interface ICatalogService
{
    Task<List<CategoryDto>> GetCategoryTreeAsync(CancellationToken ct = default);
    Task<SearchSuggestResult> SearchSuggestAsync(string query, int max = 15, CancellationToken ct = default);
    Task<ProductListResponse> GetProductsAsync(ProductListRequest request, CancellationToken ct = default);
    Task<ProductDetailDto> GetProductBySlugAsync(string slug, CancellationToken ct = default);
    Task<CompareResult> CompareProductsAsync(List<int> ids, CancellationToken ct = default);
    Task<List<AvailabilityResult>> GetAvailabilityAsync(int productId, CancellationToken ct = default);
    Task<List<BrandDto>> GetBrandsAsync(CancellationToken ct = default);

    // Admin
    Task<AdminProductDto> CreateProductAsync(CreateProductRequest request, CancellationToken ct = default);
    Task<AdminProductDto> UpdateProductAsync(int id, UpdateProductRequest request, CancellationToken ct = default);
    Task DeleteProductAsync(int id, CancellationToken ct = default);
}
