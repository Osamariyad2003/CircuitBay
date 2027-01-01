using System.Security.Cryptography;
using System.Text.Json;
using CircuitBay.Application.Common.Exceptions;
using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Application.DTOs.PcBuilder;
using CircuitBay.Domain.Entities;
using CircuitBay.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace CircuitBay.Infrastructure.Services;

public class PcBuilderService : IPcBuilderService
{
    private readonly AppDbContext _db;

    public PcBuilderService(AppDbContext db) => _db = db;

    // ════════════════════════════════════════════
    //  VALIDATE — deterministic compatibility rules
    // ════════════════════════════════════════════

    public async Task<ValidateBuildResponse> ValidateAsync(ValidateBuildRequest request, CancellationToken ct)
    {
        if (request.Components.Count > 30)
            throw new BadRequestException("Cannot validate more than 30 components.");
        foreach (var comp in request.Components)
        {
            if (comp.Quantity is <= 0 or > 16)
                throw new BadRequestException($"Invalid quantity {comp.Quantity} for slot '{comp.Slot}'. Must be between 1 and 16.");
        }

        var issues = new List<CompatibilityIssue>();
        var variantIds = request.Components.Select(c => c.VariantId).Distinct().ToList();

        var variants = await _db.ProductVariants
            .Include(v => v.Product).ThenInclude(p => p.Category)
            .Where(v => variantIds.Contains(v.Id))
            .ToListAsync(ct);

        var lookup = variants.ToDictionary(v => v.Id);

        ProductVariant? GetSlotVariant(string slot)
        {
            var comp = request.Components.FirstOrDefault(c => c.Slot == slot);
            return comp != null && lookup.TryGetValue(comp.VariantId, out var v) ? v : null;
        }

        string? Spec(ProductVariant? v, string key)
        {
            if (v == null) return null;
            return v.Specs.TryGetValue(key, out var el)
                ? el.ValueKind == JsonValueKind.String ? el.GetString() : el.ToString()
                : null;
        }

        int? SpecInt(ProductVariant? v, string key)
        {
            if (v == null) return null;
            if (!v.Specs.TryGetValue(key, out var el)) return null;
            if (el.ValueKind == JsonValueKind.Number)
            {
                if (el.TryGetInt32(out var n)) return n;
                if (el.TryGetDouble(out var d)) return (int)Math.Round(d);
                return null;
            }
            return int.TryParse(el.ToString(), out var parsed) ? parsed
                : double.TryParse(el.ToString(), out var dp) ? (int)Math.Round(dp) : null;
        }

        var cpu = GetSlotVariant(PcSlot.Cpu);
        var mobo = GetSlotVariant(PcSlot.Motherboard);
        var gpu = GetSlotVariant(PcSlot.Gpu);
        var psu = GetSlotVariant(PcSlot.Psu);
        var pcCase = GetSlotVariant(PcSlot.Case);

        var ramComps = request.Components.Where(c => c.Slot == PcSlot.Ram).ToList();
        var storageComps = request.Components.Where(c => c.Slot == PcSlot.Storage).ToList();

        // ── Rule 1: CPU socket must match Motherboard socket ──
        var cpuSocket = Spec(cpu, "socket");
        var moboSocket = Spec(mobo, "socket");
        if (cpuSocket != null && moboSocket != null && cpuSocket != moboSocket)
        {
            issues.Add(new CompatibilityIssue("error", PcSlot.Cpu,
                $"CPU socket {cpuSocket} is not compatible with motherboard socket {moboSocket}."));
        }

        // ── Rule 2: RAM generation must match Motherboard ──
        foreach (var rc in ramComps)
        {
            if (!lookup.TryGetValue(rc.VariantId, out var ramVariant)) continue;
            var ramGen = Spec(ramVariant, "generation");
            var moboRamGen = Spec(mobo, "ram_generation");
            if (ramGen != null && moboRamGen != null && ramGen != moboRamGen)
            {
                issues.Add(new CompatibilityIssue("error", PcSlot.Ram,
                    $"RAM is {ramGen} but motherboard supports {moboRamGen}."));
            }
        }

        // ── Rule 3: Total RAM modules must not exceed motherboard slots ──
        var moboRamSlots = SpecInt(mobo, "ram_slots");
        if (moboRamSlots.HasValue)
        {
            var totalModules = 0;
            foreach (var rc in ramComps)
            {
                if (!lookup.TryGetValue(rc.VariantId, out var rv)) continue;
                var mods = SpecInt(rv, "modules") ?? 1;
                totalModules += mods * rc.Quantity;
            }
            if (totalModules > moboRamSlots.Value)
            {
                issues.Add(new CompatibilityIssue("error", PcSlot.Ram,
                    $"Total RAM modules ({totalModules}) exceeds motherboard slots ({moboRamSlots.Value})."));
            }
        }

        // ── Rule 4: GPU length must fit case ──
        var gpuLength = SpecInt(gpu, "length_mm");
        var maxGpuLength = SpecInt(pcCase, "max_gpu_length_mm");
        if (gpuLength.HasValue && maxGpuLength.HasValue && gpuLength.Value > maxGpuLength.Value)
        {
            issues.Add(new CompatibilityIssue("error", PcSlot.Gpu,
                $"GPU length ({gpuLength.Value}mm) exceeds case maximum ({maxGpuLength.Value}mm)."));
        }

        // ── Rule 5: PSU wattage must be >= TDP × 1.25 ──
        var cpuTdp = SpecInt(cpu, "tdp_watts") ?? 0;
        var gpuTdp = SpecInt(gpu, "tdp_watts") ?? 0;
        var totalTdp = cpuTdp + gpuTdp;
        var recommendedPsu = (int)Math.Ceiling(totalTdp * 1.25);
        var psuWattage = SpecInt(psu, "wattage");

        if (psuWattage.HasValue && psuWattage.Value < recommendedPsu)
        {
            issues.Add(new CompatibilityIssue("error", PcSlot.Psu,
                $"PSU ({psuWattage.Value}W) is insufficient. Recommended minimum: {recommendedPsu}W (TDP {totalTdp}W × 1.25)."));
        }

        // ── Rule 6: M.2 storage count must not exceed motherboard M.2 slots ──
        var moboM2Slots = SpecInt(mobo, "m2_slots");
        if (moboM2Slots.HasValue)
        {
            var m2Count = 0;
            foreach (var sc in storageComps)
            {
                if (!lookup.TryGetValue(sc.VariantId, out var sv)) continue;
                var storageType = Spec(sv, "type");
                if (storageType != null && storageType.Contains("M.2", StringComparison.OrdinalIgnoreCase))
                    m2Count += sc.Quantity;
            }
            if (m2Count > moboM2Slots.Value)
            {
                issues.Add(new CompatibilityIssue("error", PcSlot.Storage,
                    $"M.2 drives ({m2Count}) exceed motherboard M.2 slots ({moboM2Slots.Value})."));
            }
        }

        // ── Warnings ──
        if (cpu != null && mobo == null)
            issues.Add(new CompatibilityIssue("warning", PcSlot.Motherboard, "No motherboard selected — cannot verify CPU compatibility."));
        if (gpu != null && pcCase == null)
            issues.Add(new CompatibilityIssue("warning", PcSlot.Case, "No case selected — cannot verify GPU clearance."));
        if (totalTdp > 0 && psu == null)
            issues.Add(new CompatibilityIssue("warning", PcSlot.Psu, $"No PSU selected — recommended minimum: {recommendedPsu}W."));

        // ── Summary ──
        var totalPrice = request.Components.Sum(c =>
            lookup.TryGetValue(c.VariantId, out var v) ? v.PriceJod * c.Quantity : 0);

        var summary = new BuildSummary(
            totalPrice, totalTdp, recommendedPsu,
            psuWattage, gpuLength, maxGpuLength);

        var isCompatible = !issues.Any(i => i.Severity == "error");

        return new ValidateBuildResponse(isCompatible, issues, summary);
    }

