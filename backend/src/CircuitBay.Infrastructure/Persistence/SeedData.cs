using System.Text.Json;
using CircuitBay.Domain.Entities;
using CircuitBay.Domain.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace CircuitBay.Infrastructure.Persistence;

public static class SeedData
{
    public static async Task SeedAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<AppDbContext>>();

        if (await db.Products.AnyAsync())
        {
            logger.LogInformation("Database already seeded.");
            return;
        }

        logger.LogInformation("Seeding database...");

        // Roles
        foreach (var role in Enum.GetNames<UserRole>())
        {
            if (!await roleManager.RoleExistsAsync(role))
                await roleManager.CreateAsync(new IdentityRole(role));
        }

        // Admin user
        var admin = new ApplicationUser
        {
            UserName = "admin@circuitbay.jo",
            Email = "admin@circuitbay.jo",
            FullName = "CircuitBay Admin",
            EmailConfirmed = true
        };
        if (await userManager.FindByEmailAsync(admin.Email) == null)
        {
            await userManager.CreateAsync(admin, "Admin@2024!");
            await userManager.AddToRoleAsync(admin, UserRole.Admin.ToString());
        }

        // Warehouses
        var whAmman = new Warehouse { Name = "Amman Main", Location = "Amman, Jordan" };
        var whIrbid = new Warehouse { Name = "Irbid Branch", Location = "Irbid, Jordan" };
        db.Warehouses.AddRange(whAmman, whIrbid);
        await db.SaveChangesAsync();

        // Categories (hierarchical)
        var catComponents = new Category { Name = "Components", NameAr = "قطع الحاسوب", Slug = "components", Path = "components", SortOrder = 1 };
        var catLaptops = new Category { Name = "Laptops", NameAr = "أجهزة محمولة", Slug = "laptops", Path = "laptops", SortOrder = 2 };
        var catPeripherals = new Category { Name = "Peripherals", NameAr = "ملحقات", Slug = "peripherals", Path = "peripherals", SortOrder = 3 };
        var catNetworking = new Category { Name = "Networking", NameAr = "شبكات", Slug = "networking", Path = "networking", SortOrder = 4 };
        db.Categories.AddRange(catComponents, catLaptops, catPeripherals, catNetworking);
        await db.SaveChangesAsync();

        var catCpu = new Category { Name = "Processors", NameAr = "معالجات", Slug = "processors", Path = "components/processors", ParentId = catComponents.Id, SortOrder = 1 };
        var catGpu = new Category { Name = "Graphics Cards", NameAr = "كروت شاشة", Slug = "graphics-cards", Path = "components/graphics-cards", ParentId = catComponents.Id, SortOrder = 2 };
        var catMobo = new Category { Name = "Motherboards", NameAr = "لوحات أم", Slug = "motherboards", Path = "components/motherboards", ParentId = catComponents.Id, SortOrder = 3 };
        var catRam = new Category { Name = "Memory (RAM)", NameAr = "ذاكرة عشوائية", Slug = "ram", Path = "components/ram", ParentId = catComponents.Id, SortOrder = 4 };
        var catStorage = new Category { Name = "Storage", NameAr = "تخزين", Slug = "storage", Path = "components/storage", ParentId = catComponents.Id, SortOrder = 5 };
        var catPsu = new Category { Name = "Power Supplies", NameAr = "مزودات طاقة", Slug = "power-supplies", Path = "components/power-supplies", ParentId = catComponents.Id, SortOrder = 6 };
        var catCase = new Category { Name = "Cases", NameAr = "صناديق الحاسوب", Slug = "cases", Path = "components/cases", ParentId = catComponents.Id, SortOrder = 7 };
        var catCooling = new Category { Name = "Cooling", NameAr = "تبريد", Slug = "cooling", Path = "components/cooling", ParentId = catComponents.Id, SortOrder = 8 };
        db.Categories.AddRange(catCpu, catGpu, catMobo, catRam, catStorage, catPsu, catCase, catCooling);
        await db.SaveChangesAsync();

