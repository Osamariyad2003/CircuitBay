import Link from "next/link";
import Image from "next/image";
import { RecentlyViewed } from "@/components/recently-viewed";
import { HeroCarousel, type HeroSlide } from "@/components/home/hero-carousel";
import {
  PromoBannerGrid,
  FullWidthBanner,
} from "@/components/home/promo-banners";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface ApiProduct {
  id: number;
  name: string;
  nameAr: string;
  slug: string;
  mainImageUrl: string | null;
  brandName: string;
  brandSlug: string;
  categoryName: string;
  categorySlug: string;
  minPrice: number;
  compareAtPrice: number | null;
  inStock: boolean;
  isFeatured: boolean;
}

interface ApiResponse {
  items: ApiProduct[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

async function fetchProducts(params: string): Promise<ApiProduct[]> {
  try {
    const res = await fetch(`${API_BASE}/products?${params}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data: ApiResponse = await res.json();
    return data.items;
  } catch {
    return [];
  }
}

function imgOrEmpty(url: string | null): string {
  return url || "";
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isAr = locale === "ar";

  const [featured, newest, deals] = await Promise.all([
    fetchProducts("featured=true&pageSize=8&sortBy=newest"),
    fetchProducts("pageSize=4&sortBy=newest"),
    fetchProducts("pageSize=4&sortBy=price_asc"),
  ]);

  const trendingProducts = featured.length > 0 ? featured : newest;
  const newArrivals = newest;
  const dealsProducts = deals.filter((p) => p.compareAtPrice);

  const heroSlides: HeroSlide[] = isAr
    ? [
        {
          id: "gaming",
          image: imgOrEmpty(trendingProducts[0]?.mainImageUrl),
          title: "أجهزة الألعاب — أداء لا يُضاهى",
          subtitle: "جديد في المتجر",
          cta: "تسوق الآن",
          href: `/${locale}/products?category=desktops`,
          color: "dark",
        },
        {
          id: "laptops",
          image: imgOrEmpty(trendingProducts[1]?.mainImageUrl),
          title: "لابتوبات الأعمال — قوة وأناقة",
          subtitle: "عروض خاصة",
          cta: "اكتشف التشكيلة",
          href: `/${locale}/products?category=laptops`,
          color: "blue",
        },
        {
          id: "components",
          image: imgOrEmpty(trendingProducts[3]?.mainImageUrl),
          title: "قطع كمبيوتر — جمّع جهازك المثالي",
          subtitle: "أسعار منافسة",
          cta: "ابدأ التجميع",
          href: `/${locale}/pc-builder`,
          color: "gradient",
        },
      ]
    : [
        {
          id: "gaming",
          image: imgOrEmpty(trendingProducts[0]?.mainImageUrl),
          title: "Gaming PCs — Unmatched Performance",
          subtitle: "New in store",
          cta: "Shop Now",
          href: `/${locale}/products?category=desktops`,
          color: "dark",
        },
        {
          id: "laptops",
          image: imgOrEmpty(trendingProducts[1]?.mainImageUrl),
          title: "Business Laptops — Power Meets Elegance",
          subtitle: "Special offers",
          cta: "Explore Collection",
          href: `/${locale}/products?category=laptops`,
          color: "blue",
        },
        {
          id: "components",
          image: imgOrEmpty(trendingProducts[3]?.mainImageUrl),
          title: "PC Components — Build Your Dream Rig",
          subtitle: "Competitive prices",
          cta: "Start Building",
          href: `/${locale}/pc-builder`,
          color: "gradient",
        },
      ];

  const categoryProducts = await Promise.all(
    ["monitors", "peripherals", "storage"].map((cat) =>
      fetchProducts(`category=${cat}&pageSize=1`).then((items) => ({
        slug: cat,
        image: items[0]?.mainImageUrl ?? null,
      }))
    )
  );
  const catImageMap = Object.fromEntries(
    categoryProducts.map((c) => [c.slug, c.image])
  );

  const promoBanners = isAr
    ? [
        {
          id: "monitors",
          image: imgOrEmpty(catImageMap["monitors"]),
          tag: "شاشات",
          title: "شاشات 4K للألعاب",
          description: "معدل تحديث 165Hz — تجربة لعب سلسة",
          cta: "تسوق الشاشات",
          href: `/${locale}/products?category=monitors`,
          color: "#0f172a",
        },
        {
          id: "deals",
          image: imgOrEmpty(dealsProducts[0]?.mainImageUrl),
          tag: "خصم حتى 30%",
          title: "عروض نهاية السنة",
          description: "خصومات حصرية على أفضل المنتجات",
          cta: "تصفح العروض",
          href: `/${locale}/deals`,
          color: "#7c2d12",
        },
        {
          id: "peripherals",
          image: imgOrEmpty(catImageMap["peripherals"]),
          tag: "ملحقات",
          title: "كيبوردات وماوسات احترافية",
          description: "ملحقات ميكانيكية بأسعار تنافسية",
          cta: "اكتشف المزيد",
          href: `/${locale}/products?category=peripherals`,
          color: "#1e3a5f",
        },
      ]
    : [
        {
          id: "monitors",
          image: imgOrEmpty(catImageMap["monitors"]),
          tag: "Monitors",
          title: "4K Gaming Monitors",
          description: "165Hz refresh rate — buttery smooth gameplay",
          cta: "Shop Monitors",
          href: `/${locale}/products?category=monitors`,
          color: "#0f172a",
        },
        {
          id: "deals",
          image: imgOrEmpty(dealsProducts[0]?.mainImageUrl),
          tag: "Up to 30% off",
          title: "Year-End Sale",
          description: "Exclusive discounts on top products",
          cta: "Browse Deals",
          href: `/${locale}/deals`,
          color: "#7c2d12",
        },
        {
          id: "peripherals",
          image: imgOrEmpty(catImageMap["peripherals"]),
          tag: "Peripherals",
          title: "Pro Keyboards & Mice",
          description: "Mechanical peripherals at competitive prices",
          cta: "Discover More",
          href: `/${locale}/products?category=peripherals`,
          color: "#1e3a5f",
        },
      ];

  const categories = isAr
    ? [
        { name: "أجهزة محمولة", cat: "laptops" },
        { name: "أجهزة مكتبية", cat: "desktops" },
        { name: "قطع كمبيوتر", cat: "components" },
        { name: "شاشات", cat: "monitors" },
        { name: "ملحقات", cat: "peripherals" },
        { name: "تخزين", cat: "storage" },
      ]
    : [
        { name: "Laptops", cat: "laptops" },
        { name: "Desktops", cat: "desktops" },
        { name: "Components", cat: "components" },
        { name: "Monitors", cat: "monitors" },
        { name: "Peripherals", cat: "peripherals" },
        { name: "Storage", cat: "storage" },
      ];

  return (
    <main>
      {/* Hero carousel + side cards */}
      <section className="bg-zinc-50 dark:bg-zinc-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-4 py-6 lg:grid-cols-5 lg:py-8">
            {/* Main carousel */}
            <div className="lg:col-span-3">
              <HeroCarousel slides={heroSlides} />
            </div>

            {/* Side cards */}
            <div className="flex gap-4 lg:col-span-2 lg:flex-col">
              <Link
                href={`/${locale}/products?category=components`}
                className="group relative flex-1 overflow-hidden rounded-xl bg-blue-700"
              >
                <div className="relative z-10 flex h-full min-h-[140px] flex-col justify-end p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-blue-200/80">
                    {isAr ? "أداء عالي" : "High performance"}
                  </p>
                  <p className="mt-1 text-lg font-bold text-white">
                    {isAr ? "قطع كمبيوتر" : "PC Components"}
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-white/80 transition-all group-hover:gap-2">
                    {isAr ? "تسوق الآن" : "Shop now"}
                    <svg className="h-3 w-3 rtl:rotate-180" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                    </svg>
                  </span>
                </div>
                {trendingProducts[1]?.mainImageUrl && (
                  <Image
                    src={trendingProducts[1].mainImageUrl}
                    alt=""
                    fill
                    className="object-cover opacity-20 transition-transform duration-500 group-hover:scale-105"
                    unoptimized
                  />
                )}
              </Link>

              <Link
                href={`/${locale}/deals`}
                className="group relative flex-1 overflow-hidden rounded-xl bg-gradient-to-br from-amber-700 to-orange-900"
              >
                <div className="relative z-10 flex h-full min-h-[140px] flex-col justify-end p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-amber-200/80">
                    {isAr ? "وفّر حتى 30%" : "Save up to 30%"}
                  </p>
                  <p className="mt-1 text-lg font-bold text-white">
                    {isAr ? "العروض" : "Hot Deals"}
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-white/80 transition-all group-hover:gap-2">
                    {isAr ? "تصفح العروض" : "Browse deals"}
                    <svg className="h-3 w-3 rtl:rotate-180" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                    </svg>
                  </span>
                </div>
                {trendingProducts[2]?.mainImageUrl && (
                  <Image
                    src={trendingProducts[2].mainImageUrl}
                    alt=""
                    fill
                    className="object-cover opacity-20 transition-transform duration-500 group-hover:scale-105"
                    unoptimized
                  />
                )}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Service highlights */}
      <section className="border-b border-zinc-100 dark:border-zinc-800">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-zinc-100 dark:divide-zinc-800 md:grid-cols-4">
          {(isAr
            ? [
                { t: "توصيل مجاني", s: "للطلبات فوق 100 د.أ" },
                { t: "ضمان سنتين", s: "على جميع المنتجات" },
                { t: "إرجاع مجاني", s: "خلال 14 يوم" },
                { t: "دفع آمن", s: "بطاقة أو عند الاستلام" },
              ]
            : [
                { t: "Free delivery", s: "On orders over 100 JOD" },
                { t: "2-year warranty", s: "All products covered" },
                { t: "Free returns", s: "Within 14 days" },
                { t: "Secure checkout", s: "Card or cash on delivery" },
              ]
          ).map((item) => (
            <div key={item.t} className="px-4 py-4 text-center sm:px-6">
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">{item.t}</p>
              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">{item.s}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section>
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
              {isAr ? "تسوق حسب الفئة" : "Shop by category"}
            </h2>
            <Link href={`/${locale}/products`} className="text-sm text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">
              {isAr ? "عرض الكل" : "View all"}
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {categories.map((c) => {
              const catImg = trendingProducts.find(
                (p) => p.categorySlug === c.cat
              )?.mainImageUrl;
              return (
                <Link
                  key={c.cat}
                  href={`/${locale}/products?category=${c.cat}`}
                  className="group relative overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800"
                >
                  <div className="relative aspect-square">
                    {catImg && (
                      <Image
                        src={catImg}
                        alt={c.name}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                        sizes="(max-width: 640px) 33vw, 16vw"
                        unoptimized
                      />
                    )}
                  </div>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-8">
                    <p className="text-xs font-medium text-white">{c.name}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Promo banners */}
      <section>
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <PromoBannerGrid banners={promoBanners} />
        </div>
      </section>

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <section className="bg-zinc-50 dark:bg-zinc-900/40">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-blue-600 dark:text-blue-400">
                  {isAr ? "وصل حديثاً" : "Just arrived"}
                </p>
                <h2 className="mt-1 text-lg font-bold text-zinc-900 dark:text-zinc-50">
                  {isAr ? "منتجات جديدة" : "New arrivals"}
                </h2>
              </div>
              <Link href={`/${locale}/products?sort=newest`} className="text-sm text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">
                {isAr ? "المزيد" : "See more"}
              </Link>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {newArrivals.map((p) => (
                <ProductCard key={p.id} product={p} locale={locale} isAr={isAr} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Trending */}
      {trendingProducts.length > 0 && (
        <section>
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between">
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
                {isAr ? "الأكثر مبيعاً" : "Popular right now"}
              </h2>
              <Link href={`/${locale}/products`} className="text-sm text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">
                {isAr ? "عرض الكل" : "View all"}
              </Link>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {trendingProducts.slice(0, 8).map((p) => (
                <ProductCard key={p.id} product={p} locale={locale} isAr={isAr} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Full-width ad banner */}
      <section>
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <FullWidthBanner
            image={imgOrEmpty(catImageMap["storage"])}
            tag={isAr ? "توصيل مجاني" : "Free shipping"}
            title={
              isAr
                ? "اطلب بأكثر من 100 دينار واحصل على توصيل مجاني"
                : "Spend over 100 JOD and get free delivery"
            }
            description={
              isAr
                ? "توصيل لجميع مناطق المملكة — أمّان خلال يوم واحد"
                : "Delivery across Jordan — same-day available in Amman"
            }
            cta={isAr ? "تسوق الآن" : "Shop Now"}
            href={`/${locale}/products`}
            align="center"
          />
        </div>
      </section>

      {/* Recently Viewed */}
      <RecentlyViewed />

      {/* PC Builder banner */}
      <section className="border-t border-zinc-100 dark:border-zinc-800">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start gap-4 rounded-lg border border-zinc-200 bg-zinc-50 p-6 dark:border-zinc-800 dark:bg-zinc-900 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
                {isAr ? "أداة تجميع الكمبيوتر" : "PC Builder"}
              </h2>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                {isAr
                  ? "اختر القطع المتوافقة وقارن الأسعار في مكان واحد."
                  : "Pick compatible parts and compare prices — all in one place."}
              </p>
            </div>
            <Link
              href={`/${locale}/pc-builder`}
              className="shrink-0 rounded-md bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
            >
              {isAr ? "ابدأ التجميع" : "Start building"}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

function ProductCard({
  product: p,
  locale,
  isAr,
}: {
  product: ApiProduct;
  locale: string;
  isAr: boolean;
}) {
  const discount = p.compareAtPrice
    ? Math.round(((p.compareAtPrice - p.minPrice) / p.compareAtPrice) * 100)
    : 0;

  return (
    <Link href={`/${locale}/products/${p.slug}`} className="group">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800">
        {p.mainImageUrl ? (
          <Image
            src={p.mainImageUrl}
            alt={isAr ? p.nameAr : p.name}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            unoptimized
          />
        ) : (
          <div className="flex h-full items-center justify-center text-zinc-400 dark:text-zinc-600">
            <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Z" />
            </svg>
          </div>
        )}
        {discount > 0 && (
          <span className="absolute start-2 top-2 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
            -{discount}%
          </span>
        )}
        {!p.inStock && (
          <span className="absolute bottom-2 start-2 rounded bg-zinc-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
            {isAr ? "غير متوفر" : "Out of stock"}
          </span>
        )}
      </div>
      <div className="mt-2.5">
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{p.brandName}</p>
        <h3 className="mt-0.5 text-sm font-medium text-zinc-900 group-hover:text-blue-600 dark:text-zinc-100 dark:group-hover:text-blue-400 line-clamp-2 leading-snug">
          {isAr ? p.nameAr : p.name}
        </h3>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            {(p.minPrice ?? 0).toFixed(3)} JOD
          </span>
          {p.compareAtPrice && (
            <span className="text-xs text-zinc-400 line-through">
              {p.compareAtPrice.toFixed(3)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
