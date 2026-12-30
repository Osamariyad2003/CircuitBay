"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { useCompareStore } from "@/store/compare.store";
import { formatJod } from "@/lib/utils/format";

const productData: Record<number, { name: string; nameAr: string; slug: string; brand: string; price: number; image: string; specs: { key: string; value: string }[] }> = {
  1: { name: "RTX 4070 Super", nameAr: "RTX 4070 سوبر", slug: "rtx-4070-super", brand: "NVIDIA", price: 450, image: "🎮", specs: [{ key: "CUDA Cores", value: "7168" }, { key: "Memory", value: "12GB GDDR6X" }, { key: "TDP", value: "220W" }, { key: "Clock", value: "2475 MHz" }] },
  2: { name: "Ryzen 7 7800X3D", nameAr: "Ryzen 7 7800X3D", slug: "ryzen-7-7800x3d", brand: "AMD", price: 320, image: "⚡", specs: [{ key: "Cores", value: "8" }, { key: "Threads", value: "16" }, { key: "TDP", value: "120W" }, { key: "Clock", value: "5.0 GHz" }] },
  3: { name: "Dell UltraSharp 27\" 4K", nameAr: "Dell UltraSharp 27\" 4K", slug: "dell-ultrasharp-27-4k", brand: "Dell", price: 380, image: "🖥️", specs: [{ key: "Resolution", value: "3840x2160" }, { key: "Panel", value: "IPS" }, { key: "Refresh", value: "60Hz" }, { key: "Size", value: "27\"" }] },
  4: { name: "Corsair K70 RGB", nameAr: "Corsair K70 RGB", slug: "corsair-k70-rgb", brand: "Corsair", price: 95, image: "⌨️", specs: [{ key: "Switch", value: "Cherry MX" }, { key: "Layout", value: "Full" }, { key: "Backlight", value: "RGB" }, { key: "Connectivity", value: "USB" }] },
};

export default function ComparePage() {
  const { locale } = useParams<{ locale: string }>();
  const isAr = locale === "ar";
  const { ids, addId, removeId, clearAll } = useCompareStore();

  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("demo") === "1" && ids.length === 0) {
      [1, 2, 3, 4].forEach((id) => addId(id));
    }
  }, []);

  const products = ids.map((id) => productData[id]).filter(Boolean);

  if (products.length === 0) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-24 text-center">
        <span className="text-6xl">⚖️</span>
        <h1 className="mt-4 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "لا توجد منتجات للمقارنة" : "No products to compare"}
        </h1>
        <p className="mt-2 text-zinc-500">
          {isAr ? "أضف منتجات من صفحة المنتجات للمقارنة" : "Add products from the products page to compare"}
        </p>
        <Link href={`/${locale}/products`} className="mt-6 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700">
          {isAr ? "تصفح المنتجات" : "Browse Products"}
        </Link>
      </div>
    );
  }

  const allSpecKeys = [...new Set(products.flatMap((p) => p.specs.map((s) => s.key)))];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "مقارنة المنتجات" : "Compare Products"}
        </h1>
        <button onClick={clearAll} className="text-sm text-red-500 hover:text-red-700">
          {isAr ? "مسح الكل" : "Clear All"}
        </button>
      </div>

      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[600px]">
          <thead>
            <tr>
              <th className="w-40 p-4 text-start text-sm font-medium text-zinc-500"></th>
              {products.map((p, i) => (
                <th key={ids[i]} className="p-4 text-center">
                  <button onClick={() => removeId(ids[i])} className="mb-2 text-xs text-red-500 hover:text-red-700">✕ {isAr ? "إزالة" : "Remove"}</button>
                  <div className="flex flex-col items-center">
                    <span className="text-4xl">{p.image}</span>
                    <Link href={`/${locale}/products/${p.slug}`} className="mt-2 text-sm font-semibold text-zinc-900 hover:text-blue-600 dark:text-zinc-100">
                      {isAr ? p.nameAr : p.name}
                    </Link>
                    <p className="text-xs text-zinc-500">{p.brand}</p>
                    <p className="mt-1 text-lg font-bold text-blue-600">{formatJod(p.price)}</p>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {allSpecKeys.map((key) => (
              <tr key={key}>
                <td className="p-4 text-sm font-medium text-zinc-500 dark:text-zinc-400">{key}</td>
                {products.map((p, i) => {
                  const spec = p.specs.find((s) => s.key === key);
                  return (
                    <td key={ids[i]} className="p-4 text-center text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {spec?.value ?? "—"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
