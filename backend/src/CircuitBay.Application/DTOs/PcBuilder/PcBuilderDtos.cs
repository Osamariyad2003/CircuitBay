namespace CircuitBay.Application.DTOs.PcBuilder;

// ── Slots ──

public static class PcSlot
{
    public const string Cpu = "cpu";
    public const string Motherboard = "motherboard";
    public const string Ram = "ram";
    public const string Gpu = "gpu";
    public const string Storage = "storage";
    public const string Psu = "psu";
    public const string Case = "case";
    public const string Cooling = "cooling";

    public static readonly string[] All = [Cpu, Motherboard, Ram, Gpu, Storage, Psu, Case, Cooling];
}

// ── Validation ──

public record ValidateBuildRequest(List<BuildComponentInput> Components);

public record BuildComponentInput(string Slot, int VariantId, int Quantity = 1);

public record ValidateBuildResponse(
    bool IsCompatible,
    List<CompatibilityIssue> Issues,
    BuildSummary Summary
);

public record CompatibilityIssue(
    string Severity,  // "error" | "warning"
    string Slot,
    string Message
);

public record BuildSummary(
    decimal TotalPriceJod,
    int TotalTdpWatts,
    int RecommendedPsuWatts,
    int? PsuWatts,
    int? GpuLengthMm,
    int? MaxGpuLengthMm
);

// ── Save / Load builds ──

public record SaveBuildRequest(
    string Name,
    bool IsPublic,
    List<BuildComponentInput> Components
);

public record PcBuildDto(
    int Id,
    string Name,
    string ShareCode,
    bool IsPublic,
    DateTime CreatedAt,
    List<PcBuildComponentDto> Components,
    decimal TotalPriceJod
);

public record PcBuildComponentDto(
    string Slot,
    int VariantId,
    string Sku,
    string ProductName,
    string? ProductSlug,
    string? ImageUrl,
    decimal PriceJod,
    int Quantity
);

// ── Bundles ──

public record BundleDto(
    int Id,
    string Name,
    string NameAr,
    string Slug,
    string? Description,
    string? DescriptionAr,
    string? ImageUrl,
    decimal DiscountPercent,
    List<BundleItemDto> Items,
    decimal OriginalTotalJod,
    decimal DiscountedTotalJod
);

public record BundleItemDto(
    int ProductId,
    string ProductName,
    string ProductNameAr,
    string ProductSlug,
    string? ImageUrl,
    string SlotLabel,
    decimal MinPriceJod,
    int SortOrder
);
