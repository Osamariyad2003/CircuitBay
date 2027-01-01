using CircuitBay.Application.Common.Interfaces;
using CircuitBay.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace CircuitBay.Infrastructure.Persistence;

public class AppDbContext : IdentityDbContext<ApplicationUser>, IAppDbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Brand> Brands => Set<Brand>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductVariant> ProductVariants => Set<ProductVariant>();
    public DbSet<ProductOptionGroup> ProductOptionGroups => Set<ProductOptionGroup>();
    public DbSet<ProductOptionValue> ProductOptionValues => Set<ProductOptionValue>();
    public DbSet<ProductImage> ProductImages => Set<ProductImage>();
    public DbSet<Warehouse> Warehouses => Set<Warehouse>();
    public DbSet<InventoryItem> InventoryItems => Set<InventoryItem>();
    public DbSet<InventoryReservation> InventoryReservations => Set<InventoryReservation>();
    public DbSet<InventoryTransaction> InventoryTransactions => Set<InventoryTransaction>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<Inquiry> Inquiries => Set<Inquiry>();
    public DbSet<WishlistItem> WishlistItems => Set<WishlistItem>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Bundle> Bundles => Set<Bundle>();
    public DbSet<BundleItem> BundleItems => Set<BundleItem>();
    public DbSet<PcBuild> PcBuilds => Set<PcBuild>();
    public DbSet<PcBuildComponent> PcBuildComponents => Set<PcBuildComponent>();
    public DbSet<Coupon> Coupons => Set<Coupon>();
    public DbSet<StockAlert> StockAlerts => Set<StockAlert>();
    public DbSet<PriceAlert> PriceAlerts => Set<PriceAlert>();
    public DbSet<CustomerDevice> CustomerDevices => Set<CustomerDevice>();
    public DbSet<RmaRequest> RmaRequests => Set<RmaRequest>();
    public DbSet<B2BQuote> B2BQuotes => Set<B2BQuote>();
    public DbSet<B2BQuoteItem> B2BQuoteItems => Set<B2BQuoteItem>();
    public DbSet<FinancingApplication> FinancingApplications => Set<FinancingApplication>();
    public DbSet<Address> Addresses => Set<Address>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.HasPostgresExtension("pg_trgm");
        modelBuilder.HasPostgresExtension("uuid-ossp");

        // Category
        modelBuilder.Entity<Category>(e =>
        {
            e.HasIndex(x => x.Slug).IsUnique();
            e.HasIndex(x => x.Path);
            e.HasOne(x => x.Parent)
                .WithMany(x => x.Children)
                .HasForeignKey(x => x.ParentId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // Brand
        modelBuilder.Entity<Brand>(e =>
        {
            e.HasIndex(x => x.Slug).IsUnique();
        });

        // Product
        modelBuilder.Entity<Product>(e =>
        {
            e.HasIndex(x => x.Slug).IsUnique();
            e.HasOne(x => x.Category).WithMany(x => x.Products).HasForeignKey(x => x.CategoryId);
            e.HasOne(x => x.Brand).WithMany(x => x.Products).HasForeignKey(x => x.BrandId);
        });

        // ProductVariant
        modelBuilder.Entity<ProductVariant>(e =>
        {
            e.HasIndex(x => x.Sku).IsUnique();
            e.Property(x => x.PriceJod).HasPrecision(12, 3);
            e.Property(x => x.CompareAtPriceJod).HasPrecision(12, 3);
            e.Property(x => x.Specs).HasColumnType("jsonb");
            e.HasIndex(x => x.Specs).HasMethod("gin");
            e.Property(x => x.RowVersion).IsRowVersion();
            e.HasOne(x => x.Product).WithMany(x => x.Variants).HasForeignKey(x => x.ProductId);
        });

        // ProductOptionGroup
        modelBuilder.Entity<ProductOptionGroup>(e =>
        {
            e.HasOne(x => x.Product).WithMany(x => x.OptionGroups).HasForeignKey(x => x.ProductId);
        });

        // ProductOptionValue
        modelBuilder.Entity<ProductOptionValue>(e =>
        {
            e.Property(x => x.PriceAdjustmentJod).HasPrecision(12, 3);
            e.HasOne(x => x.OptionGroup).WithMany(x => x.Values).HasForeignKey(x => x.OptionGroupId);
        });

        // ProductImage
        modelBuilder.Entity<ProductImage>(e =>
        {
            e.HasOne(x => x.Product).WithMany(x => x.Images).HasForeignKey(x => x.ProductId);
        });

        // InventoryItem
        modelBuilder.Entity<InventoryItem>(e =>
        {
            e.HasIndex(x => new { x.VariantId, x.WarehouseId }).IsUnique();
            e.Property(x => x.RowVersion).IsRowVersion();
            e.HasOne(x => x.Variant).WithMany(x => x.InventoryItems).HasForeignKey(x => x.VariantId);
            e.HasOne(x => x.Warehouse).WithMany(x => x.InventoryItems).HasForeignKey(x => x.WarehouseId);
        });

        // InventoryReservation
        modelBuilder.Entity<InventoryReservation>(e =>
        {
            e.HasIndex(x => x.ExpiresAt);
            e.HasOne(x => x.Variant).WithMany().HasForeignKey(x => x.VariantId);
            e.HasOne(x => x.Warehouse).WithMany().HasForeignKey(x => x.WarehouseId);
            e.HasOne(x => x.Order).WithMany().HasForeignKey(x => x.OrderId);
        });

        // InventoryTransaction
        modelBuilder.Entity<InventoryTransaction>(e =>
        {
            e.HasOne(x => x.Variant).WithMany().HasForeignKey(x => x.VariantId);
            e.HasOne(x => x.Warehouse).WithMany().HasForeignKey(x => x.WarehouseId);
        });

        // Order
        modelBuilder.Entity<Order>(e =>
        {
            e.HasIndex(x => x.OrderNumber).IsUnique();
            e.HasIndex(x => x.IdempotencyKey).IsUnique();
            e.Property(x => x.SubtotalJod).HasPrecision(12, 3);
            e.Property(x => x.DiscountJod).HasPrecision(12, 3);
            e.Property(x => x.ShippingJod).HasPrecision(12, 3);
            e.Property(x => x.CodFeeJod).HasPrecision(12, 3);
            e.Property(x => x.TotalJod).HasPrecision(12, 3);
        });

        // OrderItem
        modelBuilder.Entity<OrderItem>(e =>
        {
            e.Property(x => x.UnitPriceJod).HasPrecision(12, 3);
            e.Property(x => x.LineTotalJod).HasPrecision(12, 3);
            e.HasOne(x => x.Order).WithMany(x => x.Items).HasForeignKey(x => x.OrderId);
            e.HasOne(x => x.Variant).WithMany().HasForeignKey(x => x.VariantId);
        });

        // Inquiry
        modelBuilder.Entity<Inquiry>(e =>
        {
            e.HasOne(x => x.Product).WithMany().HasForeignKey(x => x.ProductId);
        });

        // WishlistItem
        modelBuilder.Entity<WishlistItem>(e =>
        {
            e.HasIndex(x => new { x.UserId, x.ProductId }).IsUnique();
            e.HasOne(x => x.Product).WithMany().HasForeignKey(x => x.ProductId);
        });

        // RefreshToken
        modelBuilder.Entity<RefreshToken>(e =>
        {
            e.HasIndex(x => x.Token).IsUnique();
            e.HasIndex(x => x.UserId);
        });

        // Bundle
        modelBuilder.Entity<Bundle>(e =>
        {
            e.HasIndex(x => x.Slug).IsUnique();
            e.Property(x => x.DiscountPercent).HasPrecision(5, 2);
        });

        modelBuilder.Entity<BundleItem>(e =>
        {
            e.HasOne(x => x.Bundle).WithMany(x => x.Items).HasForeignKey(x => x.BundleId);
            e.HasOne(x => x.Product).WithMany().HasForeignKey(x => x.ProductId);
        });

        // PcBuild
        modelBuilder.Entity<PcBuild>(e =>
        {
            e.HasIndex(x => x.ShareCode).IsUnique();
            e.HasIndex(x => x.UserId);
        });

        modelBuilder.Entity<PcBuildComponent>(e =>
        {
            e.HasOne(x => x.Build).WithMany(x => x.Components).HasForeignKey(x => x.BuildId);
            e.HasOne(x => x.Variant).WithMany().HasForeignKey(x => x.VariantId);
        });

        // Coupon
        modelBuilder.Entity<Coupon>(e =>
        {
            e.HasIndex(x => x.Code).IsUnique();
            e.Property(x => x.Value).HasPrecision(12, 3);
            e.Property(x => x.MinOrderJod).HasPrecision(12, 3);
            e.Property(x => x.MaxDiscountJod).HasPrecision(12, 3);
            e.Property(x => x.UsedCount).IsConcurrencyToken();
        });

        // StockAlert
        modelBuilder.Entity<StockAlert>(e =>
        {
            e.HasIndex(x => new { x.VariantId, x.Email, x.IsTriggered });
            e.HasOne(x => x.Variant).WithMany().HasForeignKey(x => x.VariantId);
        });

        // PriceAlert
        modelBuilder.Entity<PriceAlert>(e =>
        {
            e.Property(x => x.TargetPriceJod).HasPrecision(12, 3);
            e.HasOne(x => x.Variant).WithMany().HasForeignKey(x => x.VariantId);
        });

        // CustomerDevice (Warranty Vault)
        modelBuilder.Entity<CustomerDevice>(e =>
        {
            e.HasIndex(x => x.UserId);
            e.HasOne(x => x.OrderItem).WithMany().HasForeignKey(x => x.OrderItemId);
            e.HasOne(x => x.Product).WithMany().HasForeignKey(x => x.ProductId);
        });

        // RmaRequest
        modelBuilder.Entity<RmaRequest>(e =>
        {
            e.HasIndex(x => x.RmaNumber).IsUnique();
            e.HasIndex(x => x.UserId);
            e.HasOne(x => x.Device).WithMany().HasForeignKey(x => x.DeviceId);
        });

        // B2BQuote
        modelBuilder.Entity<B2BQuote>(e =>
        {
            e.HasIndex(x => x.UserId);
            e.Property(x => x.QuotedTotalJod).HasPrecision(12, 3);
        });

        modelBuilder.Entity<B2BQuoteItem>(e =>
        {
            e.Property(x => x.UnitPriceJod).HasPrecision(12, 3);
            e.HasOne(x => x.Quote).WithMany(x => x.Items).HasForeignKey(x => x.QuoteId);
            e.HasOne(x => x.Product).WithMany().HasForeignKey(x => x.ProductId);
        });

        // Address
        modelBuilder.Entity<Address>(e =>
        {
            e.HasIndex(x => x.UserId);
        });

        // FinancingApplication
        modelBuilder.Entity<FinancingApplication>(e =>
        {
            e.Property(x => x.MonthlyIncomeJod).HasPrecision(12, 3);
            e.Property(x => x.RequestedAmountJod).HasPrecision(12, 3);
            e.HasOne(x => x.Product).WithMany().HasForeignKey(x => x.ProductId);
        });
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        foreach (var entry in ChangeTracker.Entries<Domain.Common.BaseEntity>())
        {
            if (entry.State == EntityState.Modified)
                entry.Entity.UpdatedAt = DateTime.UtcNow;
        }
        return base.SaveChangesAsync(cancellationToken);
    }
}

public class ApplicationUser : IdentityUser
{
    public string FullName { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string PreferredLocale { get; set; } = "en";
}