        // Brands
        var brands = new Dictionary<string, Brand>();
        foreach (var name in new[] { "Intel", "AMD", "NVIDIA", "ASUS", "MSI", "Gigabyte", "Corsair", "Kingston", "Samsung", "Western Digital", "EVGA", "Cooler Master", "NZXT", "Seasonic", "TP-Link", "Lenovo", "HP", "Dell", "Logitech", "Razer" })
        {
            var brand = new Brand { Name = name, Slug = name.ToLower().Replace(" ", "-") };
            brands[name] = brand;
        }
        db.Brands.AddRange(brands.Values);
        await db.SaveChangesAsync();

        // Helper to create specs as JsonElement dict
        static Dictionary<string, JsonElement> Specs(params (string key, object value)[] pairs)
        {
            var dict = new Dictionary<string, JsonElement>();
            foreach (var (key, value) in pairs)
                dict[key] = JsonSerializer.SerializeToElement(value);
            return dict;
        }

        // Products with variants and inventory
        // Using type alias for clarity
        var products = new List<(Product product, (string sku, decimal price, decimal? compare, Dictionary<string, JsonElement> specs, int stockAmman, int stockIrbid)[] variants)>();
        (string sku, decimal price, decimal? compare, Dictionary<string, JsonElement> specs, int stockAmman, int stockIrbid)[] V(params (string sku, decimal price, decimal? compare, Dictionary<string, JsonElement> specs, int stockAmman, int stockIrbid)[] items) => items;
        void Add(Product p, (string sku, decimal price, decimal? compare, Dictionary<string, JsonElement> specs, int stockAmman, int stockIrbid)[] v) => products.Add((p, v));

        Add(new Product { Name = "Intel Core i9-14900K", NameAr = "معالج إنتل كور i9-14900K", Slug = "intel-core-i9-14900k", CategoryId = catCpu.Id, BrandId = brands["Intel"].Id, IsFeatured = true, Description = "24-core (8P+16E) desktop processor, 36MB cache, up to 6.0 GHz" },
            V(("CB-CPU-14900K-NEW", 189.900m, 219.900m, Specs(("socket", "LGA1700"), ("cores", 24), ("threads", 32), ("tdp_watts", 125), ("boost_ghz", 6.0), ("generation", "14th Gen")), 15, 5)));

        Add(new Product { Name = "AMD Ryzen 9 7950X", NameAr = "معالج AMD رايزن 9 7950X", Slug = "amd-ryzen-9-7950x", CategoryId = catCpu.Id, BrandId = brands["AMD"].Id, IsFeatured = true, Description = "16-core Zen 4 processor, 80MB cache, up to 5.7 GHz" },
            V(("CB-CPU-7950X-NEW", 179.900m, 199.900m, Specs(("socket", "AM5"), ("cores", 16), ("threads", 32), ("tdp_watts", 170), ("boost_ghz", 5.7), ("generation", "Zen 4")), 10, 3)));

        Add(new Product { Name = "AMD Ryzen 5 7600X", NameAr = "معالج AMD رايزن 5 7600X", Slug = "amd-ryzen-5-7600x", CategoryId = catCpu.Id, BrandId = brands["AMD"].Id, IsFeatured = true, Description = "6-core Zen 4 processor, great for gaming" },
            V(("CB-CPU-7600X-NEW", 79.900m, 99.900m, Specs(("socket", "AM5"), ("cores", 6), ("threads", 12), ("tdp_watts", 105), ("boost_ghz", 5.3), ("generation", "Zen 4")), 25, 10)));

        Add(new Product { Name = "NVIDIA GeForce RTX 4090 Founders Edition", NameAr = "كرت شاشة RTX 4090", Slug = "nvidia-rtx-4090-fe", CategoryId = catGpu.Id, BrandId = brands["NVIDIA"].Id, IsFeatured = true, Description = "24GB GDDR6X, Ada Lovelace architecture" },
            V(("CB-GPU-4090-FE", 599.900m, null, Specs(("vram_gb", 24), ("tdp_watts", 450), ("length_mm", 336), ("interface", "PCIe 4.0 x16")), 5, 2)));

