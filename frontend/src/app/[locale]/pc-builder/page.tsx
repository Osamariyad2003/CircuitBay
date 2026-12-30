"use client";

import Image from "next/image";
import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
import { products as fallbackProducts } from "@/lib/data/products";
import { formatJod } from "@/lib/utils/format";
import { useCartStore } from "@/store/cart.store";
import { PcPreview3D } from "@/components/pc-builder/pc-preview-3d";

interface BuilderProduct {
  id: number;
  name: string;
  nameAr: string;
  price: number;
  image: string;
  slug: string;
  category: string;
  categoryName?: string;
  // Only the built-in fallback catalog has these; the product list API does not map them
  shortSpec?: string;
  shortSpecAr?: string;
  rating?: number;
  reviewCount?: number;
  stock?: number;
}

interface SlotDef {
  key: string;
  label: string;
  labelAr: string;
  placeholder: string;
  placeholderAr: string;
  filter: (p: BuilderProduct) => boolean;
}

const slotDefs: SlotDef[] = [
  {
    key: "cpu", label: "Processor", labelAr: "المعالج",
    placeholder: "Select a processor", placeholderAr: "اختر معالج",
    filter: (p) =>
      p.category === "cpus" ||
      p.category === "processors" ||
      (/processor|cpu/i.test(p.categoryName ?? "") && !/cooler/i.test(p.categoryName ?? "")) ||
      (p.category === "components" && /cpu|processor|ryzen|core i[3579]|ultra/i.test(p.name) && !/cooler|laptop|desktop|gaming pc/i.test(p.name)),
  },
  {
    key: "gpu", label: "Graphics Card", labelAr: "كرت الشاشة",
    placeholder: "Select a graphics card", placeholderAr: "اختر كرت شاشة",
    filter: (p) =>
      p.category === "gpus" ||
      p.category === "graphics-cards" ||
      /graphics card|gpu/i.test(p.categoryName ?? "") ||
      (p.category === "components" && /geforce|radeon|rtx\s?\d{4}|rx\s?\d{4}/i.test(p.name)),
  },
  {
    key: "mobo", label: "Motherboard", labelAr: "اللوحة الأم",
    placeholder: "Select a motherboard", placeholderAr: "اختر لوحة أم",
    filter: (p) =>
      p.category === "motherboards" ||
      /motherboard/i.test(p.categoryName ?? "") ||
      (p.category === "components" && /motherboard|b760|z790|x670|b650|b850|z890/i.test(p.name)),
  },
  {
    key: "ram", label: "Memory (RAM)", labelAr: "الذاكرة",
    placeholder: "Select memory", placeholderAr: "اختر ذاكرة",
    filter: (p) =>
      p.category === "ram" ||
      p.category === "memory" ||
      /memory|ram/i.test(p.categoryName ?? "") ||
      (p.category === "components" && /\bddr[45]\b|fury|vengeance/i.test(p.name) && !/motherboard|b760|b650/i.test(p.name)),
  },
  {
    key: "storage", label: "Storage", labelAr: "التخزين",
    placeholder: "Select storage", placeholderAr: "اختر وحدة تخزين",
    filter: (p) =>
      p.category === "storage" ||
      p.category === "ssd" ||
      p.category === "hdd" ||
      /storage|ssd|hdd|nvme/i.test(p.categoryName ?? ""),
  },
  {
    key: "psu", label: "Power Supply", labelAr: "مزود الطاقة",
    placeholder: "Select a power supply", placeholderAr: "اختر مزود طاقة",
    filter: (p) =>
      p.category === "power-supplies" ||
      p.category === "psu" ||
      /power supply|psu/i.test(p.categoryName ?? "") ||
      (p.category === "components" && /\bpsu\b|power supply/i.test(p.name)),
  },
  {
    key: "case", label: "Case", labelAr: "الصندوق",
    placeholder: "Select a case", placeholderAr: "اختر صندوق",
    filter: (p) =>
      p.category === "cases" ||
      p.category === "pc-cases" ||
      /\bcase/i.test(p.categoryName ?? "") ||
      (p.category === "components" && /\bcase\b|chassis/i.test(p.name)),
  },
  {
    key: "cooler", label: "CPU Cooler", labelAr: "مبرد المعالج",
    placeholder: "Select a cooler", placeholderAr: "اختر مبرد",
    filter: (p) =>
      p.category === "cpu-coolers" ||
      p.category === "coolers" ||
      /cooler/i.test(p.categoryName ?? "") ||
      (p.category === "components" && /cooler|cpu cooler|pa120|assassin|aio|radiator/i.test(p.name)),
  },
  {
    key: "monitor", label: "Monitor", labelAr: "الشاشة",
    placeholder: "Select a monitor", placeholderAr: "اختر شاشة",
    filter: (p) =>
      p.category === "monitors" ||
      /monitor/i.test(p.categoryName ?? ""),
  },
  {
    key: "keyboard", label: "Keyboard", labelAr: "لوحة المفاتيح",
    placeholder: "Select a keyboard", placeholderAr: "اختر لوحة مفاتيح",
    filter: (p) =>
      p.category === "keyboards" ||
      /keyboard/i.test(p.categoryName ?? "") ||
      /keyboard/i.test(p.name),
  },
  {
    key: "mouse", label: "Mouse", labelAr: "الفأرة",
    placeholder: "Select a mouse", placeholderAr: "اختر فأرة",
    filter: (p) =>
      p.category === "mice" ||
      p.category === "mouse" ||
      /\bmouse\b/i.test(p.categoryName ?? "") ||
      (/\bmouse\b/i.test(p.name) && !/pad|mat/i.test(p.name)),
  },
];

