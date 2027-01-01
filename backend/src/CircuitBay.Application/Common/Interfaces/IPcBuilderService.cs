using CircuitBay.Application.DTOs.PcBuilder;

namespace CircuitBay.Application.Common.Interfaces;

public interface IPcBuilderService
{
    Task<ValidateBuildResponse> ValidateAsync(ValidateBuildRequest request, CancellationToken ct = default);
    Task<PcBuildDto> SaveBuildAsync(string? userId, SaveBuildRequest request, CancellationToken ct = default);
    Task<PcBuildDto?> GetBuildByShareCodeAsync(string shareCode, string? requestingUserId = null, CancellationToken ct = default);
    Task<List<PcBuildDto>> GetUserBuildsAsync(string userId, CancellationToken ct = default);
    Task<List<BundleDto>> GetBundlesAsync(CancellationToken ct = default);
}
