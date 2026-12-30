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

        // Always seed roles and users (idempotent)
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

        // Test Customer
        var customer = new ApplicationUser
        {
            UserName = "customer@test.jo",
            Email = "customer@test.jo",
            FullName = "Ahmad Test",
            Phone = "+962791234567",
            PreferredLocale = "ar",
            EmailConfirmed = true
        };
        if (await userManager.FindByEmailAsync(customer.Email) == null)
        {
            await userManager.CreateAsync(customer, "Customer@2024!");
            await userManager.AddToRoleAsync(customer, UserRole.Customer.ToString());
        }
        else
        {
            customer = await userManager.FindByEmailAsync(customer.Email);
        }

        // B2B Buyer
        var b2bBuyer = new ApplicationUser
        {
            UserName = "b2b@acme.jo",
            Email = "b2b@acme.jo",
            FullName = "Acme IT Procurement",
            Phone = "+962796000000",
            PreferredLocale = "en",
            EmailConfirmed = true
        };
        if (await userManager.FindByEmailAsync(b2bBuyer.Email) == null)
        {
            await userManager.CreateAsync(b2bBuyer, "B2bBuyer@2024!");
            await userManager.AddToRoleAsync(b2bBuyer, UserRole.B2BBuyer.ToString());
        }
        else
        {
            b2bBuyer = await userManager.FindByEmailAsync(b2bBuyer.Email);
        }

        if (await db.Products.AnyAsync())
        {
            logger.LogInformation("Database already seeded (users ensured).");
            return;
        }

        logger.LogInformation("Seeding database...");

        // Warehouses
        var whAmman = new Warehouse { Name = "Amman Main", Location = "Amman, Jordan" };
        var whIrbid = new Warehouse { Name = "Irbid Branch", Location = "Irbid, Jordan" };
        db.Warehouses.AddRange(whAmman, whIrbid);
        await db.SaveChangesAsync();

        // ── Categories (matching citycenter catalog) ─────────────────────
        var catLaptops = new Category { Name = "Laptops", NameAr = "لابتوبات", Slug = "laptops", Path = "laptops", SortOrder = 1 };
        var catDesktops = new Category { Name = "Desktops & PCs", NameAr = "أجهزة مكتبية", Slug = "desktops", Path = "desktops", SortOrder = 2 };
        var catComponents = new Category { Name = "Components", NameAr = "قطع كمبيوتر", Slug = "components", Path = "components", SortOrder = 3 };
        var catStorage = new Category { Name = "Storage", NameAr = "تخزين", Slug = "storage", Path = "storage", SortOrder = 4 };
        var catMonitors = new Category { Name = "Monitors", NameAr = "شاشات", Slug = "monitors", Path = "monitors", SortOrder = 5 };
        var catPeripherals = new Category { Name = "Peripherals", NameAr = "ملحقات", Slug = "peripherals", Path = "peripherals", SortOrder = 6 };
        var catNetworking = new Category { Name = "Networking", NameAr = "شبكات", Slug = "networking", Path = "networking", SortOrder = 7 };
        db.Categories.AddRange(catLaptops, catDesktops, catComponents, catStorage, catMonitors, catPeripherals, catNetworking);
        await db.SaveChangesAsync();

        // ── Brands ───────────────────────────────────────────────────────
        var brands = new Dictionary<string, Brand>();
        foreach (var name in new[]
        {
            "Lenovo", "HP", "CC POWER", "ASUS", "GIGABYTE", "Kingston",
            "Thermalright", "Lian Li", "ADATA", "WD", "Samsung", "LG",
            "Dahua", "Logitech", "MERCUSYS", "TP-Link"
        })
        {
            var brand = new Brand { Name = name, Slug = name.ToLower().Replace(" ", "-") };
            brands[name] = brand;
        }
        db.Brands.AddRange(brands.Values);
        await db.SaveChangesAsync();

        // Helper to create specs as JsonElement dict
        static Dictionary<string, JsonElement> Specs(params (string key, string value)[] pairs)
        {
            var dict = new Dictionary<string, JsonElement>();
            foreach (var (key, value) in pairs)
                dict[key] = JsonSerializer.SerializeToElement(value);
            return dict;
        }

        // ── Products ─────────────────────────────────────────────────────
        var products = new List<(Product product, string sku, decimal price, decimal? compare, string image, Dictionary<string, JsonElement> specs, int stockAmman, int stockIrbid)>();

        void Add(Product p, string sku, decimal price, decimal? compare, string image, Dictionary<string, JsonElement> specs, int stockAmman, int stockIrbid)
            => products.Add((p, sku, price, compare, image, specs, stockAmman, stockIrbid));

        // ═══ LAPTOPS (3) ═══
        Add(new Product { Name = "Lenovo ThinkPad E16 Gen 4 Intel Ultra 5 Business Laptop", NameAr = "لينوفو ثينك باد E16 الجيل الرابع لابتوب أعمال", Slug = "lenovo-thinkpad-e16-gen4", CategoryId = catLaptops.Id, BrandId = brands["Lenovo"].Id, IsFeatured = true, Description = "Business-class laptop with Intel Core Ultra 5 325, 16GB DDR5, IPS 400nit display, WiFi 7.", DescriptionAr = "لابتوب أعمال بمعالج إنتل كور ألترا 5، رام 16 جيجا DDR5، شاشة IPS بسطوع 400 نت." },
            "LNV-E16G4-U5", 899m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/e251220262-550x400.png",
            Specs(("Processor", "Intel Core Ultra 5 325 (8 cores)"), ("Memory", "16GB DDR5"), ("Display", "16\" IPS 400nits"), ("Wireless", "WiFi 7")), 12, 4);

        Add(new Product { Name = "Lenovo ThinkBook 14 Gen 8 Intel Ultra 9 185H Laptop", NameAr = "لينوفو ثينك بوك 14 الجيل الثامن لابتوب عالي الأداء", Slug = "lenovo-thinkbook-14-gen8", CategoryId = catLaptops.Id, BrandId = brands["Lenovo"].Id, IsFeatured = true, Description = "High-performance laptop with Intel Core Ultra 9 185H 16-core processor, DDR5 memory, AI Boost.", DescriptionAr = "لابتوب عالي الأداء بمعالج إنتل كور ألترا 9 بـ16 نواة، ذاكرة DDR5، تعزيز ذكاء اصطناعي." },
            "LNV-TB14G8-U9", 949m, 999m, "https://image.citycenter.jo/cache/catalog/002026/122026/L211220261-550x400.png",
            Specs(("Processor", "Intel Core Ultra 9 185H (16 cores, 5.1GHz)"), ("Memory", "16GB DDR5 5600MT/s"), ("Cache", "24MB"), ("Color", "Arctic Grey")), 8, 3);

        Add(new Product { Name = "HP 200 G2i 16\" Core 3 100U Business Notebook", NameAr = "اتش بي 200 G2i نوت بوك أعمال 16 بوصة", Slug = "hp-200-g2i-16", CategoryId = catLaptops.Id, BrandId = brands["HP"].Id, Description = "Budget-friendly business notebook with Intel Core 3 100U, 8GB DDR5, 512GB SSD, WUXGA display.", DescriptionAr = "نوت بوك أعمال اقتصادي بمعالج إنتل كور 3، رام 8 جيجا، تخزين 512 جيجا SSD." },
            "HP-200G2I-C3", 419m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/H211220261-550x400.png",
            Specs(("Processor", "Intel Core 3 100U (6 cores, 4.7GHz)"), ("Memory", "8GB DDR5 5200MT/s"), ("Storage", "512GB SSD"), ("Display", "16\" WUXGA")), 20, 8);

        // ═══ DESKTOPS & GAMING PCs (8) ═══
        Add(new Product { Name = "Lenovo ThinkCentre NEO 50t Gen 5 Tower Desktop i3", NameAr = "لينوفو ثينك سنتر نيو 50t الجيل الخامس كمبيوتر مكتبي", Slug = "lenovo-thinkcentre-neo50t-gen5", CategoryId = catDesktops.Id, BrandId = brands["Lenovo"].Id, Description = "Office tower desktop with Intel Core i3-14100, 8GB RAM, expandable for business workloads.", DescriptionAr = "كمبيوتر مكتبي للمكاتب بمعالج إنتل كور i3-14100، رام 8 جيجا، قابل للتوسيع." },
            "LNV-NEO50T-I3", 479m, null, "https://image.citycenter.jo/cache/catalog/002024/102024/i3neo1411-550x400.jpg",
            Specs(("Processor", "Intel Core i3-14100 (4 cores, 4.7GHz, 12MB)"), ("Memory", "8GB UDIMM"), ("Form Factor", "Tower"), ("Year", "2024")), 15, 5);

        Add(new Product { Name = "CC POWER Gaming PC i9-14900KF RTX 5060 Ti 32GB DDR5", NameAr = "سي سي باور كمبيوتر قيمنق i9 مع RTX 5060 Ti", Slug = "cc-power-5060ti-127", CategoryId = catDesktops.Id, BrandId = brands["CC POWER"].Id, IsFeatured = true, Description = "High-end gaming PC with Intel Core i9-14900KF, liquid cooling, RTX 5060 Ti 8GB, 32GB DDR5, 1TB NVMe.", DescriptionAr = "كمبيوتر قيمنق عالي الأداء بمعالج i9-14900KF، تبريد مائي، كرت شاشة RTX 5060 Ti." },
            "CCP-5060TI-127", 1969m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/CC_POWER_5060TI-127-550x400.png",
            Specs(("Processor", "Intel Core i9-14900KF"), ("GPU", "NVIDIA RTX 5060 Ti 8GB OC"), ("Memory", "32GB DDR5"), ("Storage", "1TB NVMe"), ("Cooling", "Liquid Cooling"), ("Chipset", "Intel Z790")), 5, 2);

        Add(new Product { Name = "CC POWER Gaming PC i7-14700F RX 9070 32GB DDR5", NameAr = "سي سي باور كمبيوتر قيمنق i7 مع RX 9070", Slug = "cc-power-9070-102", CategoryId = catDesktops.Id, BrandId = brands["CC POWER"].Id, IsFeatured = true, Description = "Gaming PC with Intel Core i7-14700F, liquid cooling, Radeon RX 9070 16GB, 32GB DDR5, 1TB NVMe.", DescriptionAr = "كمبيوتر قيمنق بمعالج i7-14700F، تبريد مائي، كرت شاشة RX 9070 بـ16 جيجا." },
            "CCP-9070-102", 1999m, 2299m, "https://image.citycenter.jo/cache/catalog/002026/122026/CC_POWER_9070-102-550x400.png",
            Specs(("Processor", "Intel Core i7-14700F"), ("GPU", "AMD Radeon RX 9070 16GB"), ("Memory", "32GB DDR5"), ("Storage", "1TB NVMe"), ("Cooling", "Liquid Cooling"), ("Chipset", "Intel B760")), 4, 2);

        Add(new Product { Name = "CC POWER Gaming PC i7-13700F RTX 5070 16GB DDR4", NameAr = "سي سي باور كمبيوتر قيمنق i7 مع RTX 5070", Slug = "cc-power-5070-108", CategoryId = catDesktops.Id, BrandId = brands["CC POWER"].Id, Description = "Mid-high gaming PC with Intel Core i7-13700F, RTX 5070 12GB, 16GB DDR4, 1TB NVMe SSD.", DescriptionAr = "كمبيوتر قيمنق متوسط-عالي بمعالج i7-13700F وكرت شاشة RTX 5070." },
            "CCP-5070-108", 1629m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/CC_POWER_5070-108-550x400.png",
            Specs(("Processor", "Intel Core i7-13700F"), ("GPU", "NVIDIA RTX 5070 12GB"), ("Memory", "16GB DDR4"), ("Storage", "1TB NVMe"), ("Chipset", "Intel B760")), 7, 3);

        Add(new Product { Name = "CC POWER Gaming PC Ryzen 9 9900X3D RX 9070 32GB DDR5", NameAr = "سي سي باور كمبيوتر قيمنق رايزن 9 مع RX 9070", Slug = "cc-power-9070-108", CategoryId = catDesktops.Id, BrandId = brands["CC POWER"].Id, IsFeatured = true, Description = "Ultimate gaming PC with AMD Ryzen 9 9900X3D, liquid cooling, Radeon RX 9070, 32GB DDR5.", DescriptionAr = "أقوى كمبيوتر قيمنق بمعالج رايزن 9 9900X3D، تبريد مائي، كرت RX 9070." },
            "CCP-9070-108", 2399m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/CC_POWER_9070-108-550x400.png",
            Specs(("Processor", "AMD Ryzen 9 9900X3D"), ("GPU", "AMD Radeon RX 9070 16GB"), ("Memory", "32GB DDR5"), ("Storage", "1TB NVMe"), ("Cooling", "Liquid Cooling"), ("Chipset", "AMD X870")), 3, 1);

        Add(new Product { Name = "CC POWER Gaming PC Ryzen 7 7800X3D RTX 5060 Ti DDR5", NameAr = "سي سي باور كمبيوتر قيمنق رايزن 7 مع RTX 5060 Ti", Slug = "cc-power-5060ti-125", CategoryId = catDesktops.Id, BrandId = brands["CC POWER"].Id, Description = "Gaming PC with AMD Ryzen 7 7800X3D, RTX 5060 Ti 8GB OC, 16GB DDR5, 1TB NVMe.", DescriptionAr = "كمبيوتر قيمنق بمعالج رايزن 7 7800X3D وكرت RTX 5060 Ti." },
            "CCP-5060TI-125", 1479m, 1699m, "https://image.citycenter.jo/cache/catalog/002026/122026/CC_POWER_5060TI-125-550x400.png",
            Specs(("Processor", "AMD Ryzen 7 7800X3D"), ("GPU", "NVIDIA RTX 5060 Ti 8GB OC"), ("Memory", "16GB DDR5"), ("Storage", "1TB NVMe"), ("Chipset", "AMD B650")), 6, 2);

        Add(new Product { Name = "CC POWER Gaming PC Ryzen 5 5600X RTX 5060 16GB DDR4", NameAr = "سي سي باور كمبيوتر قيمنق رايزن 5 مع RTX 5060", Slug = "cc-power-5060-105", CategoryId = catDesktops.Id, BrandId = brands["CC POWER"].Id, Description = "Budget gaming PC with AMD Ryzen 5 5600X, RTX 5060 8GB, 16GB DDR4, 500GB NVMe.", DescriptionAr = "كمبيوتر قيمنق اقتصادي بمعالج رايزن 5 5600X وكرت RTX 5060." },
            "CCP-5060-105", 929m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/CC_POWER_5060-105-550x400.png",
            Specs(("Processor", "AMD Ryzen 5 5600X"), ("GPU", "NVIDIA RTX 5060 8GB"), ("Memory", "16GB DDR4"), ("Storage", "500GB NVMe"), ("Chipset", "AMD B550")), 10, 4);

        Add(new Product { Name = "CC POWER Gaming PC Ryzen 5 5600X RTX 5050 16GB DDR4", NameAr = "سي سي باور كمبيوتر قيمنق رايزن 5 مع RTX 5050", Slug = "cc-power-5050-103", CategoryId = catDesktops.Id, BrandId = brands["CC POWER"].Id, Description = "Entry-level gaming PC with AMD Ryzen 5 5600X, RTX 5050 8GB, 16GB DDR4, 500GB NVMe.", DescriptionAr = "كمبيوتر قيمنق للمبتدئين بمعالج رايزن 5 وكرت RTX 5050." },
            "CCP-5050-103", 849m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/CC_POWER_5050-103-550x400.png",
            Specs(("Processor", "AMD Ryzen 5 5600X"), ("GPU", "NVIDIA RTX 5050 8GB"), ("Memory", "16GB DDR4"), ("Storage", "500GB NVMe"), ("Chipset", "AMD B550")), 14, 5);

        // ═══ COMPONENTS (8) ═══
        Add(new Product { Name = "ASUS Dual GeForce RTX 5060 OC 8GB GDDR7", NameAr = "أسوس كرت شاشة RTX 5060 OC 8 جيجا", Slug = "asus-rtx5060-oc-8gb", CategoryId = catComponents.Id, BrandId = brands["ASUS"].Id, IsFeatured = true, Description = "ASUS Dual RTX 5060 OC with 8GB GDDR7, Axial-tech fans, 0dB technology.", DescriptionAr = "كرت شاشة أسوس RTX 5060 بذاكرة 8 جيجا GDDR7 مع مراوح Axial-tech." },
            "ASUS-RTX5060-OC", 449m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/A1122026-550x400.JPG",
            Specs(("GPU", "NVIDIA RTX 5060"), ("VRAM", "8GB GDDR7"), ("Interface", "PCIe 5.0 x8"), ("Cooling", "Dual Axial-tech Fans")), 8, 3);

        Add(new Product { Name = "GIGABYTE B760M K V2 DDR4 Intel LGA1700 Micro ATX", NameAr = "جيجابايت لوحة أم B760M K V2 DDR4", Slug = "gigabyte-b760m-k-v2", CategoryId = catComponents.Id, BrandId = brands["GIGABYTE"].Id, Description = "Budget Intel B760 Micro ATX motherboard with DDR4 support, LGA 1700 socket.", DescriptionAr = "لوحة أم جيجابايت اقتصادية بشريحة B760، تدعم DDR4 ومعالجات الجيل 12-14." },
            "GB-B760M-K-V2", 95m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/G26122026-550x400.JPG",
            Specs(("Chipset", "Intel B760"), ("Socket", "LGA 1700"), ("Memory", "DDR4"), ("Form Factor", "Micro ATX")), 18, 7);

        Add(new Product { Name = "GIGABYTE B760M GAMING X WiFi6E DDR5 Micro-ATX", NameAr = "جيجابايت لوحة أم B760M GAMING X واي فاي DDR5", Slug = "gigabyte-b760m-gaming-x-wifi", CategoryId = catComponents.Id, BrandId = brands["GIGABYTE"].Id, IsFeatured = true, Description = "Gaming motherboard with Intel B760, DDR5, WiFi 6E, PCIe Gen5, Micro ATX form factor.", DescriptionAr = "لوحة أم قيمنق بشريحة B760 مع واي فاي 6E وذاكرة DDR5." },
            "GB-B760M-GMX-WIFI", 149m, null, "https://image.citycenter.jo/cache/catalog/002026/112026/1g11112026-550x400.jpg",
            Specs(("Chipset", "Intel B760"), ("Socket", "LGA 1700"), ("Memory", "DDR5"), ("WiFi", "WiFi 6E"), ("PCIe", "Gen 5")), 11, 4);

        Add(new Product { Name = "Kingston FURY Beast RGB 32GB DDR5-5600 CL36", NameAr = "كينجستون فيوري بيست رام 32 جيجا DDR5", Slug = "kingston-fury-beast-32gb-ddr5", CategoryId = catComponents.Id, BrandId = brands["Kingston"].Id, Description = "Kingston FURY Beast RGB 32GB (1x32GB) DDR5-5600 CL36 desktop memory with RGB lighting.", DescriptionAr = "رام كينجستون فيوري بيست 32 جيجا DDR5-5600 مع إضاءة RGB." },
            "KF556C36-32", 479m, null, "https://image.citycenter.jo/cache/catalog/0112022/ddr5r7-550x400.jpg",
            Specs(("Capacity", "32GB (1x32GB)"), ("Speed", "DDR5-5600 MT/s"), ("Latency", "CL36"), ("RGB", "Yes")), 15, 6);

        Add(new Product { Name = "Kingston FURY Beast RGB 32GB (2x16GB) DDR5-6000 Kit", NameAr = "كينجستون فيوري بيست رام 32 جيجا كيت DDR5-6000", Slug = "kingston-fury-beast-2x16gb-ddr5-6000", CategoryId = catComponents.Id, BrandId = brands["Kingston"].Id, IsFeatured = true, Description = "Kingston FURY Beast RGB 32GB (2x16GB) DDR5-6000 CL36 dual-channel kit with RGB.", DescriptionAr = "كيت رام كينجستون 32 جيجا (2×16) DDR5-6000 مزدوج القناة." },
            "KF560C36-2x16", 529m, null, "https://image.citycenter.jo/cache/catalog/002026/112026/k11112026-550x400.jpg",
            Specs(("Capacity", "32GB (2x16GB)"), ("Speed", "DDR5-6000 MT/s"), ("Latency", "CL36"), ("Channel", "Dual Channel")), 9, 3);

        Add(new Product { Name = "Thermalright Peerless Assassin 120 SE ARGB CPU Cooler", NameAr = "ثيرمال رايت مبرد معالج بيرلس أساسن ARGB", Slug = "thermalright-pa120-se-argb", CategoryId = catComponents.Id, BrandId = brands["Thermalright"].Id, Description = "Dual-tower CPU air cooler with ARGB fan, 6 heatpipes, TDP 260W support.", DescriptionAr = "مبرد معالج هوائي بمروحة ARGB، 6 أنابيب حرارية، يدعم حتى 260 واط." },
            "TR-PA120SE-ARGB", 50m, null, "https://image.citycenter.jo/cache/catalog/002026/112026/9l21112026-550x400.jpg",
            Specs(("Type", "Dual Tower Air Cooler"), ("Fans", "2x 120mm ARGB"), ("Heatpipes", "6"), ("TDP", "260W")), 22, 8);

        Add(new Product { Name = "LIAN LI Edge Gold 850W ATX 3.1 Fully Modular PSU", NameAr = "ليان لي باور سبلاي 850 واط 80+ ذهبي", Slug = "lianli-edge-gold-850w", CategoryId = catComponents.Id, BrandId = brands["Lian Li"].Id, Description = "850W ATX 3.1 fully modular power supply, 80 Plus Gold certified.", DescriptionAr = "باور سبلاي 850 واط معياري بالكامل، شهادة 80 بلس ذهبي." },
            "LL-EDGE-850G", 110m, null, "https://image.citycenter.jo/cache/catalog/002026/112026/6L21112026-550x400.jpg",
            Specs(("Wattage", "850W"), ("Standard", "ATX 3.1"), ("Efficiency", "80 Plus Gold"), ("Modular", "Fully Modular")), 13, 5);

        Add(new Product { Name = "Lian Li A3 Micro ATX Case Black", NameAr = "ليان لي كيس A3 مايكرو ATX أسود", Slug = "lianli-a3-matx-black", CategoryId = catComponents.Id, BrandId = brands["Lian Li"].Id, Description = "Compact Micro ATX case with 415mm GPU clearance, 360mm AIO support.", DescriptionAr = "كيس مايكرو ATX مدمج يدعم كروت شاشة حتى 415 ملم وتبريد مائي 360." },
            "LL-A3-BK", 65m, null, "https://image.citycenter.jo/cache/catalog/002026/112026/l21112026-550x400.jpg",
            Specs(("Form Factor", "Micro ATX"), ("GPU Clearance", "415mm"), ("AIO Support", "360mm"), ("Color", "Black")), 16, 6);

        // ═══ STORAGE (2) ═══
        Add(new Product { Name = "ADATA Ultimate SU680 512GB 2.5\" SATA III SSD", NameAr = "أداتا SSD داخلي 512 جيجا ساتا", Slug = "adata-su680-512gb", CategoryId = catStorage.Id, BrandId = brands["ADATA"].Id, Description = "2.5-inch SATA III internal SSD, 512GB, up to 530MB/s read speed.", DescriptionAr = "قرص SSD داخلي 2.5 بوصة ساتا 3، سعة 512 جيجا." },
            "AD-SU680-512", 65m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/A91220264-550x400.png",
            Specs(("Capacity", "512GB"), ("Interface", "SATA III"), ("Form Factor", "2.5\""), ("Read Speed", "530 MB/s")), 30, 12);

        Add(new Product { Name = "WD Red Plus 4TB 3.5\" NAS HDD 5400RPM CMR", NameAr = "ويسترن ديجيتال هارد NAS 4 تيرا", Slug = "wd-red-plus-4tb", CategoryId = catStorage.Id, BrandId = brands["WD"].Id, Description = "NAS-optimized 4TB internal HDD with CMR technology, SATA 6Gb/s, 5400 RPM.", DescriptionAr = "هارد 4 تيرا مخصص لأجهزة NAS بتقنية CMR." },
            "WD-RP-4TB", 229m, null, "https://image.citycenter.jo/cache/catalog/002023/92023/4redplus-550x400.jpg",
            Specs(("Capacity", "4TB"), ("RPM", "5400"), ("Interface", "SATA 6Gb/s"), ("Technology", "CMR")), 11, 4);

        // ═══ MONITORS (8) ═══
        Add(new Product { Name = "Samsung Odyssey OLED G9 49\" DQHD 144Hz Curved", NameAr = "سامسونج أوديسي OLED G9 شاشة منحنية 49 بوصة", Slug = "samsung-odyssey-oled-g9-49", CategoryId = catMonitors.Id, BrandId = brands["Samsung"].Id, IsFeatured = true, Description = "49-inch DQHD (5120x1440) OLED curved gaming monitor, 144Hz, 0.03ms response time.", DescriptionAr = "شاشة قيمنق OLED منحنية 49 بوصة بدقة DQHD ومعدل تحديث 144Hz." },
            "SM-LS49DG912", 949m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/2S91220261-550x400.jpg",
            Specs(("Size", "49\""), ("Resolution", "DQHD 5120x1440"), ("Panel", "OLED"), ("Refresh Rate", "144Hz"), ("Curve", "1800R")), 3, 1);

        Add(new Product { Name = "Samsung Odyssey OLED G7 32\" 4K Gaming Monitor", NameAr = "سامسونج أوديسي OLED G7 شاشة قيمنق 32 بوصة", Slug = "samsung-odyssey-oled-g7-32", CategoryId = catMonitors.Id, BrandId = brands["Samsung"].Id, Description = "32-inch 4K UHD OLED gaming monitor with ultra-low response time.", DescriptionAr = "شاشة قيمنق OLED 32 بوصة بدقة 4K." },
            "SM-LS32HG732", 799m, 899m, "https://image.citycenter.jo/cache/catalog/002026/122026/1s9122026-550x400.jpg",
            Specs(("Size", "32\""), ("Resolution", "4K UHD"), ("Panel", "OLED"), ("Response", "0.03ms")), 5, 2);

        Add(new Product { Name = "Samsung Odyssey OLED G7 27\" 4K 165Hz Monitor", NameAr = "سامسونج أوديسي OLED G7 شاشة 27 بوصة 165Hz", Slug = "samsung-odyssey-oled-g7-27", CategoryId = catMonitors.Id, BrandId = brands["Samsung"].Id, Description = "27-inch 4K UHD 165Hz OLED gaming monitor, premium color accuracy.", DescriptionAr = "شاشة قيمنق OLED 27 بوصة بدقة 4K ومعدل تحديث 165Hz." },
            "SM-LS27HG702", 729m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/s9122026-550x400.jpg",
            Specs(("Size", "27\""), ("Resolution", "4K UHD"), ("Panel", "OLED"), ("Refresh Rate", "165Hz")), 7, 3);

        Add(new Product { Name = "Samsung Odyssey G6 27\" OLED QHD 240Hz Monitor", NameAr = "سامسونج أوديسي G6 شاشة OLED 27 بوصة 240Hz", Slug = "samsung-odyssey-g6-27", CategoryId = catMonitors.Id, BrandId = brands["Samsung"].Id, Description = "27-inch QHD 240Hz OLED gaming monitor for competitive gaming.", DescriptionAr = "شاشة قيمنق OLED 27 بوصة بدقة QHD ومعدل تحديث 240Hz." },
            "SM-G61SH-27", 549m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/1s71220268-550x400.png",
            Specs(("Size", "27\""), ("Resolution", "QHD 2560x1440"), ("Panel", "OLED"), ("Refresh Rate", "240Hz")), 9, 4);

        Add(new Product { Name = "LG UltraFine U7 32\" 4K UHD VA Monitor", NameAr = "إل جي الترا فاين 32 بوصة 4K", Slug = "lg-ultrafine-u7-32", CategoryId = catMonitors.Id, BrandId = brands["LG"].Id, Description = "32-inch 4K UHD VA monitor for content creation and productivity.", DescriptionAr = "شاشة إل جي 32 بوصة بدقة 4K لصناعة المحتوى والإنتاجية." },
            "LG-32U700B", 319m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/2g13122026-550x400.jpg",
            Specs(("Size", "32\""), ("Resolution", "4K UHD"), ("Panel", "VA"), ("Color", "DCI-P3 95%")), 12, 5);

        Add(new Product { Name = "LG UltraGear 25\" FHD IPS 1000Hz Esports Monitor", NameAr = "إل جي ألترا قير شاشة إيسبورتس 25 بوصة 1000Hz", Slug = "lg-ultragear-25-1000hz", CategoryId = catMonitors.Id, BrandId = brands["LG"].Id, IsFeatured = true, Description = "25-inch FHD IPS esports monitor with 1000Hz refresh rate for professional gaming.", DescriptionAr = "شاشة إيسبورتس 25 بوصة بمعدل تحديث 1000Hz للاعبين المحترفين." },
            "LG-25G590B", 799m, 899m, "https://image.citycenter.jo/cache/catalog/002026/122026/G13122026-550x400.jpg",
            Specs(("Size", "25\""), ("Resolution", "FHD 1080p"), ("Panel", "IPS"), ("Refresh Rate", "1000Hz")), 2, 1);

        Add(new Product { Name = "Samsung Viewfinity S80H 27\" 4K IPS Monitor", NameAr = "سامسونج فيوفينيتي S80H شاشة 27 بوصة 4K", Slug = "samsung-viewfinity-s80h-27", CategoryId = catMonitors.Id, BrandId = brands["Samsung"].Id, Description = "27-inch 4K IPS professional monitor for business and productivity.", DescriptionAr = "شاشة احترافية 27 بوصة بدقة 4K ولوحة IPS." },
            "SM-S80H-27", 249m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/8s91220261-550x400.png",
            Specs(("Size", "27\""), ("Resolution", "4K UHD"), ("Panel", "IPS"), ("Use Case", "Business/Productivity")), 14, 6);

        Add(new Product { Name = "Dahua 27\" IPS FHD 144Hz Gaming Monitor", NameAr = "داهوا شاشة قيمنق 27 بوصة 144Hz", Slug = "dahua-lm27-27-144hz", CategoryId = catMonitors.Id, BrandId = brands["Dahua"].Id, Description = "Budget 27-inch FHD IPS 144Hz gaming monitor, great value.", DescriptionAr = "شاشة قيمنق اقتصادية 27 بوصة بمعدل 144Hz." },
            "DH-LM27-A221Y", 79m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/3D261120261-550x400.png",
            Specs(("Size", "27\""), ("Resolution", "FHD 1080p"), ("Panel", "IPS"), ("Refresh Rate", "144Hz")), 25, 10);

        // ═══ PERIPHERALS (6) ═══
        Add(new Product { Name = "Logitech G512 X 98 TMR Analog Mechanical Keyboard", NameAr = "لوجيتك كيبورد ميكانيكي G512 X 98", Slug = "logitech-g512x-98-tmr", CategoryId = catPeripherals.Id, BrandId = brands["Logitech"].Id, IsFeatured = true, Description = "Full-size analog mechanical keyboard with TMR switches, RGB lighting.", DescriptionAr = "كيبورد ميكانيكي كامل الحجم مع مفاتيح TMR وإضاءة RGB." },
            "LG-G512X98-W", 149m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/l15122026-550x400.jpg",
            Specs(("Type", "Mechanical"), ("Switches", "TMR Analog"), ("Layout", "98 Keys"), ("Lighting", "RGB")), 10, 4);

        Add(new Product { Name = "Logitech MX Ergo S Wireless Trackball Mouse", NameAr = "لوجيتك MX Ergo S ماوس تراك بول لاسلكي", Slug = "logitech-mx-ergo-s", CategoryId = catPeripherals.Id, BrandId = brands["Logitech"].Id, Description = "Ergonomic wireless trackball mouse with adjustable tilt, Bluetooth and USB receiver.", DescriptionAr = "ماوس تراك بول لاسلكي مريح مع إمالة قابلة للتعديل." },
            "LG-MX-ERGO-S", 99m, 119m, "https://image.citycenter.jo/cache/catalog/002026/122026/1l141220267-550x400.jpg",
            Specs(("Type", "Trackball"), ("Connectivity", "Bluetooth + USB"), ("Tilt", "Adjustable 0-20°"), ("Battery", "Rechargeable")), 8, 3);

        Add(new Product { Name = "Logitech Brio 500 Full HD 1080p Webcam", NameAr = "لوجيتك بريو 500 كاميرا ويب FHD", Slug = "logitech-brio-500", CategoryId = catPeripherals.Id, BrandId = brands["Logitech"].Id, Description = "Full HD 1080p webcam with auto light correction, show mode, and noise-reducing mic.", DescriptionAr = "كاميرا ويب بدقة FHD مع تصحيح تلقائي للإضاءة وميكروفون عازل للضوضاء." },
            "LG-BRIO500", 119m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/l14122026-550x400.jpg",
            Specs(("Resolution", "1080p Full HD"), ("FPS", "30fps"), ("Mic", "Dual Noise-Reducing"), ("Mount", "Clip + Tripod")), 12, 5);

        Add(new Product { Name = "Logitech Signature Comfort Plus MK880 Combo", NameAr = "لوجيتك كومبو كيبورد وماوس MK880", Slug = "logitech-mk880-combo", CategoryId = catPeripherals.Id, BrandId = brands["Logitech"].Id, Description = "Wireless keyboard and mouse combo with comfortable typing and quiet keys.", DescriptionAr = "كومبو كيبورد وماوس لاسلكي مريح بمفاتيح هادئة." },
            "LG-MK880", 79m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/c13122026-550x400.jpg",
            Specs(("Type", "Keyboard + Mouse Combo"), ("Connectivity", "Wireless"), ("Keys", "Quiet"), ("Color", "Graphite")), 15, 6);

        Add(new Product { Name = "Logitech Spotlight 2 Wireless Presentation Remote", NameAr = "لوجيتك سبوتلايت 2 ريموت عرض تقديمي", Slug = "logitech-spotlight-2", CategoryId = catPeripherals.Id, BrandId = brands["Logitech"].Id, Description = "Advanced wireless presentation remote with digital highlighting and timer.", DescriptionAr = "ريموت عروض تقديمية لاسلكي متقدم مع تمييز رقمي ومؤقت." },
            "LG-SPOT2", 89m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/g14122026-550x400.jpg",
            Specs(("Type", "Presentation Remote"), ("Range", "30m"), ("Charging", "USB-C"), ("Color", "Graphite")), 9, 3);

        Add(new Product { Name = "Logitech Signature M850 L Wireless Mouse - Off White", NameAr = "لوجيتك ماوس لاسلكي M850 L أبيض", Slug = "logitech-m850l-off-white", CategoryId = catPeripherals.Id, BrandId = brands["Logitech"].Id, Description = "Full-size wireless mouse with SmartWheel scrolling, Bluetooth and USB receiver.", DescriptionAr = "ماوس لاسلكي كامل الحجم مع تمرير ذكي." },
            "LG-M850L-OW", 39m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/l141220269-550x400.jpg",
            Specs(("Type", "Full-Size Mouse"), ("Connectivity", "Bluetooth + USB"), ("Scroll", "SmartWheel"), ("Color", "Off White")), 20, 8);

        // ═══ NETWORKING (7) ═══
        Add(new Product { Name = "MERCUSYS MB520-5G AX3000 5G WiFi 6 SIM Router", NameAr = "ميركوسيس راوتر 5G واي فاي 6 بشريحة SIM", Slug = "mercusys-mb520-5g", CategoryId = catNetworking.Id, BrandId = brands["MERCUSYS"].Id, IsFeatured = true, Description = "AX3000 5G WiFi 6 dual-band router with SIM card slot, up to 3Gbps combined speed.", DescriptionAr = "راوتر 5G واي فاي 6 بسرعة حتى 3 جيجابت مع منفذ شريحة SIM." },
            "MRC-MB520-5G", 135m, 159m, "https://image.citycenter.jo/cache/catalog/002026/122026/M261220268-550x400.png",
            Specs(("Standard", "WiFi 6 (AX3000)"), ("5G", "Yes (SIM Slot)"), ("Bands", "Dual Band"), ("Speed", "Up to 3Gbps")), 8, 3);

        Add(new Product { Name = "TP-Link Archer AX56 AX3000 Dual Band WiFi 6 Router", NameAr = "تي بي لينك آرتشر AX56 راوتر واي فاي 6", Slug = "tplink-archer-ax56", CategoryId = catNetworking.Id, BrandId = brands["TP-Link"].Id, Description = "AX3000 dual-band gigabit WiFi 6 router with OFDMA and MU-MIMO technology.", DescriptionAr = "راوتر واي فاي 6 ثنائي النطاق بسرعة AX3000 مع تقنية OFDMA." },
            "TP-AX56", 59m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/p91220261-550x400.png",
            Specs(("Standard", "WiFi 6 (AX3000)"), ("Ports", "4x Gigabit LAN"), ("Bands", "Dual Band"), ("Technology", "OFDMA, MU-MIMO")), 18, 7);

        Add(new Product { Name = "TP-Link Deco X10-5G AX1500 Mesh WiFi 6 System", NameAr = "تي بي لينك ديكو X10-5G نظام شبكة واي فاي 6", Slug = "tplink-deco-x10-5g", CategoryId = catNetworking.Id, BrandId = brands["TP-Link"].Id, Description = "Whole home mesh WiFi 6 system with 5G SIM support, seamless roaming.", DescriptionAr = "نظام شبكة واي فاي 6 لتغطية المنزل بالكامل مع دعم 5G." },
            "TP-DECOX10-5G", 185m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/1p81220266-550x400.png",
            Specs(("Standard", "WiFi 6 (AX1500)"), ("5G", "Yes (SIM Slot)"), ("Coverage", "Whole Home Mesh"), ("Roaming", "Seamless")), 10, 4);

        Add(new Product { Name = "TP-Link TL-WR3002X AX3000 Portable WiFi 6 Travel Router", NameAr = "تي بي لينك راوتر سفر محمول واي فاي 6", Slug = "tplink-wr3002x-travel", CategoryId = catNetworking.Id, BrandId = brands["TP-Link"].Id, Description = "Portable AX3000 WiFi 6 travel router, compact and lightweight.", DescriptionAr = "راوتر سفر محمول بمعيار واي فاي 6 وسرعة AX3000." },
            "TP-WR3002X", 65m, null, "https://image.citycenter.jo/cache/catalog/002026/122026/p8122026-550x400.JPG",
            Specs(("Standard", "WiFi 6 (AX3000)"), ("Type", "Portable Travel Router"), ("Size", "Compact"), ("USB", "USB-C Powered")), 14, 5);

        Add(new Product { Name = "MERCUSYS MR70X AX1800 Dual-Band WiFi 6 Router", NameAr = "ميركوسيس MR70X راوتر واي فاي 6", Slug = "mercusys-mr70x", CategoryId = catNetworking.Id, BrandId = brands["MERCUSYS"].Id, Description = "Budget AX1800 WiFi 6 dual-band gigabit router with OFDMA.", DescriptionAr = "راوتر واي فاي 6 اقتصادي بسرعة AX1800." },
            "MRC-MR70X", 39m, null, "https://image.citycenter.jo/cache/catalog/002026/112026/MR16112026-550x400.jpg",
            Specs(("Standard", "WiFi 6 (AX1800)"), ("Ports", "Gigabit"), ("Bands", "Dual Band"), ("Technology", "OFDMA")), 22, 9);

        Add(new Product { Name = "TP-Link Omada EAP223 AC1350 Wireless Access Point", NameAr = "تي بي لينك أومادا نقطة وصول لاسلكية AC1350", Slug = "tplink-eap223", CategoryId = catNetworking.Id, BrandId = brands["TP-Link"].Id, Description = "Ceiling-mount AC1350 access point with PoE support, Omada SDN managed.", DescriptionAr = "نقطة وصول سقفية AC1350 بدعم PoE وإدارة Omada SDN." },
            "TP-EAP223", 49m, null, "https://image.citycenter.jo/cache/catalog/002026/112026/t11112026-550x400.jpg",
            Specs(("Standard", "WiFi 5 (AC1350)"), ("Mount", "Ceiling"), ("PoE", "802.3af"), ("Management", "Omada SDN")), 16, 6);

        Add(new Product { Name = "TP-Link Omada ES205G 5-Port Gigabit Managed Switch", NameAr = "تي بي لينك سويتش 5 منافذ جيجابت", Slug = "tplink-es205g", CategoryId = catNetworking.Id, BrandId = brands["TP-Link"].Id, Description = "5-port gigabit easy managed switch for small business networks.", DescriptionAr = "سويتش 5 منافذ جيجابت سهل الإدارة للشبكات الصغيرة." },
            "TP-ES205G", 22m, null, "https://image.citycenter.jo/cache/catalog/002026/112026/E30112026-550x400.jpg",
            Specs(("Ports", "5x Gigabit"), ("Management", "Easy Smart"), ("VLAN", "Yes"), ("QoS", "Yes")), 28, 10);

        // ── Save all products ────────────────────────────────────────────
        foreach (var (product, sku, price, compare, image, specs, stockAmman, stockIrbid) in products)
        {
            product.MainImageUrl = image;
            db.Products.Add(product);
            await db.SaveChangesAsync();

            var variant = new ProductVariant
            {
                ProductId = product.Id,
                Sku = sku,
                VariantLabel = "New",
                Condition = ProductCondition.New,
                PriceJod = price,
                CompareAtPriceJod = compare,
                WeightGrams = 500,
                ImageUrl = image,
                Specs = specs
            };
            db.ProductVariants.Add(variant);
            await db.SaveChangesAsync();

            db.ProductImages.Add(new ProductImage
            {
                ProductId = product.Id,
                Url = image,
                AltText = product.Name,
                SortOrder = 1
            });

            db.InventoryItems.AddRange(
                new InventoryItem { VariantId = variant.Id, WarehouseId = whAmman.Id, OnHandQty = stockAmman, ReorderThreshold = 5 },
                new InventoryItem { VariantId = variant.Id, WarehouseId = whIrbid.Id, OnHandQty = stockIrbid, ReorderThreshold = 3 }
            );
        }

        await db.SaveChangesAsync();

        // ── Sample Bundle: Gaming Starter Kit ────────────────────────────
        var bundleGpu = products.First(p => p.product.Slug == "asus-rtx5060-oc-8gb").product;
        var bundleMobo = products.First(p => p.product.Slug == "gigabyte-b760m-gaming-x-wifi").product;
        var bundleRam = products.First(p => p.product.Slug == "kingston-fury-beast-2x16gb-ddr5-6000").product;
        var bundlePsu = products.First(p => p.product.Slug == "lianli-edge-gold-850w").product;
        var bundleCase = products.First(p => p.product.Slug == "lianli-a3-matx-black").product;
        var bundleCooler = products.First(p => p.product.Slug == "thermalright-pa120-se-argb").product;

        var bundle = new Bundle
        {
            Name = "Gaming Build Starter Kit",
            NameAr = "حزمة تجميعة قيمنق",
            Slug = "gaming-build-starter-kit",
            Description = "Everything you need for a gaming build — GPU, motherboard, RAM, PSU, case, and cooler.",
            DescriptionAr = "كل ما تحتاجه لتجميعة قيمنق — كرت شاشة ولوحة أم ورام وباور وكيس ومبرد.",
            DiscountPercent = 7m,
            IsActive = true
        };
        db.Set<Bundle>().Add(bundle);
        await db.SaveChangesAsync();

        db.Set<BundleItem>().AddRange(
            new BundleItem { BundleId = bundle.Id, ProductId = bundleGpu.Id, SlotLabel = "GPU", SortOrder = 1 },
            new BundleItem { BundleId = bundle.Id, ProductId = bundleMobo.Id, SlotLabel = "Motherboard", SortOrder = 2 },
            new BundleItem { BundleId = bundle.Id, ProductId = bundleRam.Id, SlotLabel = "RAM", SortOrder = 3 },
            new BundleItem { BundleId = bundle.Id, ProductId = bundlePsu.Id, SlotLabel = "PSU", SortOrder = 4 },
            new BundleItem { BundleId = bundle.Id, ProductId = bundleCase.Id, SlotLabel = "Case", SortOrder = 5 },
            new BundleItem { BundleId = bundle.Id, ProductId = bundleCooler.Id, SlotLabel = "Cooler", SortOrder = 6 }
        );
        await db.SaveChangesAsync();

        // ── Coupons ──────────────────────────────────────────────────────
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

        // ── Sub-categories ───────────────────────────────────────────────
        db.Categories.AddRange(
            new Category { Name = "Business Laptops", NameAr = "لابتوبات أعمال", Slug = "business-laptops", Path = "laptops/business-laptops", ParentId = catLaptops.Id, SortOrder = 1 },
            new Category { Name = "Gaming Laptops", NameAr = "لابتوبات قيمنق", Slug = "gaming-laptops", Path = "laptops/gaming-laptops", ParentId = catLaptops.Id, SortOrder = 2 },
            new Category { Name = "Gaming PCs", NameAr = "أجهزة قيمنق", Slug = "gaming-pcs", Path = "desktops/gaming-pcs", ParentId = catDesktops.Id, SortOrder = 1 },
            new Category { Name = "Office PCs", NameAr = "أجهزة مكتب", Slug = "office-pcs", Path = "desktops/office-pcs", ParentId = catDesktops.Id, SortOrder = 2 },
            new Category { Name = "Graphics Cards", NameAr = "كروت شاشة", Slug = "graphics-cards", Path = "components/graphics-cards", ParentId = catComponents.Id, SortOrder = 1 },
            new Category { Name = "Motherboards", NameAr = "لوحات أم", Slug = "motherboards", Path = "components/motherboards", ParentId = catComponents.Id, SortOrder = 2 },
            new Category { Name = "Memory (RAM)", NameAr = "ذاكرة عشوائية", Slug = "ram", Path = "components/ram", ParentId = catComponents.Id, SortOrder = 3 },
            new Category { Name = "CPU Coolers", NameAr = "مبردات معالج", Slug = "cpu-coolers", Path = "components/cpu-coolers", ParentId = catComponents.Id, SortOrder = 4 },
            new Category { Name = "Power Supplies", NameAr = "مزودات طاقة", Slug = "power-supplies", Path = "components/power-supplies", ParentId = catComponents.Id, SortOrder = 5 },
            new Category { Name = "PC Cases", NameAr = "كيسات كمبيوتر", Slug = "pc-cases", Path = "components/pc-cases", ParentId = catComponents.Id, SortOrder = 6 },
            new Category { Name = "Gaming Monitors", NameAr = "شاشات قيمنق", Slug = "gaming-monitors", Path = "monitors/gaming-monitors", ParentId = catMonitors.Id, SortOrder = 1 },
            new Category { Name = "Professional Monitors", NameAr = "شاشات احترافية", Slug = "professional-monitors", Path = "monitors/professional-monitors", ParentId = catMonitors.Id, SortOrder = 2 },
            new Category { Name = "Keyboards", NameAr = "كيبوردات", Slug = "keyboards", Path = "peripherals/keyboards", ParentId = catPeripherals.Id, SortOrder = 1 },
            new Category { Name = "Mice", NameAr = "ماوسات", Slug = "mice", Path = "peripherals/mice", ParentId = catPeripherals.Id, SortOrder = 2 },
            new Category { Name = "Webcams", NameAr = "كاميرات ويب", Slug = "webcams", Path = "peripherals/webcams", ParentId = catPeripherals.Id, SortOrder = 3 },
            new Category { Name = "Routers", NameAr = "راوترات", Slug = "routers", Path = "networking/routers", ParentId = catNetworking.Id, SortOrder = 1 },
            new Category { Name = "Mesh Systems", NameAr = "أنظمة شبكية", Slug = "mesh-systems", Path = "networking/mesh-systems", ParentId = catNetworking.Id, SortOrder = 2 },
            new Category { Name = "Switches & Access Points", NameAr = "سويتشات ونقاط وصول", Slug = "switches-aps", Path = "networking/switches-aps", ParentId = catNetworking.Id, SortOrder = 3 },
            new Category { Name = "SSDs", NameAr = "أقراص SSD", Slug = "ssds", Path = "storage/ssds", ParentId = catStorage.Id, SortOrder = 1 },
            new Category { Name = "Hard Drives", NameAr = "أقراص صلبة", Slug = "hard-drives", Path = "storage/hard-drives", ParentId = catStorage.Id, SortOrder = 2 }
        );
        await db.SaveChangesAsync();

        // ── Product Option Groups (warranty on laptops) ──────────────────
        foreach (var slug in new[] { "lenovo-thinkpad-e16-gen4", "lenovo-thinkbook-14-gen8", "hp-200-g2i-16" })
        {
            var laptop = products.First(p => p.product.Slug == slug).product;
            var warrantyGroup = new ProductOptionGroup { ProductId = laptop.Id, Name = "Extended Warranty", NameAr = "ضمان ممتد", SortOrder = 1 };
            db.ProductOptionGroups.Add(warrantyGroup);
            await db.SaveChangesAsync();

            db.ProductOptionValues.AddRange(
                new ProductOptionValue { OptionGroupId = warrantyGroup.Id, Label = "Standard (1 Year)", LabelAr = "قياسي (سنة)", PriceAdjustmentJod = 0m, SortOrder = 1 },
                new ProductOptionValue { OptionGroupId = warrantyGroup.Id, Label = "+1 Year Extended", LabelAr = "+سنة إضافية", PriceAdjustmentJod = 29.900m, SortOrder = 2 },
                new ProductOptionValue { OptionGroupId = warrantyGroup.Id, Label = "+2 Years Extended", LabelAr = "+سنتان إضافيتان", PriceAdjustmentJod = 49.900m, SortOrder = 3 }
            );
        }
        await db.SaveChangesAsync();

        // ── Second bundle: Work From Home Kit ────────────────────────────
        var bundleLaptop = products.First(p => p.product.Slug == "lenovo-thinkpad-e16-gen4").product;
        var bundleCombo = products.First(p => p.product.Slug == "logitech-mk880-combo").product;
        var bundleWebcam = products.First(p => p.product.Slug == "logitech-brio-500").product;
        var bundleMonitor = products.First(p => p.product.Slug == "samsung-viewfinity-s80h-27").product;

        var bundle2 = new Bundle
        {
            Name = "Work From Home Kit",
            NameAr = "حزمة العمل من المنزل",
            Slug = "work-from-home-kit",
            Description = "Complete WFH setup — business laptop, 4K monitor, keyboard+mouse combo, and HD webcam.",
            DescriptionAr = "حزمة عمل من المنزل متكاملة — لابتوب أعمال، شاشة 4K، كيبورد وماوس، وكاميرا ويب.",
            DiscountPercent = 5m,
            IsActive = true
        };
        db.Set<Bundle>().Add(bundle2);
        await db.SaveChangesAsync();

        db.Set<BundleItem>().AddRange(
            new BundleItem { BundleId = bundle2.Id, ProductId = bundleLaptop.Id, SlotLabel = "Laptop", SortOrder = 1 },
            new BundleItem { BundleId = bundle2.Id, ProductId = bundleMonitor.Id, SlotLabel = "Monitor", SortOrder = 2 },
            new BundleItem { BundleId = bundle2.Id, ProductId = bundleCombo.Id, SlotLabel = "Keyboard & Mouse", SortOrder = 3 },
            new BundleItem { BundleId = bundle2.Id, ProductId = bundleWebcam.Id, SlotLabel = "Webcam", SortOrder = 4 }
        );
        await db.SaveChangesAsync();

        // ── Third bundle: Budget Gaming Setup ────────────────────────────
        var bundleBudgetPc = products.First(p => p.product.Slug == "cc-power-5050-103").product;
        var bundleBudgetMon = products.First(p => p.product.Slug == "dahua-lm27-27-144hz").product;
        var bundleKeyboard = products.First(p => p.product.Slug == "logitech-g512x-98-tmr").product;

        var bundle3 = new Bundle
        {
            Name = "Budget Gaming Setup",
            NameAr = "حزمة قيمنق اقتصادية",
            Slug = "budget-gaming-setup",
            Description = "Everything for budget gaming — RTX 5050 PC, 144Hz monitor, and mechanical keyboard.",
            DescriptionAr = "كل شيء للقيمنق الاقتصادي — جهاز RTX 5050 وشاشة 144Hz وكيبورد ميكانيكي.",
            DiscountPercent = 4m,
            IsActive = true
        };
        db.Set<Bundle>().Add(bundle3);
        await db.SaveChangesAsync();

        db.Set<BundleItem>().AddRange(
            new BundleItem { BundleId = bundle3.Id, ProductId = bundleBudgetPc.Id, SlotLabel = "Gaming PC", SortOrder = 1 },
            new BundleItem { BundleId = bundle3.Id, ProductId = bundleBudgetMon.Id, SlotLabel = "Monitor", SortOrder = 2 },
            new BundleItem { BundleId = bundle3.Id, ProductId = bundleKeyboard.Id, SlotLabel = "Keyboard", SortOrder = 3 }
        );
        await db.SaveChangesAsync();

        // ── More Coupons ─────────────────────────────────────────────────
        db.Set<Coupon>().AddRange(
            new Coupon
            {
                Code = "GAMING15",
                IsPercentage = true,
                Value = 15m,
                MinOrderJod = 500m,
                MaxDiscountJod = 150m,
                IsActive = true,
                ExpiresAt = DateTime.UtcNow.AddMonths(3)
            },
            new Coupon
            {
                Code = "NEWYEAR50",
                IsPercentage = false,
                Value = 50m,
                MinOrderJod = 1000m,
                IsActive = true,
                ExpiresAt = DateTime.UtcNow.AddMonths(1)
            },
            new Coupon
            {
                Code = "B2BSPECIAL",
                IsPercentage = true,
                Value = 8m,
                MinOrderJod = 2000m,
                MaxDiscountJod = 500m,
                IsActive = true,
                ExpiresAt = DateTime.UtcNow.AddMonths(12)
            });
        await db.SaveChangesAsync();

        // ── Sample PC Build (public, shareable) ──────────────────────────
        var pcBuild = new PcBuild
        {
            UserId = customer?.Id,
            Name = "Mid-Range Gaming Build 2025",
            ShareCode = "CBUILD-MR2025",
            IsPublic = true
        };
        db.PcBuilds.Add(pcBuild);
        await db.SaveChangesAsync();

        var gpuVariant = await db.ProductVariants.FirstAsync(v => v.Sku == "ASUS-RTX5060-OC");
        var moboVariant = await db.ProductVariants.FirstAsync(v => v.Sku == "GB-B760M-GMX-WIFI");
        var ramVariant = await db.ProductVariants.FirstAsync(v => v.Sku == "KF560C36-2x16");
        var psuVariant = await db.ProductVariants.FirstAsync(v => v.Sku == "LL-EDGE-850G");
        var caseVariant = await db.ProductVariants.FirstAsync(v => v.Sku == "LL-A3-BK");
        var coolerVariant = await db.ProductVariants.FirstAsync(v => v.Sku == "TR-PA120SE-ARGB");

        db.PcBuildComponents.AddRange(
            new PcBuildComponent { BuildId = pcBuild.Id, VariantId = gpuVariant.Id, Slot = "GPU", Quantity = 1 },
            new PcBuildComponent { BuildId = pcBuild.Id, VariantId = moboVariant.Id, Slot = "Motherboard", Quantity = 1 },
            new PcBuildComponent { BuildId = pcBuild.Id, VariantId = ramVariant.Id, Slot = "RAM", Quantity = 1 },
            new PcBuildComponent { BuildId = pcBuild.Id, VariantId = psuVariant.Id, Slot = "PSU", Quantity = 1 },
            new PcBuildComponent { BuildId = pcBuild.Id, VariantId = caseVariant.Id, Slot = "Case", Quantity = 1 },
            new PcBuildComponent { BuildId = pcBuild.Id, VariantId = coolerVariant.Id, Slot = "Cooler", Quantity = 1 }
        );
        await db.SaveChangesAsync();

        // ── Sample Wishlist ──────────────────────────────────────────────
        foreach (var slug in new[] { "samsung-odyssey-oled-g9-49", "cc-power-9070-108", "logitech-g512x-98-tmr" })
        {
            var prod = products.First(p => p.product.Slug == slug).product;
            db.WishlistItems.Add(new WishlistItem { UserId = customer.Id, ProductId = prod.Id });
        }
        await db.SaveChangesAsync();

        // ── Sample Inquiries ─────────────────────────────────────────────
        db.Inquiries.AddRange(
            new Inquiry
            {
                Type = InquiryType.GetOffer,
                ProductId = products.First(p => p.product.Slug == "cc-power-5060ti-127").product.Id,
                UserId = b2bBuyer?.Id,
                CustomerName = "Acme IT Procurement",
                Email = "b2b@acme.jo",
                Phone = "+962796000000",
                Message = "We need 10 units of this gaming PC for our gaming cafe. Can we get a bulk discount?",
                IsResolved = false
            },
            new Inquiry
            {
                Type = InquiryType.WhatsAppChat,
                ProductId = products.First(p => p.product.Slug == "samsung-odyssey-oled-g9-49").product.Id,
                CustomerName = "Omar",
                Email = "omar@test.jo",
                Phone = "+962799887766",
                Message = "Is this monitor available for pickup in Amman today?",
                IsResolved = true
            }
        );
        await db.SaveChangesAsync();

        // ── Sample Price & Stock Alerts ──────────────────────────────────
        var alertVariant1 = await db.ProductVariants.FirstAsync(v => v.Sku == "SM-LS49DG912");
        var alertVariant2 = await db.ProductVariants.FirstAsync(v => v.Sku == "CCP-9070-108");

        db.PriceAlerts.Add(new PriceAlert
        {
            VariantId = alertVariant1.Id,
            UserId = customer?.Id,
            Email = "customer@test.jo",
            TargetPriceJod = 800m,
            IsTriggered = false
        });

        db.StockAlerts.Add(new StockAlert
        {
            VariantId = alertVariant2.Id,
            UserId = customer?.Id,
            Email = "customer@test.jo",
            IsTriggered = false
        });
        await db.SaveChangesAsync();

        // ── Additional Product Images (multiple angles) ─────────────────
        foreach (var (product, _, _, _, image, _, _, _) in products)
        {
            if (!string.IsNullOrEmpty(image))
            {
                db.ProductImages.Add(new ProductImage
                {
                    ProductId = product.Id,
                    Url = image.Replace("-550x400", "-800x600"),
                    AltText = product.Name + " - Side View",
                    SortOrder = 2
                });
            }
        }
        await db.SaveChangesAsync();

        // ── Sample Addresses ─────────────────────────────────────────────
        db.Addresses.AddRange(
            new Address
            {
                UserId = customer!.Id,
                Label = "Home",
                FullName = "Ahmad Test",
                Phone = "+962791234567",
                Street = "23 King Abdullah II Street, Building 7, Floor 3",
                City = "Amman",
                Country = "Jordan",
                IsDefault = true
            },
            new Address
            {
                UserId = customer?.Id,
                Label = "Office",
                FullName = "Ahmad Test",
                Phone = "+962791234567",
                Street = "45 Zahran Street, Platinum Tower, Floor 12",
                City = "Amman",
                Country = "Jordan",
                IsDefault = false
            },
            new Address
            {
                UserId = b2bBuyer!.Id,
                Label = "Warehouse",
                FullName = "Acme IT Procurement",
                Phone = "+962796000000",
                Street = "Industrial Zone B, Building 15",
                City = "Irbid",
                Country = "Jordan",
                IsDefault = true
            }
        );
        await db.SaveChangesAsync();

        // ── Sample Orders (various statuses) ─────────────────────────────
        var laptopVariant = await db.ProductVariants.FirstAsync(v => v.Sku == "LNV-E16G4-U5");
        var monitorVariant = await db.ProductVariants.FirstAsync(v => v.Sku == "DH-LM27-A221Y");
        var mouseVariant = await db.ProductVariants.FirstAsync(v => v.Sku == "LG-M850L-OW");
        var routerVariant = await db.ProductVariants.FirstAsync(v => v.Sku == "TP-AX56");
        var gamingPcVariant = await db.ProductVariants.FirstAsync(v => v.Sku == "CCP-5060TI-127");
        var ssdVariant = await db.ProductVariants.FirstAsync(v => v.Sku == "AD-SU680-512");
        var keyboardVariant = await db.ProductVariants.FirstAsync(v => v.Sku == "LG-G512X98-W");

        // Order 1: Delivered
        var order1 = new Order
        {
            OrderNumber = "CB-2026-0001",
            IdempotencyKey = Guid.NewGuid(),
            UserId = customer?.Id,
            CustomerName = "Ahmad Test",
            Email = "customer@test.jo",
            Phone = "+962791234567",
            Address = "23 King Abdullah II Street, Building 7, Floor 3, Amman",
            City = "Amman",
            DeliveryZone = DeliveryZone.AmmanStandard,
            PaymentMethod = PaymentMethod.CashOnDelivery,
            PaymentStatus = PaymentStatus.Paid,
            Status = OrderStatus.Delivered,
            SubtotalJod = 899m,
            DiscountJod = 0m,
            ShippingJod = 0m,
            TotalJod = 899m,
            CreatedAt = DateTime.UtcNow.AddDays(-30)
        };
        db.Orders.Add(order1);
        await db.SaveChangesAsync();

        db.OrderItems.Add(new OrderItem
        {
            OrderId = order1.Id,
            VariantId = laptopVariant.Id,
            Quantity = 1,
            UnitPriceJod = 899m,
            LineTotalJod = 899m,
            SerialNumber = "SN-LNV-E16-20260101"
        });
        await db.SaveChangesAsync();

        // Order 2: Shipped (with coupon)
        var order2 = new Order
        {
            OrderNumber = "CB-2026-0002",
            IdempotencyKey = Guid.NewGuid(),
            UserId = customer?.Id,
            CustomerName = "Ahmad Test",
            Email = "customer@test.jo",
            Phone = "+962791234567",
            Address = "45 Zahran Street, Platinum Tower, Floor 12, Amman",
            City = "Amman",
            DeliveryZone = DeliveryZone.AmmanExpressSameDay,
            PaymentMethod = PaymentMethod.Card,
            PaymentStatus = PaymentStatus.Paid,
            Status = OrderStatus.Shipped,
            SubtotalJod = 228m,
            DiscountJod = 22.8m,
            ShippingJod = 5m,
            TotalJod = 210.2m,
            CouponCode = "WELCOME10",
            PaymentReference = "PAY-STRIPE-20261215-001",
            CreatedAt = DateTime.UtcNow.AddDays(-3)
        };
        db.Orders.Add(order2);
        await db.SaveChangesAsync();

        db.OrderItems.AddRange(
            new OrderItem { OrderId = order2.Id, VariantId = keyboardVariant.Id, Quantity = 1, UnitPriceJod = 149m, LineTotalJod = 149m },
            new OrderItem { OrderId = order2.Id, VariantId = monitorVariant.Id, Quantity = 1, UnitPriceJod = 79m, LineTotalJod = 79m }
        );
        await db.SaveChangesAsync();

        // Order 3: Confirmed (processing)
        var order3 = new Order
        {
            OrderNumber = "CB-2026-0003",
            IdempotencyKey = Guid.NewGuid(),
            UserId = customer?.Id,
            CustomerName = "Ahmad Test",
            Email = "customer@test.jo",
            Phone = "+962791234567",
            Address = "23 King Abdullah II Street, Building 7, Floor 3, Amman",
            City = "Amman",
            DeliveryZone = DeliveryZone.AmmanStandard,
            PaymentMethod = PaymentMethod.CashOnDelivery,
            PaymentStatus = PaymentStatus.Pending,
            Status = OrderStatus.Confirmed,
            SubtotalJod = 124m,
            DiscountJod = 0m,
            ShippingJod = 0m,
            TotalJod = 124m,
            CreatedAt = DateTime.UtcNow.AddDays(-1)
        };
        db.Orders.Add(order3);
        await db.SaveChangesAsync();

        db.OrderItems.AddRange(
            new OrderItem { OrderId = order3.Id, VariantId = routerVariant.Id, Quantity = 1, UnitPriceJod = 59m, LineTotalJod = 59m },
            new OrderItem { OrderId = order3.Id, VariantId = ssdVariant.Id, Quantity = 1, UnitPriceJod = 65m, LineTotalJod = 65m }
        );
        await db.SaveChangesAsync();

        // Order 4: Cancelled
        var order4 = new Order
        {
            OrderNumber = "CB-2026-0004",
            IdempotencyKey = Guid.NewGuid(),
            UserId = customer?.Id,
            CustomerName = "Ahmad Test",
            Email = "customer@test.jo",
            Phone = "+962791234567",
            Address = "23 King Abdullah II Street, Amman",
            City = "Amman",
            DeliveryZone = DeliveryZone.AmmanStandard,
            PaymentMethod = PaymentMethod.Card,
            PaymentStatus = PaymentStatus.Refunded,
            Status = OrderStatus.Cancelled,
            SubtotalJod = 39m,
            DiscountJod = 0m,
            ShippingJod = 3.5m,
            TotalJod = 42.5m,
            CreatedAt = DateTime.UtcNow.AddDays(-15)
        };
        db.Orders.Add(order4);
        await db.SaveChangesAsync();

        db.OrderItems.Add(new OrderItem
        {
            OrderId = order4.Id,
            VariantId = mouseVariant.Id,
            Quantity = 1,
            UnitPriceJod = 39m,
            LineTotalJod = 39m
        });
        await db.SaveChangesAsync();

        // Order 5: B2B order (Pending, large)
        var order5 = new Order
        {
            OrderNumber = "CB-2026-0005",
            IdempotencyKey = Guid.NewGuid(),
            UserId = b2bBuyer.Id,
            CustomerName = "Acme IT Procurement",
            Email = "b2b@acme.jo",
            Phone = "+962796000000",
            Address = "Industrial Zone B, Building 15, Irbid",
            City = "Irbid",
            DeliveryZone = DeliveryZone.GovernoratesStandard,
            PaymentMethod = PaymentMethod.InstallmentInquiry,
            PaymentStatus = PaymentStatus.Pending,
            Status = OrderStatus.Pending,
            SubtotalJod = 9845m,
            DiscountJod = 787.6m,
            ShippingJod = 0m,
            TotalJod = 9057.4m,
            CouponCode = "B2BSPECIAL",
            Notes = "Bulk order for gaming cafe setup. Need delivery by Jan 15.",
            CreatedAt = DateTime.UtcNow.AddDays(-2)
        };
        db.Orders.Add(order5);
        await db.SaveChangesAsync();

        db.OrderItems.Add(new OrderItem
        {
            OrderId = order5.Id,
            VariantId = gamingPcVariant.Id,
            Quantity = 5,
            UnitPriceJod = 1969m,
            LineTotalJod = 9845m
        });
        await db.SaveChangesAsync();

        // Order 6: Packed (ready for pickup)
        var order6 = new Order
        {
            OrderNumber = "CB-2026-0006",
            IdempotencyKey = Guid.NewGuid(),
            UserId = customer?.Id,
            CustomerName = "Ahmad Test",
            Email = "customer@test.jo",
            Phone = "+962791234567",
            Address = "In-Store Pickup — Amman Main Warehouse",
            City = "Amman",
            DeliveryZone = DeliveryZone.InStorePickup,
            PaymentMethod = PaymentMethod.CashOnDelivery,
            PaymentStatus = PaymentStatus.Pending,
            Status = OrderStatus.Packed,
            SubtotalJod = 50m,
            DiscountJod = 0m,
            ShippingJod = 0m,
            TotalJod = 50m,
            CreatedAt = DateTime.UtcNow.AddHours(-6)
        };
        db.Orders.Add(order6);
        await db.SaveChangesAsync();

        db.OrderItems.Add(new OrderItem
        {
            OrderId = order6.Id,
            VariantId = coolerVariant.Id,
            Quantity = 1,
            UnitPriceJod = 50m,
            LineTotalJod = 50m
        });
        await db.SaveChangesAsync();

        // ── Customer Devices (from delivered orders) ─────────────────────
        var device1 = new CustomerDevice
        {
            UserId = customer?.Id,
            OrderItemId = (await db.OrderItems.FirstAsync(oi => oi.OrderId == order1.Id)).Id,
            ProductId = products.First(p => p.product.Slug == "lenovo-thinkpad-e16-gen4").product.Id,
            SerialNumber = "SN-LNV-E16-20260101",
            Nickname = "Work Laptop",
            PurchaseDate = DateTime.UtcNow.AddDays(-30),
            WarrantyMonths = 12,
            WarrantyExpiresAt = DateTime.UtcNow.AddDays(-30).AddMonths(12)
        };
        db.Set<CustomerDevice>().Add(device1);
        await db.SaveChangesAsync();

        // ── RMA Request ──────────────────────────────────────────────────
        db.Set<RmaRequest>().Add(new RmaRequest
        {
            UserId = customer?.Id,
            DeviceId = device1.Id,
            RmaNumber = "RMA-2026-0001",
            Reason = "Dead pixels on display",
            Description = "Three dead pixels appeared in the top-left corner of the display after 2 weeks of use.",
            Status = RmaStatus.InRepair,
            StaffNotes = "Confirmed dead pixels. Display replacement ordered."
        });
        await db.SaveChangesAsync();

        // ── B2B Quotes ───────────────────────────────────────────────────
        var quote1 = new B2BQuote
        {
            UserId = b2bBuyer.Id,
            CompanyName = "Acme IT Solutions",
            ContactName = "Acme IT Procurement",
            Email = "b2b@acme.jo",
            Phone = "+962796000000",
            TaxId = "JO-TAX-2024-99887",
            Requirements = "We need 20 workstations for a new office setup. Looking for Lenovo ThinkCentre desktops with monitors. Budget is around 15,000 JOD.",
            Status = QuoteStatus.Quoted,
            QuotedTotalJod = 14200m,
            StaffNotes = "Offered 10% bulk discount on ThinkCentre NEO 50t + Samsung Viewfinity monitors.",
            ExpiresAt = DateTime.UtcNow.AddDays(30)
        };
        db.Set<B2BQuote>().Add(quote1);
        await db.SaveChangesAsync();

        var desktopProd = products.First(p => p.product.Slug == "lenovo-thinkcentre-neo50t-gen5").product;
        var monProd = products.First(p => p.product.Slug == "samsung-viewfinity-s80h-27").product;

        db.Set<B2BQuoteItem>().AddRange(
            new B2BQuoteItem { QuoteId = quote1.Id, ProductId = desktopProd.Id, Quantity = 20, UnitPriceJod = 431.1m, Notes = "10% bulk discount applied" },
            new B2BQuoteItem { QuoteId = quote1.Id, ProductId = monProd.Id, Quantity = 20, UnitPriceJod = 224.1m, Notes = "10% bulk discount applied" }
        );
        await db.SaveChangesAsync();

        var quote2 = new B2BQuote
        {
            UserId = b2bBuyer.Id,
            CompanyName = "Acme IT Solutions",
            ContactName = "Acme IT Procurement",
            Email = "b2b@acme.jo",
            Phone = "+962796000000",
            Requirements = "5 high-end gaming PCs for content creation department.",
            Status = QuoteStatus.Pending
        };
        db.Set<B2BQuote>().Add(quote2);
        await db.SaveChangesAsync();

        db.Set<B2BQuoteItem>().Add(new B2BQuoteItem
        {
            QuoteId = quote2.Id,
            ProductId = products.First(p => p.product.Slug == "cc-power-9070-108").product.Id,
            Quantity = 5
        });
        await db.SaveChangesAsync();

        // ── Financing Application ────────────────────────────────────────
        db.Set<FinancingApplication>().AddRange(
            new FinancingApplication
            {
                UserId = customer?.Id,
                FullName = "Ahmad Test",
                Email = "customer@test.jo",
                Phone = "+962791234567",
                NationalId = "9820012345",
                MonthlyIncomeJod = 1200m,
                EmployerName = "Jordan Tech Co.",
                ProductId = products.First(p => p.product.Slug == "cc-power-5060ti-127").product.Id,
                RequestedAmountJod = 1969m,
                TermMonths = 12,
                Status = FinancingStatus.Approved,
                StaffNotes = "Approved. Monthly payment: 180 JOD for 12 months."
            },
            new FinancingApplication
            {
                UserId = customer?.Id,
                FullName = "Ahmad Test",
                Email = "customer@test.jo",
                Phone = "+962791234567",
                NationalId = "9820012345",
                MonthlyIncomeJod = 1200m,
                EmployerName = "Jordan Tech Co.",
                ProductId = products.First(p => p.product.Slug == "samsung-odyssey-oled-g9-49").product.Id,
                RequestedAmountJod = 949m,
                TermMonths = 6,
                Status = FinancingStatus.UnderReview
            }
        );
        await db.SaveChangesAsync();

        // ── Inventory Transactions (sample history) ──────────────────────
        db.Set<InventoryTransaction>().AddRange(
            new InventoryTransaction
            {
                VariantId = laptopVariant.Id,
                WarehouseId = whAmman.Id,
                Type = InventoryTransactionType.PurchaseOrder,
                QuantityChange = 20,
                Notes = "Initial stock - PO#2026-001",
                CreatedAt = DateTime.UtcNow.AddDays(-60)
            },
            new InventoryTransaction
            {
                VariantId = laptopVariant.Id,
                WarehouseId = whAmman.Id,
                Type = InventoryTransactionType.Sale,
                QuantityChange = -1,
                Notes = "Order CB-2026-0001",
                CreatedAt = DateTime.UtcNow.AddDays(-30)
            },
            new InventoryTransaction
            {
                VariantId = gamingPcVariant.Id,
                WarehouseId = whAmman.Id,
                Type = InventoryTransactionType.PurchaseOrder,
                QuantityChange = 10,
                Notes = "Initial stock - PO#2026-002",
                CreatedAt = DateTime.UtcNow.AddDays(-45)
            },
            new InventoryTransaction
            {
                VariantId = gamingPcVariant.Id,
                WarehouseId = whAmman.Id,
                Type = InventoryTransactionType.Transfer,
                QuantityChange = -3,
                Notes = "Transfer to Irbid warehouse",
                CreatedAt = DateTime.UtcNow.AddDays(-20)
            },
            new InventoryTransaction
            {
                VariantId = gamingPcVariant.Id,
                WarehouseId = whIrbid.Id,
                Type = InventoryTransactionType.Transfer,
                QuantityChange = 3,
                Notes = "Received from Amman warehouse",
                CreatedAt = DateTime.UtcNow.AddDays(-20)
            },
            new InventoryTransaction
            {
                VariantId = monitorVariant.Id,
                WarehouseId = whAmman.Id,
                Type = InventoryTransactionType.Damage,
                QuantityChange = -2,
                Notes = "Damaged during shipping - claim filed",
                CreatedAt = DateTime.UtcNow.AddDays(-10)
            },
            new InventoryTransaction
            {
                VariantId = mouseVariant.Id,
                WarehouseId = whAmman.Id,
                Type = InventoryTransactionType.Return,
                QuantityChange = 1,
                Notes = "Customer return - Order CB-2026-0004",
                CreatedAt = DateTime.UtcNow.AddDays(-14)
            }
        );
        await db.SaveChangesAsync();

        // ── More Inquiries ───────────────────────────────────────────────
        db.Inquiries.AddRange(
            new Inquiry
            {
                Type = InquiryType.PriceDrop,
                ProductId = products.First(p => p.product.Slug == "samsung-odyssey-oled-g7-32").product.Id,
                UserId = customer?.Id,
                CustomerName = "Ahmad Test",
                Email = "customer@test.jo",
                Phone = "+962791234567",
                Message = "I want to be notified when this monitor drops below 700 JOD.",
                IsResolved = false
            },
            new Inquiry
            {
                Type = InquiryType.BackInStock,
                ProductId = products.First(p => p.product.Slug == "lg-ultragear-25-1000hz").product.Id,
                CustomerName = "Sara",
                Email = "sara@test.jo",
                Phone = "+962799112233",
                Message = "Please notify me when this 1000Hz monitor is back in stock.",
                IsResolved = false
            },
            new Inquiry
            {
                Type = InquiryType.FinancingApply,
                ProductId = products.First(p => p.product.Slug == "cc-power-9070-102").product.Id,
                UserId = customer?.Id,
                CustomerName = "Ahmad Test",
                Email = "customer@test.jo",
                Phone = "+962791234567",
                Message = "I'd like to apply for 12-month financing for this gaming PC.",
                IsResolved = true
            },
            new Inquiry
            {
                Type = InquiryType.WhatsAppChat,
                CustomerName = "Khalid",
                Email = "khalid@test.jo",
                Phone = "+962799445566",
                Message = "Do you offer installation services for gaming PC builds?",
                IsResolved = false
            },
            new Inquiry
            {
                Type = InquiryType.GetOffer,
                ProductId = products.First(p => p.product.Slug == "tplink-deco-x10-5g").product.Id,
                CustomerName = "Rami Office Supplies",
                Email = "rami@office.jo",
                Phone = "+962796778899",
                Message = "We need 15 mesh WiFi systems for a hotel. Looking for bulk pricing.",
                IsResolved = false
            }
        );
        await db.SaveChangesAsync();

        // ── Additional Staff Users ───────────────────────────────────────
        var salesStaff = new ApplicationUser
        {
            UserName = "sales@circuitbay.jo",
            Email = "sales@circuitbay.jo",
            FullName = "Layla Sales",
            Phone = "+962791000001",
            PreferredLocale = "en",
            EmailConfirmed = true
        };
        if (await userManager.FindByEmailAsync(salesStaff.Email) == null)
        {
            await userManager.CreateAsync(salesStaff, "Sales@2024!");
            await userManager.AddToRoleAsync(salesStaff, UserRole.SalesStaff.ToString());
        }

        var warehouseStaff = new ApplicationUser
        {
            UserName = "warehouse@circuitbay.jo",
            Email = "warehouse@circuitbay.jo",
            FullName = "Omar Warehouse",
            Phone = "+962791000002",
            PreferredLocale = "ar",
            EmailConfirmed = true
        };
        if (await userManager.FindByEmailAsync(warehouseStaff.Email) == null)
        {
            await userManager.CreateAsync(warehouseStaff, "Warehouse@2024!");
            await userManager.AddToRoleAsync(warehouseStaff, UserRole.WarehouseStaff.ToString());
        }

        logger.LogInformation(
            "Database seeded: {Products} products, 20 sub-categories, 3 bundles, 5 coupons, 5 users, 6 orders, 1 PC build, 1 RMA, 2 B2B quotes, 2 financing apps, sample alerts & inquiries.",
            products.Count);
    }
}