const slotIcons: Record<string, React.ReactNode> = {
  cpu: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 0 0 2.25-2.25V6.75a2.25 2.25 0 0 0-2.25-2.25H6.75A2.25 2.25 0 0 0 4.5 6.75v10.5a2.25 2.25 0 0 0 2.25 2.25Zm.75-12h9v9h-9v-9Z" /></svg>,
  gpu: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 7.125C2.25 6.504 2.754 6 3.375 6h6c.621 0 1.125.504 1.125 1.125v3.75c0 .621-.504 1.125-1.125 1.125h-6a1.125 1.125 0 0 1-1.125-1.125v-3.75ZM14.25 8.625c0-.621.504-1.125 1.125-1.125h5.25c.621 0 1.125.504 1.125 1.125v8.25c0 .621-.504 1.125-1.125 1.125h-5.25a1.125 1.125 0 0 1-1.125-1.125v-8.25Z" /></svg>,
  mobo: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25A2.25 2.25 0 0 1 5.25 3h13.5A2.25 2.25 0 0 1 21 5.25Z" /></svg>,
  ram: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 6.878V6a2.25 2.25 0 0 1 2.25-2.25h7.5A2.25 2.25 0 0 1 18 6v.878m-12 0c.235-.083.487-.128.75-.128h10.5c.263 0 .515.045.75.128m-12 0A2.25 2.25 0 0 0 4.5 9v.878m13.5-3A2.25 2.25 0 0 1 19.5 9v.878m0 0a2.246 2.246 0 0 0-.75-.128H5.25c-.263 0-.515.045-.75.128m15 0A2.25 2.25 0 0 1 21 12v6a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 18v-6c0-1.244 1.007-2.25 2.25-2.25h13.5A2.25 2.25 0 0 1 21 12Z" /></svg>,
  storage: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" /></svg>,
  psu: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z" /></svg>,
  case: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M5.25 14.25h13.5m-13.5 0a3 3 0 0 1-3-3m3 3a3 3 0 1 0 0 6h13.5a3 3 0 1 0 0-6m-16.5-3a3 3 0 0 1 3-3h13.5a3 3 0 0 1 3 3m-19.5 0a4.5 4.5 0 0 1 .9-2.7L5.737 5.1a3.375 3.375 0 0 1 2.7-1.35h7.126c1.062 0 2.062.5 2.7 1.35l2.587 3.45a4.5 4.5 0 0 1 .9 2.7m0 0a3 3 0 0 1-3 3m0 3h.008v.008h-.008v-.008Zm0-6h.008v.008h-.008v-.008Z" /></svg>,
  cooler: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" /></svg>,
  monitor: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25A2.25 2.25 0 0 1 5.25 3h13.5A2.25 2.25 0 0 1 21 5.25Z" /></svg>,
  keyboard: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 7.5h16.5A1.5 1.5 0 0 1 21.75 9v6a1.5 1.5 0 0 1-1.5 1.5H3.75A1.5 1.5 0 0 1 2.25 15V9a1.5 1.5 0 0 1 1.5-1.5ZM6 10.5h.008v.008H6V10.5Zm3 0h.008v.008H9V10.5Zm3 0h.008v.008H12V10.5Zm3 0h.008v.008H15V10.5Zm3 0h.008v.008H18V10.5ZM7.5 13.5h9" /></svg>,
  mouse: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3a5.25 5.25 0 0 0-5.25 5.25v7.5a5.25 5.25 0 0 0 10.5 0v-7.5A5.25 5.25 0 0 0 12 3Zm0 0v5.25" /></svg>,
};