        Add(new Product { Name = "NVIDIA GeForce RTX 4070 Super", NameAr = "كرت شاشة RTX 4070 سوبر", Slug = "nvidia-rtx-4070-super", CategoryId = catGpu.Id, BrandId = brands["NVIDIA"].Id, IsFeatured = true, Description = "12GB GDDR6X, excellent 1440p gaming" },
            V(("CB-GPU-4070S-NEW", 229.900m, 259.900m, Specs(("vram_gb", 12), ("tdp_watts", 220), ("length_mm", 267), ("interface", "PCIe 4.0 x16")), 12, 4)));

        Add(new Product { Name = "AMD Radeon RX 7900 XTX", NameAr = "كرت شاشة RX 7900 XTX", Slug = "amd-rx-7900-xtx", CategoryId = catGpu.Id, BrandId = brands["AMD"].Id, Description = "24GB GDDR6, RDNA 3 architecture" },
            V(("CB-GPU-7900XTX-NEW", 349.900m, 399.900m, Specs(("vram_gb", 24), ("tdp_watts", 355), ("length_mm", 287), ("interface", "PCIe 4.0 x16")), 8, 3)));

        Add(new Product { Name = "ASUS ROG Strix Z790-E Gaming WiFi", NameAr = "لوحة أم ASUS ROG Z790-E", Slug = "asus-rog-z790-e", CategoryId = catMobo.Id, BrandId = brands["ASUS"].Id, Description = "LGA1700, DDR5, WiFi 6E, PCIe 5.0" },
            V(("CB-MB-Z790E-NEW", 149.900m, null, Specs(("socket", "LGA1700"), ("chipset", "Z790"), ("ram_generation", "DDR5"), ("ram_slots", 4), ("form_factor", "ATX"), ("m2_slots", 5)), 10, 5)));

        Add(new Product { Name = "MSI MAG B650 Tomahawk WiFi", NameAr = "لوحة أم MSI B650 توماهوك", Slug = "msi-b650-tomahawk", CategoryId = catMobo.Id, BrandId = brands["MSI"].Id, Description = "AM5, DDR5, WiFi 6E, great value" },
            V(("CB-MB-B650T-NEW", 79.900m, 89.900m, Specs(("socket", "AM5"), ("chipset", "B650"), ("ram_generation", "DDR5"), ("ram_slots", 4), ("form_factor", "ATX"), ("m2_slots", 2)), 15, 8)));

        Add(new Product { Name = "Corsair Vengeance DDR5-6000 32GB (2x16GB)", NameAr = "ذاكرة كورسير DDR5 32GB", Slug = "corsair-vengeance-ddr5-6000-32gb", CategoryId = catRam.Id, BrandId = brands["Corsair"].Id, IsFeatured = true, Description = "DDR5-6000, CL30, Intel XMP 3.0" },
            V(("CB-RAM-CV5-32G-NEW", 44.900m, 54.900m, Specs(("generation", "DDR5"), ("speed_mhz", 6000), ("capacity_gb", 32), ("modules", 2), ("cas_latency", 30)), 30, 15)));

        Add(new Product { Name = "Kingston Fury Beast DDR5-5600 16GB (2x8GB)", NameAr = "ذاكرة كينغستون DDR5 16GB", Slug = "kingston-fury-ddr5-5600-16gb", CategoryId = catRam.Id, BrandId = brands["Kingston"].Id, Description = "DDR5-5600, CL36" },
            V(("CB-RAM-KF5-16G-NEW", 24.900m, 29.900m, Specs(("generation", "DDR5"), ("speed_mhz", 5600), ("capacity_gb", 16), ("modules", 2), ("cas_latency", 36)), 40, 20)));

        Add(new Product { Name = "Samsung 990 Pro 2TB NVMe SSD", NameAr = "قرص سامسونج 990 Pro 2TB", Slug = "samsung-990-pro-2tb", CategoryId = catStorage.Id, BrandId = brands["Samsung"].Id, IsFeatured = true, Description = "PCIe 4.0 NVMe M.2, 7450/6900 MB/s read/write" },
            V(("CB-SSD-990P-2T-NEW", 69.900m, 79.900m, Specs(("type", "NVMe M.2"), ("capacity_gb", 2000), ("interface", "PCIe 4.0 x4"), ("read_mbps", 7450), ("write_mbps", 6900)), 20, 10)));