    // ════════════════════════════════════════════
    //  SAVE / LOAD builds
    // ════════════════════════════════════════════

    public async Task<PcBuildDto> SaveBuildAsync(string? userId, SaveBuildRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
            throw new BadRequestException("Build name is required.");
        if (request.Components.Count is 0 or > 30)
            throw new BadRequestException("Provide between 1 and 30 components.");

        foreach (var c in request.Components)
        {
            if (!PcSlot.All.Contains(c.Slot))
                throw new BadRequestException($"Invalid PC builder slot: '{c.Slot}'.");
            if (c.Quantity is <= 0 or > 16)
                throw new BadRequestException($"Invalid quantity {c.Quantity} for slot '{c.Slot}'.");
        }

        var variantIds = request.Components.Select(c => c.VariantId).Distinct().ToList();
        var existingIds = await _db.ProductVariants
            .Where(v => variantIds.Contains(v.Id))
            .Select(v => v.Id)
            .ToListAsync(ct);
        var missing = variantIds.Except(existingIds).ToList();
        if (missing.Count > 0)
            throw new NotFoundException("ProductVariant", missing[0]);

        string shareCode = string.Empty;
        for (var i = 0; i < 5; i++)
        {
            var candidate = Convert.ToHexString(RandomNumberGenerator.GetBytes(6)).ToLower();
            if (!await _db.Set<PcBuild>().AnyAsync(b => b.ShareCode == candidate, ct))
            {
                shareCode = candidate;
                break;
            }
        }
        if (string.IsNullOrEmpty(shareCode))
            throw new ConflictException("Unable to generate a unique share code. Please try again.");

        var build = new PcBuild
        {
            UserId = userId,
            Name = request.Name.Trim(),
            ShareCode = shareCode,
            IsPublic = request.IsPublic,
            Components = request.Components.Select(c => new PcBuildComponent
            {
                VariantId = c.VariantId,
                Slot = c.Slot,
                Quantity = c.Quantity
            }).ToList()
        };

        _db.Set<PcBuild>().Add(build);
        await _db.SaveChangesAsync(ct);

        return await LoadBuildDtoAsync(build.Id, ct)
            ?? throw new InvalidOperationException("Failed to load saved build.");
    }

