"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCartStore } from "@/store/cart.store";
import { useWishlistStore } from "@/store/wishlist.store";
import { useToastStore } from "@/store/toast.store";
import { formatJod } from "@/lib/utils/format";
import type { Product } from "@/lib/data/products";

export function QuickViewModal({
  product,
  locale,
  onClose,
}: {
  product: Product;
  locale: string;
  onClose: () => void;
}) {
  const isAr = locale === "ar";
  const addItem = useCartStore((s) => s.addItem);
  const addToWishlist = useWishlistStore((s) => s.addItem);
  const removeFromWishlist = useWishlistStore((s) => s.removeItem);
  const isWishlisted = useWishlistStore((s) => s.isInWishlist)(product.id);
  const addToast = useToastStore((s) => s.addToast);
  const [qty, setQty] = useState(1);

  const discount = product.compareAt
    ? Math.round(((product.compareAt - product.price) / product.compareAt) * 100)
    : 0;

  const inStock = product.stock > 0;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

      <div
        className="relative z-10 w-full max-w-2xl rounded-2xl bg-white shadow-2xl dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute end-4 top-4 z-10 rounded-full bg-zinc-100 p-1.5 text-zinc-500 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="grid gap-6 p-6 sm:grid-cols-2">
          <div className="relative aspect-square overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800">
            <Image
              src={product.image}
              alt={isAr ? product.nameAr : product.name}
              fill
              className="object-cover"
              unoptimized
            />
            {discount > 0 && (
              <span className="absolute start-3 top-3 rounded-full bg-red-500 px-2.5 py-1 text-xs font-bold text-white">
                -{discount}%
              </span>
            )}
          </div>

          <div className="flex flex-col">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">{product.brand}</span>
            <h2 className="mt-1 text-lg font-bold text-zinc-900 dark:text-zinc-50">
              {isAr ? product.nameAr : product.name}
            </h2>

            <div className="mt-1 flex items-center gap-1">
              <span className="text-sm text-yellow-500">{"★".repeat(Math.round(product.rating))}</span>
              <span className="text-xs text-zinc-400">({product.reviewCount})</span>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                {formatJod(product.price)}
              </span>
              {product.compareAt && (
                <span className="text-sm text-zinc-400 line-through">
                  {formatJod(product.compareAt)}
                </span>
              )}
            </div>

            <p className={`mt-2 text-sm font-medium ${inStock ? "text-green-600" : "text-red-500"}`}>
              {inStock
                ? isAr ? `متوفر (${product.stock})` : `In Stock (${product.stock})`
                : isAr ? "نفذ من المخزون" : "Out of Stock"}
            </p>

            {product.specs && (
              <div className="mt-3 space-y-1">
                {Object.entries(product.specs).slice(0, 3).map(([key, val]) => (
                  <div key={key} className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400">
                    <span>{key}</span>
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">{val}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 flex items-center gap-3">
              <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                {isAr ? "الكمية" : "Qty"}
              </span>
              <div className="flex items-center rounded-lg border border-zinc-300 dark:border-zinc-700">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="px-3 py-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  −
                </button>
                <span className="min-w-[2rem] text-center text-sm font-medium text-zinc-900 dark:text-zinc-100">{qty}</span>
                <button
                  onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                  className="px-3 py-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  +
                </button>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                onClick={() => {
                  if (!inStock) return;
                  addItem({
                    variantId: product.id,
                    productId: product.id,
                    name: isAr ? product.nameAr : product.name,
                    sku: product.sku,
                    priceJod: product.price,
                    image: product.image,
                    quantity: qty,
                  });
                  addToast(isAr ? "تمت الإضافة إلى السلة" : "Added to cart", "success");
                  onClose();
                }}
                disabled={!inStock}
                className="flex-1 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {isAr ? "أضف إلى السلة" : "Add to Cart"}
              </button>
              <button
                onClick={() => {
                  if (isWishlisted) {
                    removeFromWishlist(product.id);
                    addToast(isAr ? "تمت الإزالة من المفضلة" : "Removed from wishlist", "info");
                  } else {
                    addToWishlist({ productId: product.id, name: product.name, nameAr: product.nameAr, slug: product.slug, priceJod: product.price, image: product.image, brand: product.brand });
                    addToast(isAr ? "تمت الإضافة إلى المفضلة" : "Added to wishlist", "success");
                  }
                }}
                className={`rounded-lg border px-3 py-2.5 ${isWishlisted ? "border-red-300 bg-red-50 text-red-600 dark:border-red-800 dark:bg-red-900/20" : "border-zinc-300 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"}`}
              >
                <svg className="h-5 w-5" fill={isWishlisted ? "currentColor" : "none"} viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
                </svg>
              </button>
            </div>

            <Link
              href={`/${locale}/products/${product.slug}`}
              onClick={onClose}
              className="mt-3 text-center text-sm text-blue-600 hover:underline"
            >
              {isAr ? "عرض التفاصيل الكاملة ←" : "View Full Details →"}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