        Add(new Product { Name = "WD Black SN850X 1TB NVMe SSD", NameAr = "قرص WD Black 1TB", Slug = "wd-black-sn850x-1tb", CategoryId = catStorage.Id, BrandId = brands["Western Digital"].Id, Description = "PCIe 4.0 NVMe M.2, 7300 MB/s read" },
            V(("CB-SSD-SN850X-1T-NEW", 34.900m, 44.900m, Specs(("type", "NVMe M.2"), ("capacity_gb", 1000), ("interface", "PCIe 4.0 x4"), ("read_mbps", 7300), ("write_mbps", 6300)), 25, 12)));

        Add(new Product { Name = "Seasonic Focus GX-850 850W 80+ Gold", NameAr = "مزود طاقة Seasonic 850W", Slug = "seasonic-focus-gx-850", CategoryId = catPsu.Id, BrandId = brands["Seasonic"].Id, Description = "Fully modular, 80+ Gold, 10yr warranty" },
            V(("CB-PSU-SGX850-NEW", 49.900m, 59.900m, Specs(("wattage", 850), ("efficiency", "80+ Gold"), ("modular", "Full"), ("form_factor", "ATX")), 18, 8)));

        Add(new Product { Name = "Corsair RM1000x 1000W 80+ Gold", NameAr = "مزود طاقة كورسير 1000W", Slug = "corsair-rm1000x", CategoryId = catPsu.Id, BrandId = brands["Corsair"].Id, Description = "Fully modular, 80+ Gold, zero RPM mode" },
            V(("CB-PSU-CRM1000-NEW", 64.900m, null, Specs(("wattage", 1000), ("efficiency", "80+ Gold"), ("modular", "Full"), ("form_factor", "ATX")), 10, 5)));

        Add(new Product { Name = "NZXT H7 Flow Mid Tower", NameAr = "صندوق NZXT H7 فلو", Slug = "nzxt-h7-flow", CategoryId = catCase.Id, BrandId = brands["NZXT"].Id, Description = "Excellent airflow, tempered glass, up to 400mm GPU" },
            V(("CB-CASE-H7F-NEW", 44.900m, 49.900m, Specs(("max_gpu_length_mm", 400), ("form_factor", "Mid Tower"), ("max_cooler_height_mm", 185)), 15, 7)));

        Add(new Product { Name = "Cooler Master MasterBox TD500 Mesh", NameAr = "صندوق كولر ماستر TD500", Slug = "cooler-master-td500-mesh", CategoryId = catCase.Id, BrandId = brands["Cooler Master"].Id, Description = "Mesh front, 3x ARGB fans, great airflow" },
            V(("CB-CASE-TD500-NEW", 34.900m, 39.900m, Specs(("max_gpu_length_mm", 410), ("form_factor", "Mid Tower"), ("max_cooler_height_mm", 165)), 20, 10)));

        Add(new Product { Name = "Corsair iCUE H150i Elite Capellix XT", NameAr = "مبرد كورسير H150i", Slug = "corsair-h150i-elite", CategoryId = catCooling.Id, BrandId = brands["Corsair"].Id, Description = "360mm AIO liquid cooler, RGB" },
            V(("CB-COOL-H150I-NEW", 59.900m, 69.900m, Specs(("type", "AIO Liquid"), ("radiator_mm", 360), ("socket_support", "LGA1700,AM5")), 12, 6)));

        Add(new Product { Name = "Lenovo IdeaPad 3 15ITL6", NameAr = "لابتوب لينوفو IdeaPad 3", Slug = "lenovo-ideapad-3-15itl6", CategoryId = catLaptops.Id, BrandId = brands["Lenovo"].Id, Description = "15.6\" FHD, i5-1135G7, 8GB, 512GB SSD" },
            V(("CB-LAP-IP3-I5-NEW", 249.900m, 299.900m, Specs(("processor", "Intel i5-1135G7"), ("ram_gb", 8), ("storage_gb", 512), ("screen_size", "15.6\""), ("resolution", "1920x1080")), 10, 5)));

