"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
import { useRecentlyViewedStore } from "@/store/recently-viewed.store";
import { formatJod } from "@/lib/utils/format";

export function RecentlyViewed() {
  const { locale } = useParams<{ locale: string }>();
  const isAr = locale === "ar";
  const items = useRecentlyViewedStore((s) => s.items);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted || items.length === 0) return null;

  return (
    <section className="bg-white dark:bg-zinc-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "شوهدت مؤخراً" : "Recently Viewed"}
        </h2>
        <div className="mt-6 flex gap-4 overflow-x-auto pb-4">
          {items.map((item) => (
            <Link
              key={item.productId}
              href={`/${locale}/products/${item.slug}`}
              className="group flex w-44 shrink-0 flex-col rounded-xl border border-zinc-200 bg-zinc-50 p-4 transition-all hover:border-blue-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-blue-700"
            >
              <div className="flex h-24 items-center justify-center rounded-lg bg-zinc-100 text-4xl dark:bg-zinc-800">
                {item.image}
              </div>
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">{item.brand}</p>
              <h3 className="mt-0.5 text-sm font-semibold text-zinc-900 group-hover:text-blue-600 dark:text-zinc-100 dark:group-hover:text-blue-400 line-clamp-2">
                {isAr ? item.nameAr : item.name}
              </h3>
              <p className="mt-1 text-sm font-bold text-zinc-900 dark:text-zinc-50">{formatJod(item.priceJod)}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
