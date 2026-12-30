"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { useCartStore } from "@/store/cart.store";
import { useAuthStore } from "@/store/auth.store";
import { formatJod } from "@/lib/utils/format";

export default function CartPage() {
  const { locale } = useParams<{ locale: string }>();
  const isAr = locale === "ar";
  const { items, addItem, removeItem, updateQuantity, subtotalJod, totalItems, syncWithServer, syncing } = useCartStore();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("demo") === "1" && items.length === 0) {
      addItem({
        variantId: 219,
        productId: 219,
        name: "DeepCool AK400 Digital SE CPU Air Cooler - White",
        sku: "CC-DC-AK400-W",
        priceJod: 45,
        image: "https://image.citycenter.jo/cachewebp/catalog/002025/122025/ee5122025-550x400.webp",
        quantity: 1,
      });
      addItem({
        variantId: 222,
        productId: 222,
        name: "DeepCool LD360 360mm LCD Liquid Cooler - White",
        sku: "CC-DC-LD360-W",
        priceJod: 99,
        image: "https://image.citycenter.jo/cachewebp/catalog/002026/42026/D21820265-550x400.webp",
        quantity: 1,
      });
      return;
    }
    if (user && items.length > 0) {
      syncWithServer();
    }
  }, [user]);

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6 lg:px-8">
        <span className="text-6xl">🛒</span>
        <h1 className="mt-4 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "سلة التسوق فارغة" : "Your cart is empty"}
        </h1>
        <p className="mt-2 text-zinc-500 dark:text-zinc-400">
          {isAr ? "أضف بعض المنتجات للبدء" : "Add some products to get started"}
        </p>
        <Link
          href={`/${locale}/products`}
          className="mt-6 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
        >
          {isAr ? "تصفح المنتجات" : "Browse Products"}
        </Link>
      </div>
    );
  }

  const subtotal = subtotalJod();
  const shipping = subtotal >= 100 ? 0 : 3.5;
  const total = subtotal + shipping;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
        {isAr ? "سلة التسوق" : "Shopping Cart"} ({totalItems()})
      </h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Cart items */}
        <div className="lg:col-span-2">
          <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {items.map((item) => (
              <div key={item.variantId} className="flex gap-4 p-4">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800">
                  {item.image || item.imageUrl ? (
                    <Image
                      src={(item.image || item.imageUrl)!}
                      alt={item.name}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-3xl">📦</div>
                  )}
                </div>
                <div className="flex flex-1 flex-col">
                  <div className="flex justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{item.name}</h3>
                      <p className="text-xs text-zinc-500">SKU: {item.sku}</p>
                    </div>
                    <span className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                      {formatJod(item.priceJod * item.quantity)}
                    </span>
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <div className="flex items-center rounded-md border border-zinc-300 dark:border-zinc-700">
                      <button onClick={() => updateQuantity(item.variantId, Math.max(1, item.quantity - 1))} className="px-2 py-1 text-xs text-zinc-600 dark:text-zinc-400">-</button>
                      <span className="w-8 text-center text-xs font-medium text-zinc-900 dark:text-zinc-100">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.variantId, item.quantity + 1)} className="px-2 py-1 text-xs text-zinc-600 dark:text-zinc-400">+</button>
                    </div>
                    <button
                      onClick={() => removeItem(item.variantId)}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      {isAr ? "إزالة" : "Remove"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Order summary */}
        <div>
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              {isAr ? "ملخص الطلب" : "Order Summary"}
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-zinc-600 dark:text-zinc-400">{isAr ? "المجموع الفرعي" : "Subtotal"}</dt>
                <dd className="font-medium text-zinc-900 dark:text-zinc-100">{formatJod(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-600 dark:text-zinc-400">{isAr ? "الشحن" : "Shipping"}</dt>
                <dd className="font-medium text-zinc-900 dark:text-zinc-100">
                  {shipping === 0 ? (isAr ? "مجاني" : "Free") : formatJod(shipping)}
                </dd>
              </div>
              <div className="border-t border-zinc-200 pt-3 dark:border-zinc-700">
                <div className="flex justify-between">
                  <dt className="font-semibold text-zinc-900 dark:text-zinc-50">{isAr ? "الإجمالي" : "Total"}</dt>
                  <dd className="text-lg font-bold text-zinc-900 dark:text-zinc-50">{formatJod(total)}</dd>
                </div>
              </div>
            </dl>
            {syncing && (
              <p className="mt-3 text-center text-xs text-blue-500">{isAr ? "جارٍ تحديث الأسعار..." : "Syncing prices..."}</p>
            )}
            <Link
              href={`/${locale}/checkout`}
              className="mt-6 block w-full rounded-lg bg-blue-600 py-3 text-center text-sm font-semibold text-white hover:bg-blue-700"
            >
              {isAr ? "متابعة الدفع" : "Proceed to Checkout"}
            </Link>
            {shipping > 0 && (
              <p className="mt-3 text-center text-xs text-zinc-500">
                {isAr ? "أضف المزيد للحصول على شحن مجاني (100+ دينار)" : "Add more for free shipping (100+ JOD)"}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
