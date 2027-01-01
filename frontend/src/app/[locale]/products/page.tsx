"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { formatJod } from "@/lib/utils/format";
import { useCartStore } from "@/store/cart.store";
import { useWishlistStore } from "@/store/wishlist.store";
import { useCompareStore } from "@/store/compare.store";
import { useToastStore } from "@/store/toast.store";
import { catalogApi, type ProductCardDto, type CategoryDto } from "@/lib/api/services";
import { ProductGridSkeleton } from "@/components/ui/skeleton";

const SORT_MAP: Record<string, string> = {
  featured: "relevance",
  "price-asc": "price_asc",
  "price-desc": "price_desc",
  newest: "newest",
  "name-asc": "name_asc",
};

export default function ProductsPage() {
  const { locale } = useParams<{ locale: string }>();
  const searchParams = useSearchParams();
  const isAr = locale === "ar";
  const category = searchParams.get("category");
  const [sortBy, setSortBy] = useState("featured");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [perPage, setPerPage] = useState(12);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<ProductCardDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [categories, setCategories] = useState<CategoryDto[]>([]);

  const addItem = useCartStore((s) => s.addItem);
  const addToWishlist = useWishlistStore((s) => s.addItem);
  const removeFromWishlist = useWishlistStore((s) => s.removeItem);
  const isInWishlist = useWishlistStore((s) => s.isInWishlist);
  const addToCompare = useCompareStore((s) => s.addId);
  const compareIds = useCompareStore((s) => s.ids);
  const addToast = useToastStore((s) => s.addToast);

  useEffect(() => {
    catalogApi.categories().then(setCategories).catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await catalogApi.list({
        category: category || undefined,
        sortBy: SORT_MAP[sortBy] || "relevance",
        page: currentPage,
        pageSize: perPage,
      });
      setProducts(res.items);
      setTotalCount(res.totalCount);
      setTotalPages(res.totalPages);
    } catch {
      setProducts([]);
      setTotalCount(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, [category, sortBy, currentPage, perPage]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchProducts();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
    }, 0);
    return () => clearTimeout(timer);
  }, [category, sortBy, perPage]);

  const flatCategories = (cats: CategoryDto[]): CategoryDto[] =>
    cats.flatMap((c) => [c, ...flatCategories(c.children)]);
  const allCats = flatCategories(categories);

  const pageTitle = category
    ? (allCats.find((c) => c.slug === category)?.[isAr ? "nameAr" : "name"]) ?? category
    : isAr ? "جميع المنتجات" : "All Products";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav className="mb-6 text-sm text-zinc-500 dark:text-zinc-400">
        <Link href={`/${locale}`} className="hover:text-zinc-900 dark:hover:text-zinc-100">
          {isAr ? "الرئيسية" : "Home"}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-zinc-900 dark:text-zinc-100">{pageTitle}</span>
      </nav>

      {!category && categories.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/${locale}/products?category=${cat.slug}`}
              className="rounded-full border border-zinc-200 bg-white px-4 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-zinc-500"
            >
              {isAr ? cat.nameAr : cat.name} ({cat.productCount})
            </Link>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-8 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-56">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {isAr ? "الفئات" : "Categories"}
          </h2>
          <ul className="mt-3 space-y-1">
            <li>
              <Link
                href={`/${locale}/products`}
                className={`block rounded-md px-3 py-2 text-sm ${!category ? "bg-blue-50 font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"}`}
              >
                {isAr ? "الكل" : "All"}
              </Link>
            </li>
            {categories.map((cat) => (
              <li key={cat.id}>
                <Link
                  href={`/${locale}/products?category=${cat.slug}`}
                  className={`block rounded-md px-3 py-2 text-sm ${category === cat.slug ? "bg-blue-50 font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"}`}
                >
                  {isAr ? cat.nameAr : cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </aside>

        <div className="flex-1">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setViewMode("grid")}
                className={`rounded p-1.5 ${viewMode === "grid" ? "bg-blue-600 text-white" : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400"}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4"><path d="M3 3h7v7H3V3zm11 0h7v7h-7V3zM3 14h7v7H3v-7zm11 0h7v7h-7v-7z" /></svg>
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`rounded p-1.5 ${viewMode === "list" ? "bg-blue-600 text-white" : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400"}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4"><path d="M3 4h18v2H3V4zm0 7h18v2H3v-2zm0 7h18v2H3v-2z" /></svg>
              </button>
              {compareIds.length > 0 && (
                <Link href={`/${locale}/compare`} className="flex items-center gap-1 text-sm text-blue-600 hover:underline dark:text-blue-400">
                  {isAr ? `قائمة المقارنة (${compareIds.length})` : `Compare List (${compareIds.length})`}
                </Link>
              )}
            </div>
            <div className="flex items-center gap-3">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                {isAr ? `${totalCount} منتج` : `${totalCount} products`}
              </p>
              <div className="flex items-center gap-1.5">
                <label className="text-xs text-zinc-500 dark:text-zinc-400">{isAr ? "عرض:" : "Show:"}</label>
                <select value={perPage} onChange={(e) => setPerPage(Number(e.target.value))} className="rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
                  <option value={12}>12</option>
                  <option value={24}>24</option>
                  <option value={48}>48</option>
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <label className="text-xs text-zinc-500 dark:text-zinc-400">{isAr ? "ترتيب:" : "Sort:"}</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                >
                  <option value="featured">{isAr ? "مميز" : "Featured"}</option>
                  <option value="price-asc">{isAr ? "السعر: الأقل" : "Price: Low → High"}</option>
                  <option value="price-desc">{isAr ? "السعر: الأعلى" : "Price: High → Low"}</option>
                  <option value="newest">{isAr ? "الأحدث" : "Newest"}</option>
                  <option value="name-asc">{isAr ? "الاسم" : "Name A-Z"}</option>
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <ProductGridSkeleton count={perPage > 12 ? 12 : perPage} viewMode={viewMode} />
          ) : products.length === 0 ? (
            <div className="py-20 text-center">
              <svg className="mx-auto h-12 w-12 text-zinc-300" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
              </svg>
              <p className="mt-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                {isAr ? "لم يتم العثور على منتجات" : "No products found"}
              </p>
              <p className="mt-1 text-sm text-zinc-500">
                {isAr ? "جرب تغيير الفلاتر أو البحث" : "Try changing filters or search terms"}
              </p>
            </div>
          ) : (
          <div className={viewMode === "grid" ? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-col gap-4"}>
            {products.map((product) => {
              const wishlisted = isInWishlist(product.id);
              const inCompare = compareIds.includes(product.id);
              const discount = product.compareAtPrice
                ? Math.round((1 - product.minPrice / product.compareAtPrice) * 100)
                : 0;

              return (
                <div
                  key={product.id}
                  className={`group relative rounded-lg border border-zinc-100 bg-white p-3 transition-shadow hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 ${viewMode === "list" ? "flex gap-6" : ""}`}
                >
                  {discount > 0 && (
                    <span className="absolute start-3 top-3 z-20 rounded-full bg-red-500 px-2 py-0.5 text-xs font-semibold text-white">
                      -{discount}%
                    </span>
                  )}

                  <div className={`absolute end-3 top-3 z-10 flex flex-col gap-1.5 opacity-0 transition-opacity group-hover:opacity-100`}>
                    <button
                      onClick={() => {
                        if (wishlisted) {
                          removeFromWishlist(product.id);
                          addToast(isAr ? "تمت الإزالة من المفضلة" : "Removed from wishlist", "info");
                        } else {
                          addToWishlist({ productId: product.id, name: product.name, nameAr: product.nameAr, slug: product.slug, priceJod: product.minPrice, image: product.mainImageUrl || "", brand: product.brandName });
                          addToast(isAr ? "تمت الإضافة للمفضلة" : "Added to wishlist", "success");
                        }
                      }}
                      className={`rounded-full p-2 shadow-md backdrop-blur-sm transition-colors ${wishlisted ? "bg-red-50 text-red-500 dark:bg-red-900/40" : "bg-white/90 text-zinc-500 hover:text-red-500 dark:bg-zinc-800/90 dark:text-zinc-400"}`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill={wishlisted ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => {
                        if (!inCompare) {
                          addToCompare(product.id);
                          addToast(isAr ? "تمت الإضافة للمقارنة" : "Added to compare", "success");
                        }
                      }}
                      className={`rounded-full p-2 shadow-md backdrop-blur-sm transition-colors ${inCompare ? "bg-blue-50 text-blue-500 dark:bg-blue-900/40" : "bg-white/90 text-zinc-500 hover:text-blue-500 dark:bg-zinc-800/90 dark:text-zinc-400"}`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
                      </svg>
                    </button>
                  </div>

                  <Link href={`/${locale}/products/${product.slug}`} className={viewMode === "list" ? "shrink-0" : ""}>
                    <div className={`relative overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800 ${viewMode === "list" ? "h-40 w-40" : "h-48"}`}>
                      {product.mainImageUrl ? (
                        <Image
                          src={product.mainImageUrl}
                          alt={isAr ? product.nameAr : product.name}
                          fill
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          unoptimized
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-4xl text-zinc-300">📦</div>
                      )}
                      {!product.inStock && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                          <span className="rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">{isAr ? "نفذت الكمية" : "Out of Stock"}</span>
                        </div>
                      )}
                    </div>
                    <div className={viewMode === "list" ? "" : "mt-3"}>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{product.brandName}</p>
                      <h3 className={`mt-1 font-semibold text-zinc-900 group-hover:text-blue-600 dark:text-zinc-100 dark:group-hover:text-blue-400 ${viewMode === "list" ? "text-base" : "text-sm"}`}>
                        {isAr ? product.nameAr : product.name}
                      </h3>
                      <div className="mt-2 flex items-center gap-2">
                        <span className={`font-bold text-zinc-900 dark:text-zinc-50 ${viewMode === "list" ? "text-xl" : "text-lg"}`}>
                          {formatJod(product.minPrice)}
                        </span>
                        {product.compareAtPrice && (
                          <span className="text-sm text-zinc-400 line-through">
                            {formatJod(product.compareAtPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>

                  <button
                    onClick={() => {
                      addItem({ variantId: product.id, productId: product.id, name: isAr ? product.nameAr : product.name, sku: product.slug, priceJod: product.minPrice, image: product.mainImageUrl || "", quantity: 1 });
                      addToast(isAr ? "تمت الإضافة للسلة" : "Added to cart", "success");
                    }}
                    disabled={!product.inStock}
                    className={`mt-3 rounded-md bg-zinc-900 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-400 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 ${viewMode === "list" ? "self-start px-6" : "w-full"}`}
                  >
                    {product.inStock ? (isAr ? "أضف إلى السلة" : "Add to cart") : (isAr ? "نفذت الكمية" : "Out of Stock")}
                  </button>
                </div>
              );
            })}
          </div>
          )}

          {totalPages > 1 && (
            <nav className="mt-8 flex items-center justify-center gap-1">
              <button
                onClick={() => { setCurrentPage((p) => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                disabled={currentPage === 1}
                className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                {isAr ? "السابق" : "Prev"}
              </button>
              {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => { setCurrentPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                  className={`min-w-[36px] rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    currentPage === p
                      ? "bg-blue-600 text-white shadow-sm"
                      : "border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
                  }`}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => { setCurrentPage((p) => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                disabled={currentPage === totalPages}
                className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                {isAr ? "التالي" : "Next"}
              </button>
            </nav>
          )}

          {totalPages > 1 && (
            <p className="mt-3 text-center text-xs text-zinc-400 dark:text-zinc-500">
              {isAr
                ? `صفحة ${currentPage} من ${totalPages} — عرض ${products.length} من ${totalCount} منتج`
                : `Page ${currentPage} of ${totalPages} — showing ${products.length} of ${totalCount} products`}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