type SelectedPart = { id: number; name: string; nameAr: string; price: number; image: string; slug: string };

export default function PcBuilderPage() {
  const { locale } = useParams<{ locale: string }>();
  const isAr = locale === "ar";
  const addItem = useCartStore((s) => s.addItem);
  const [selected, setSelected] = useState<Record<string, SelectedPart | null>>({});
  const [openSlot, setOpenSlot] = useState<string | null>(null);
  const [products, setProducts] = useState<BuilderProduct[]>(() =>
    fallbackProducts.map((p) => ({
      id: p.id,
      name: p.name,
      nameAr: p.nameAr,
      price: p.price,
      image: p.image,
      slug: p.slug,
      category: p.category,
      shortSpec: p.shortSpec,
      shortSpecAr: p.shortSpecAr,
      rating: p.rating,
      reviewCount: p.reviewCount,
      stock: p.stock,
    }))
  );

  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
    let cancelled = false;
    fetch(`${apiBase}/products?pageSize=250`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.items?.length) return;
        const mapped: BuilderProduct[] = data.items.map(
          (item: {
            id: number;
            name: string;
            nameAr?: string;
            minPrice?: number;
            mainImageUrl?: string;
            slug: string;
            categorySlug?: string;
            categoryName?: string;
          }) => ({
            id: item.id,
            name: item.name,
            nameAr: item.nameAr || item.name,
            price: item.minPrice ?? 0,
            image: item.mainImageUrl || "",
            slug: item.slug,
            category: item.categorySlug || "",
            categoryName: item.categoryName || "",
          })
        );
        setProducts(mapped);
        if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("demo") === "1") {
          const filled: Record<string, SelectedPart | null> = {};
          slotDefs.forEach((slot) => {
            const match = mapped.find(slot.filter);
            if (match) {
              filled[slot.key] = {
                id: match.id,
                name: match.name,
                nameAr: match.nameAr,
                price: match.price,
                image: match.image,
                slug: match.slug,
              };
            }
          });
          setSelected(filled);
        }
      })
      .catch(() => {
        // keep fallbackProducts
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const total = Object.values(selected).reduce((sum, part) => sum + (part?.price ?? 0), 0);
  const filledCount = Object.values(selected).filter(Boolean).length;
  const selectedSlots = Object.fromEntries(
    slotDefs.map((slot) => [slot.key, Boolean(selected[slot.key])])
  );

  const handleAddAllToCart = () => {
    Object.values(selected).forEach((part) => {
      if (part) {
        addItem({ variantId: part.id, productId: part.id, name: part.name, sku: "", priceJod: part.price, image: part.image, quantity: 1 });
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "أداة تجميع الكمبيوتر" : "PC Builder"}
        </h1>
        <p className="mt-2 text-zinc-500 dark:text-zinc-400">
          {isAr ? "اختر القطع المتوافقة وابنِ جهازك المثالي" : "Pick compatible parts and build your dream rig"}
        </p>
      </div>

      <PcPreview3D selectedSlots={selectedSlots} isAr={isAr} />

      <div className="mt-8 space-y-3">
        {slotDefs.map((slot) => {
          const part = selected[slot.key];
          const availableParts = products.filter(slot.filter);
          const isOpen = openSlot === slot.key;

          return (
            <div key={slot.key} className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
              <button
                onClick={() => setOpenSlot(isOpen ? null : slot.key)}
                className="flex w-full items-center gap-4 p-4 text-start transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                  {slotIcons[slot.key]}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {isAr ? slot.labelAr : slot.label}
                  </p>
                  {part ? (
                    <p className="truncate text-xs text-blue-600 dark:text-blue-400">{isAr ? part.nameAr : part.name}</p>
                  ) : (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {isAr ? slot.placeholderAr : slot.placeholder}
                    </p>
                  )}
                </div>
                {part && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{formatJod(part.price)}</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); setSelected((s) => ({ ...s, [slot.key]: null })); }}
                      className="rounded p-1 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-600 dark:hover:bg-zinc-700"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                )}
                <svg className={`h-5 w-5 shrink-0 text-zinc-400 transition-transform ${isOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                </svg>
              </button>

              {isOpen && availableParts.length > 0 && (
                <div className="border-t border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
                  <div className="space-y-2">
                    {availableParts.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => { setSelected((s) => ({ ...s, [slot.key]: { id: p.id, name: p.name, nameAr: p.nameAr, price: p.price, image: p.image, slug: p.slug } })); setOpenSlot(null); }}
                        className={`flex w-full items-center gap-3 rounded-lg border p-3 text-start transition-colors ${part?.id === p.id ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20" : "border-zinc-200 bg-white hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-800 dark:hover:border-zinc-500"}`}
                      >
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded bg-white dark:bg-zinc-700">
                          <Image src={p.image} alt={p.name} fill className="object-contain p-1" unoptimized />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            {isAr ? p.nameAr : p.name}
                          </p>
                          {p.shortSpec && (
                            <p className="truncate text-xs text-zinc-500">{isAr ? p.shortSpecAr : p.shortSpec}</p>
                          )}
                          <div className="mt-0.5 flex items-center gap-1">
                            {p.rating !== undefined && (
                              <>
                                <span className="text-xs text-yellow-500">{"★".repeat(Math.floor(p.rating))}</span>
                                <span className="text-xs text-zinc-400">({p.reviewCount})</span>
                              </>
                            )}
                            {p.stock !== undefined && p.stock <= 5 && p.stock > 0 && (
                              <span className="text-xs text-orange-500">{isAr ? `متبقي ${p.stock}` : `Only ${p.stock} left`}</span>
                            )}
                            {p.stock === 0 && (
                              <span className="text-xs text-red-500">{isAr ? "نفد" : "Out of stock"}</span>
                            )}
                          </div>
                        </div>
                        <span className="shrink-0 text-sm font-bold text-zinc-900 dark:text-zinc-100">{formatJod(p.price)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {isOpen && availableParts.length === 0 && (
                <div className="border-t border-zinc-200 p-6 text-center dark:border-zinc-800">
                  <p className="text-sm text-zinc-500">
                    {isAr ? "لا توجد قطع متاحة حالياً" : "No parts available yet"}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected parts summary */}
      {filledCount > 0 && (
        <div className="mt-6 rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {isAr ? "القطع المختارة" : "Selected parts"}
          </h2>
          <div className="mt-3 space-y-2">
            {slotDefs.map((slot) => {
              const part = selected[slot.key];
              if (!part) return null;
              return (
                <div key={slot.key} className="flex items-center gap-3 text-sm">
                  <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded bg-white dark:bg-zinc-800">
                    <Image src={part.image} alt={part.name} fill className="object-contain p-0.5" unoptimized />
                  </div>
                  <span className="flex-1 truncate text-zinc-700 dark:text-zinc-300">{isAr ? part.nameAr : part.name}</span>
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">{formatJod(part.price)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Sticky summary bar */}
      <div className="sticky bottom-4 mt-6 rounded-lg border border-zinc-200 bg-white p-4 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {isAr ? `${filledCount} من ${slotDefs.length} قطع محددة` : `${filledCount} of ${slotDefs.length} parts selected`}
            </p>
            <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{formatJod(total)}</p>
          </div>
          <div className="flex gap-2">
            {filledCount > 0 && (
              <button
                onClick={() => setSelected({})}
                className="rounded-md border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {isAr ? "مسح الكل" : "Clear"}
              </button>
            )}
            <button
              disabled={filledCount === 0}
              onClick={handleAddAllToCart}
              className="rounded-md bg-zinc-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-400 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
            >
              {isAr ? "أضف الكل إلى السلة" : "Add all to cart"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