        Add(new Product { Name = "HP Pavilion Gaming 15", NameAr = "لابتوب HP بافيليون جيمنج", Slug = "hp-pavilion-gaming-15", CategoryId = catLaptops.Id, BrandId = brands["HP"].Id, IsFeatured = true, Description = "15.6\" FHD 144Hz, Ryzen 5 5600H, RTX 3050, 16GB" },
            V(("CB-LAP-HPG15-NEW", 349.900m, 399.900m, Specs(("processor", "AMD Ryzen 5 5600H"), ("gpu", "RTX 3050"), ("ram_gb", 16), ("storage_gb", 512), ("screen_size", "15.6\""), ("refresh_rate", "144Hz")), 8, 3)));

        Add(new Product { Name = "Dell XPS 15 9530", NameAr = "لابتوب ديل XPS 15", Slug = "dell-xps-15-9530", CategoryId = catLaptops.Id, BrandId = brands["Dell"].Id, Description = "15.6\" OLED 3.5K, i7-13700H, RTX 4060, 16GB" },
            V(("CB-LAP-XPS15-I7-NEW", 549.900m, null, Specs(("processor", "Intel i7-13700H"), ("gpu", "RTX 4060"), ("ram_gb", 16), ("storage_gb", 512), ("screen_size", "15.6\""), ("resolution", "3456x2160")), 5, 2),
              ("CB-LAP-XPS15-I7-REFURB", 449.900m, 549.900m, Specs(("processor", "Intel i7-13700H"), ("gpu", "RTX 4060"), ("ram_gb", 16), ("storage_gb", 512), ("screen_size", "15.6\""), ("resolution", "3456x2160")), 3, 1)));

        Add(new Product { Name = "Logitech G Pro X Superlight 2", NameAr = "ماوس لوجيتك G Pro X", Slug = "logitech-gpro-superlight-2", CategoryId = catPeripherals.Id, BrandId = brands["Logitech"].Id, Description = "Wireless gaming mouse, 63g, HERO 2 sensor" },
            V(("CB-PER-GPXS2-NEW", 49.900m, 59.900m, Specs(("type", "Wireless Mouse"), ("weight_g", 63), ("sensor", "HERO 2"), ("dpi", 32000)), 20, 10)));

        Add(new Product { Name = "Razer BlackWidow V4 Pro", NameAr = "كيبورد ريزر بلاك ويدو V4", Slug = "razer-blackwidow-v4-pro", CategoryId = catPeripherals.Id, BrandId = brands["Razer"].Id, Description = "Mechanical keyboard, Green switches, RGB" },
            V(("CB-PER-BWV4P-NEW", 69.900m, 79.900m, Specs(("type", "Mechanical Keyboard"), ("switches", "Razer Green"), ("layout", "Full-size"), ("backlight", "RGB")), 15, 8)));

        Add(new Product { Name = "TP-Link Archer AX73 WiFi 6 Router", NameAr = "راوتر TP-Link AX73", Slug = "tp-link-archer-ax73", CategoryId = catNetworking.Id, BrandId = brands["TP-Link"].Id, Description = "AX5400, WiFi 6, 6 antennas, 1.5 GHz tri-core" },
            V(("CB-NET-AX73-NEW", 39.900m, 49.900m, Specs(("type", "WiFi 6 Router"), ("speed", "AX5400"), ("bands", "Dual-band")), 12, 6)));

        Add(new Product { Name = "Gigabyte B550 AORUS Elite V2", NameAr = "لوحة أم جيجابايت B550", Slug = "gigabyte-b550-aorus-elite-v2", CategoryId = catMobo.Id, BrandId = brands["Gigabyte"].Id, Description = "AM4, DDR4, PCIe 4.0 — clearance" },
            V(("CB-MB-B550AE-CLR", 39.900m, 69.900m, Specs(("socket", "AM4"), ("chipset", "B550"), ("ram_generation", "DDR4"), ("ram_slots", 4), ("form_factor", "ATX"), ("m2_slots", 2)), 3, 0)));