    public async Task<PcBuildDto?> GetBuildByShareCodeAsync(string shareCode, string? requestingUserId = null, CancellationToken ct = default)
    {
        var build = await _db.Set<PcBuild>()
            .FirstOrDefaultAsync(b => b.ShareCode == shareCode, ct);
        if (build == null) return null;
        if (!build.IsPublic && (string.IsNullOrEmpty(requestingUserId) || build.UserId != requestingUserId))
            return null;
        return await LoadBuildDtoAsync(build.Id, ct);
    }

    public async Task<List<PcBuildDto>> GetUserBuildsAsync(string userId, CancellationToken ct)
    {
        var builds = await _db.Set<PcBuild>()
            .Where(b => b.UserId == userId)
            .Include(b => b.Components).ThenInclude(c => c.Variant).ThenInclude(v => v.Product)
            .OrderByDescending(b => b.CreatedAt)
            .ToListAsync(ct);

        return builds.Select(MapBuildDto).ToList();
    }

    private async Task<PcBuildDto?> LoadBuildDtoAsync(int buildId, CancellationToken ct)
    {
        var build = await _db.Set<PcBuild>()
            .Include(b => b.Components).ThenInclude(c => c.Variant).ThenInclude(v => v.Product)
            .FirstOrDefaultAsync(b => b.Id == buildId, ct);

        return build == null ? null : MapBuildDto(build);
    }

    private static PcBuildDto MapBuildDto(PcBuild build)
    {
        var components = build.Components
            .OrderBy(c => Array.IndexOf(PcSlot.All, c.Slot))
            .Select(c => new PcBuildComponentDto(
                c.Slot, c.VariantId, c.Variant.Sku,
                c.Variant.Product.Name, c.Variant.Product.Slug,
                c.Variant.ImageUrl ?? c.Variant.Product.MainImageUrl,
                c.Variant.PriceJod, c.Quantity))
            .ToList();

        var totalPrice = components.Sum(c => c.PriceJod * c.Quantity);

        return new PcBuildDto(build.Id, build.Name, build.ShareCode,
            build.IsPublic, build.CreatedAt, components, totalPrice);
    }

    // ════════════════════════════════════════════
    //  BUNDLES
    // ════════════════════════════════════════════

    public async Task<List<BundleDto>> GetBundlesAsync(CancellationToken ct)
    {
        var bundles = await _db.Set<Bundle>()
            .Where(b => b.IsActive)
            .Include(b => b.Items).ThenInclude(i => i.Product).ThenInclude(p => p.Variants)
            .OrderBy(b => b.Name)
            .ToListAsync(ct);

        return bundles.Select(b =>
        {
            var items = b.Items.OrderBy(i => i.SortOrder).Select(i =>
            {
                var minPrice = i.Product.Variants.Any()
                    ? i.Product.Variants.Min(v => v.PriceJod) : 0;
                return new BundleItemDto(
                    i.ProductId, i.Product.Name, i.Product.NameAr,
                    i.Product.Slug, i.Product.MainImageUrl,
                    i.SlotLabel, minPrice, i.SortOrder);
            }).ToList();

            var originalTotal = items.Sum(i => i.MinPriceJod);
            var discountedTotal = Math.Round(originalTotal * (1 - b.DiscountPercent / 100), 3);

            return new BundleDto(b.Id, b.Name, b.NameAr, b.Slug,
                b.Description, b.DescriptionAr, b.ImageUrl,
                b.DiscountPercent, items, originalTotal, discountedTotal);
        }).ToList();
    }
}
