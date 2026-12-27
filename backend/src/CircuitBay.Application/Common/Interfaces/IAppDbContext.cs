using CircuitBay.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace CircuitBay.Application.Common.Interfaces;

public interface IAppDbContext
{
    DbSet<Category> Categories { get; }
    DbSet<Brand> Brands { get; }
    DbSet<Product> Products { get; }
    DbSet<ProductVariant> ProductVariants { get; }
    DbSet<ProductOptionGroup> ProductOptionGroups { get; }
    DbSet<ProductOptionValue> ProductOptionValues { get; }
    DbSet<ProductImage> ProductImages { get; }
    DbSet<Warehouse> Warehouses { get; }
    DbSet<InventoryItem> InventoryItems { get; }
    DbSet<InventoryReservation> InventoryReservations { get; }
    DbSet<InventoryTransaction> InventoryTransactions { get; }
    DbSet<Order> Orders { get; }
    DbSet<OrderItem> OrderItems { get; }
    DbSet<Inquiry> Inquiries { get; }
    DbSet<WishlistItem> WishlistItems { get; }
    DbSet<RefreshToken> RefreshTokens { get; }
    DbSet<Bundle> Bundles { get; }
    DbSet<BundleItem> BundleItems { get; }
    DbSet<PcBuild> PcBuilds { get; }
    DbSet<PcBuildComponent> PcBuildComponents { get; }
    DbSet<Coupon> Coupons { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
