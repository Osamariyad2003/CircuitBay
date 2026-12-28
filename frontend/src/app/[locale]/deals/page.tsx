"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { products } from "@/lib/data/products";
import { formatJod } from "@/lib/utils/format";

export default function DealsPage() {
  const { locale } = useParams<{ locale: string }>();
  const isAr = locale === "ar";

  const deals = products.filter((p) => p.compareAt && p.compareAt > p.price);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "العروض والتخفيضات" : "Deals & Offers"}
        </h1>
        <p className="mt-2 text-zinc-500 dark:text-zinc-400">
          {isAr ? "أفضل الأسعار على أحدث المنتجات" : "Best prices on the latest products"}
        </p>
      </div>

      {deals.length === 0 && (
        <div className="mt-16 text-center">
          <svg className="mx-auto h-12 w-12 text-zinc-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3Z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6Z" />
          </svg>
          <p className="mt-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {isAr ? "لا توجد عروض حالياً" : "No deals available right now"}
          </p>
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {deals.map((deal) => {
          const discount = Math.round(((deal.compareAt! - deal.price) / deal.compareAt!) * 100);
          return (
            <Link
              key={deal.id}
              href={`/${locale}/products/${deal.slug}`}
              className="group relative rounded-lg border border-zinc-200 bg-white p-3 transition-all hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
            >
              <span className="absolute end-3 top-3 z-10 rounded bg-red-500 px-2 py-0.5 text-xs font-bold text-white">
                -{discount}%
              </span>

              <div className="relative aspect-square overflow-hidden rounded-md bg-zinc-100 dark:bg-zinc-800">
                <Image
                  src={deal.image}
                  alt={isAr ? deal.nameAr : deal.name}
                  fill
                  className="object-contain p-2"
                  unoptimized
                />
              </div>
              <div className="mt-3">
                <p className="text-xs text-zinc-500">{deal.brand}</p>
                <h3 className="mt-1 line-clamp-2 text-sm font-medium text-zinc-900 group-hover:text-blue-600 dark:text-zinc-100">
                  {isAr ? deal.nameAr : deal.name}
                </h3>
                <div className="mt-1 flex items-center gap-1">
                  <span className="text-xs text-yellow-500">{"★".repeat(Math.floor(deal.rating))}</span>
                  <span className="text-xs text-zinc-400">({deal.reviewCount})</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-lg font-bold text-red-600">{formatJod(deal.price)}</span>
                  <span className="text-sm text-zinc-400 line-through">{formatJod(deal.compareAt!)}</span>
                </div>
                <p className="mt-1 text-xs text-green-600 dark:text-green-400">
                  {isAr ? `وفّر ${formatJod(deal.compareAt! - deal.price)}` : `Save ${formatJod(deal.compareAt! - deal.price)}`}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