        foreach (var (product, variants) in products)
        {
            db.Products.Add(product);
            await db.SaveChangesAsync();

            foreach (var (sku, price, compare, specs, stockAmman, stockIrbid) in variants)
            {
                var isRefurb = sku.Contains("REFURB");
                var variant = new ProductVariant
                {
                    ProductId = product.Id,
                    Sku = sku,
                    VariantLabel = isRefurb ? "Certified Refurbished" : "New",
                    Condition = isRefurb ? ProductCondition.CertifiedRefurb : ProductCondition.New,
                    PriceJod = price,
                    CompareAtPriceJod = compare,
                    WeightGrams = 500,
                    Specs = specs
                };
                db.ProductVariants.Add(variant);
                await db.SaveChangesAsync();

                db.InventoryItems.AddRange(
                    new InventoryItem { VariantId = variant.Id, WarehouseId = whAmman.Id, OnHandQty = stockAmman, ReorderThreshold = 5 },
                    new InventoryItem { VariantId = variant.Id, WarehouseId = whIrbid.Id, OnHandQty = stockIrbid, ReorderThreshold = 3 }
                );
            }
        }

        // Add option groups for some products (e.g., warranty extension on laptops)
        var dellXps = products.First(p => p.product.Slug == "dell-xps-15-9530").product;
        var optGroup = new ProductOptionGroup { ProductId = dellXps.Id, Name = "Extended Warranty", NameAr = "ضمان ممتد", SortOrder = 1 };
        db.ProductOptionGroups.Add(optGroup);
        await db.SaveChangesAsync();

        db.ProductOptionValues.AddRange(
            new ProductOptionValue { OptionGroupId = optGroup.Id, Label = "No Warranty Extension", LabelAr = "بدون ضمان إضافي", PriceAdjustmentJod = 0, SortOrder = 1 },
            new ProductOptionValue { OptionGroupId = optGroup.Id, Label = "+1 Year Warranty", LabelAr = "سنة إضافية", PriceAdjustmentJod = 29.900m, SortOrder = 2 },
            new ProductOptionValue { OptionGroupId = optGroup.Id, Label = "+2 Years Warranty", LabelAr = "سنتان إضافيتان", PriceAdjustmentJod = 49.900m, SortOrder = 3 }
        );

        await db.SaveChangesAsync();

        // Sample bundle
        var bundleCpu = products.First(p => p.product.Slug == "amd-ryzen-5-7600x").product;
        var bundleMobo = products.First(p => p.product.Slug == "msi-b650-tomahawk").product;
        var bundleRam = products.First(p => p.product.Slug == "corsair-vengeance-ddr5-6000-32gb").product;
        var bundleSsd = products.First(p => p.product.Slug == "samsung-990-pro-2tb").product;

        var bundle = new Bundle
        {
            Name = "AM5 Starter Kit",
            NameAr = "حزمة AM5 للمبتدئين",
            Slug = "am5-starter-kit",
            Description = "Everything you need to start an AM5 build — CPU, motherboard, RAM, and fast NVMe storage.",
            DescriptionAr = "كل ما تحتاجه لبدء تجميعة AM5 — معالج ولوحة أم وذاكرة وتخزين سريع.",
            DiscountPercent = 5m,
            IsActive = true
        };
        db.Set<Bundle>().Add(bundle);
        await db.SaveChangesAsync();

        db.Set<BundleItem>().AddRange(
            new BundleItem { BundleId = bundle.Id, ProductId = bundleCpu.Id, SlotLabel = "CPU", SortOrder = 1 },
            new BundleItem { BundleId = bundle.Id, ProductId = bundleMobo.Id, SlotLabel = "Motherboard", SortOrder = 2 },
            new BundleItem { BundleId = bundle.Id, ProductId = bundleRam.Id, SlotLabel = "RAM", SortOrder = 3 },
            new BundleItem { BundleId = bundle.Id, ProductId = bundleSsd.Id, SlotLabel = "Storage", SortOrder = 4 }
        );
        await db.SaveChangesAsync();

        // Coupons
        db.Set<Coupon>().AddRange(
            new Coupon
            {
                Code = "WELCOME10",
                IsPercentage = true,
                Value = 10m,
                MinOrderJod = 50m,
                MaxDiscountJod = 25m,
                IsActive = true,
                ExpiresAt = DateTime.UtcNow.AddMonths(6)
            },
            new Coupon
            {
                Code = "FLAT5",
                IsPercentage = false,
                Value = 5m,
                MinOrderJod = 30m,
                IsActive = true
            });
        await db.SaveChangesAsync();

        logger.LogInformation("Database seeded with {Count} products, 1 bundle, and 2 coupons.", products.Count);
    }
}
