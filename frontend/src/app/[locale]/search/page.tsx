"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import { formatJod } from "@/lib/utils/format";
import { catalogApi, type ProductCardDto } from "@/lib/api/services";

export default function SearchPage() {
  const { locale } = useParams<{ locale: string }>();
  const searchParams = useSearchParams();
  const isAr = locale === "ar";
  const query = searchParams.get("q") ?? "";
  const [results, setResults] = useState<ProductCardDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    if (query.trim().length < 2) {
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      catalogApi.list({ search: query.trim(), pageSize: 24 })
        .then((res) => {
          if (!active) return;
          setResults(res.items);
          setTotalCount(res.totalCount);
        })
        .catch(() => {
          if (!active) return;
          setResults([]);
          setTotalCount(0);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const effectiveResults = query.trim().length < 2 ? [] : results;
  const effectiveTotalCount = query.trim().length < 2 ? 0 : totalCount;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
        {isAr ? "نتائج البحث" : "Search Results"}
      </h1>
      {query && (
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          {query.trim().length < 2
            ? (isAr ? "يرجى كتابة حرفين على الأقل للبحث" : "Please enter at least 2 characters to search")
            : isAr
              ? `${effectiveTotalCount} نتيجة لـ "${query}"`
              : `${effectiveTotalCount} results for "${query}"`}
        </p>
      )}

      {loading && (
        <div className="mt-16 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-zinc-300 border-t-blue-600" />
          <p className="mt-4 text-sm text-zinc-500">{isAr ? "جارٍ البحث..." : "Searching..."}</p>
        </div>
      )}

      {!loading && effectiveResults.length === 0 && query.trim().length >= 2 && (
        <div className="mt-16 text-center">
          <svg className="mx-auto h-12 w-12 text-zinc-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
          </svg>
          <p className="mt-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {isAr ? "لم يتم العثور على نتائج" : "No results found"}
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            {isAr ? "جرب كلمات بحث مختلفة" : "Try different search terms"}
          </p>
        </div>
      )}

      {!loading && !query && (
        <div className="mt-16 text-center">
          <svg className="mx-auto h-12 w-12 text-zinc-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
          </svg>
          <p className="mt-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {isAr ? "ابحث عن منتجات" : "Search for products"}
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            {isAr ? "اكتب اسم المنتج أو العلامة التجارية" : "Type a product name or brand"}
          </p>
        </div>
      )}

      {!loading && effectiveResults.length > 0 && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {effectiveResults.map((product) => (
            <Link
              key={product.id}
              href={`/${locale}/products/${product.slug}`}
              className="group rounded-lg border border-zinc-200 bg-white p-3 transition-all hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="relative aspect-square overflow-hidden rounded-md bg-zinc-100 dark:bg-zinc-800">
                {product.mainImageUrl ? (
                  <Image
                    src={product.mainImageUrl}
                    alt={isAr ? product.nameAr : product.name}
                    fill
                    className="object-contain p-2"
                    unoptimized
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-4xl text-zinc-300">📦</div>
                )}
                {product.compareAtPrice && product.compareAtPrice > product.minPrice && (
                  <span className="absolute start-2 top-2 rounded bg-red-500 px-1.5 py-0.5 text-xs font-bold text-white">
                    -{Math.round(((product.compareAtPrice - product.minPrice) / product.compareAtPrice) * 100)}%
                  </span>
                )}
              </div>
              <div className="mt-3">
                <p className="text-xs text-zinc-500">{product.brandName}</p>
                <h3 className="mt-1 line-clamp-2 text-sm font-medium text-zinc-900 group-hover:text-blue-600 dark:text-zinc-100">
                  {isAr ? product.nameAr : product.name}
                </h3>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-base font-bold text-zinc-900 dark:text-zinc-50">{formatJod(product.minPrice)}</span>
                  {product.compareAtPrice && product.compareAtPrice > product.minPrice && (
                    <span className="text-sm text-zinc-400 line-through">{formatJod(product.compareAtPrice)}</span>
                  )}
                </div>
                {!product.inStock && (
                  <span className="mt-1 inline-block text-xs font-medium text-red-500">{isAr ? "نفذت الكمية" : "Out of Stock"}</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
