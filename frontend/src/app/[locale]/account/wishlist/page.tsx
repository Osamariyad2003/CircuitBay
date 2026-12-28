"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useWishlistStore } from "@/store/wishlist.store";
import { useCartStore } from "@/store/cart.store";
import { useToastStore } from "@/store/toast.store";
import { formatJod } from "@/lib/utils/format";

export default function WishlistPage() {
  const { locale } = useParams<{ locale: string }>();
  const isAr = locale === "ar";
  const { items, removeItem } = useWishlistStore();
  const addToCart = useCartStore((s) => s.addItem);
  const addToast = useToastStore((s) => s.addToast);

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-24 text-center">
        <span className="text-6xl">❤️</span>
        <h1 className="mt-4 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "قائمة المفضلة فارغة" : "Your wishlist is empty"}
        </h1>
        <p className="mt-2 text-zinc-500">
          {isAr ? "أضف منتجات لحفظها لاحقاً" : "Save products for later"}
        </p>
        <Link href={`/${locale}/products`} className="mt-6 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700">
          {isAr ? "تصفح المنتجات" : "Browse Products"}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
        {isAr ? "المفضلة" : "Wishlist"} ({items.length})
      </h1>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <div key={item.productId} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <Link href={`/${locale}/products/${item.slug}`}>
              <div className="flex h-32 items-center justify-center rounded-lg bg-zinc-100 text-4xl dark:bg-zinc-800">
                {item.image}
              </div>
            </Link>
            <div className="mt-3">
              <p className="text-xs text-zinc-500">{item.brand}</p>
              <Link href={`/${locale}/products/${item.slug}`} className="mt-1 block text-sm font-semibold text-zinc-900 hover:text-blue-600 dark:text-zinc-100">
                {isAr ? item.nameAr : item.name}
              </Link>
              <p className="mt-2 text-lg font-bold text-zinc-900 dark:text-zinc-50">{formatJod(item.priceJod)}</p>
            </div>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => {
                  addToCart({ variantId: item.productId, productId: item.productId, name: isAr ? item.nameAr : item.name, sku: `SKU-${item.productId}`, priceJod: item.priceJod, quantity: 1 });
                  addToast(isAr ? "تمت الإضافة إلى السلة" : "Added to cart");
                }}
                className="flex-1 rounded-lg bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                {isAr ? "أضف إلى السلة" : "Add to Cart"}
              </button>
              <button
                onClick={() => { removeItem(item.productId); addToast(isAr ? "تمت الإزالة من المفضلة" : "Removed from wishlist", "info"); }}
                className="rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
