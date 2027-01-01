"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
import { formatJod } from "@/lib/utils/format";
import { useCartStore } from "@/store/cart.store";
import { useWishlistStore } from "@/store/wishlist.store";
import { useCompareStore } from "@/store/compare.store";
import { useToastStore } from "@/store/toast.store";
import { useRecentlyViewedStore } from "@/store/recently-viewed.store";
import { catalogApi, type ProductDetailDto } from "@/lib/api/services";

function StarRating({ rating, size = "sm" }: { rating: number; size?: "sm" | "lg" }) {
  const cls = size === "lg" ? "h-5 w-5" : "h-4 w-4";
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <svg key={star} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill={star <= Math.round(rating) ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.5} className={`${cls} ${star <= Math.round(rating) ? "text-yellow-400" : "text-zinc-300 dark:text-zinc-600"}`}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z" />
        </svg>
      ))}
    </div>
  );
}

export default function ProductDetailPage() {
  const { locale, slug } = useParams<{ locale: string; slug: string }>();
  const isAr = locale === "ar";

  const [product, setProduct] = useState<ProductDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState(0);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<"description" | "specs" | "faq">("description");
  const addItem = useCartStore((s) => s.addItem);
  const addToWishlist = useWishlistStore((s) => s.addItem);
  const removeFromWishlist = useWishlistStore((s) => s.removeItem);
  const isInWishlist = useWishlistStore((s) => s.isInWishlist);
  const addToCompare = useCompareStore((s) => s.addId);
  const compareIds = useCompareStore((s) => s.ids);
  const addToast = useToastStore((s) => s.addToast);
  const addRecentlyViewed = useRecentlyViewedStore((s) => s.addItem);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      setError(false);
      catalogApi.get(slug)
        .then((data) => {
          if (!active) return;
          setProduct(data);
          addRecentlyViewed({
            productId: data.id,
            name: data.name,
            nameAr: data.nameAr,
            slug: data.slug,
            priceJod: data.variants[0]?.priceJod ?? 0,
            image: data.mainImageUrl || "",
            brand: data.brand.name,
          });
        })
        .catch(() => {
          if (active) setError(true);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [slug, addRecentlyViewed]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-zinc-300 border-t-blue-600" />
        <p className="mt-4 text-sm text-zinc-500">{isAr ? "جارٍ التحميل..." : "Loading..."}</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{isAr ? "المنتج غير موجود" : "Product Not Found"}</h1>
        <p className="mt-2 text-zinc-500">{isAr ? "لم يتم العثور على هذا المنتج." : "The product you're looking for doesn't exist or the server is unavailable."}</p>
        <Link href={`/${locale}/products`} className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700">
          {isAr ? "تصفح المنتجات" : "Browse Products"}
        </Link>
      </div>
    );
  }

  const variant = product.variants[selectedVariant] ?? product.variants[0];
  const price = variant?.priceJod ?? 0;
  const compareAt = variant?.compareAtPriceJod;
  const totalStock = product.variants.reduce((sum, v) => sum + v.availableQty, 0);
  const wishlisted = isInWishlist(product.id);
  const inCompare = compareIds.includes(product.id);

  const allImages = [
    ...(product.mainImageUrl ? [{ url: product.mainImageUrl, alt: product.name }] : []),
    ...product.images.map((img) => ({ url: img.url, alt: img.altText || product.name })),
  ];

  const handleAddToCart = () => {
    if (!variant) return;
    addItem({
      variantId: variant.id,
      productId: product.id,
      name: isAr ? product.nameAr : product.name,
      sku: variant.sku,
      priceJod: price,
      quantity,
      image: variant.imageUrl || product.mainImageUrl || "",
    });
    addToast(isAr ? "تمت الإضافة للسلة" : "Added to cart", "success");
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const specsEntries = variant?.specs ? Object.entries(variant.specs) : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav className="mb-6 text-sm text-zinc-500 dark:text-zinc-400">
        <Link href={`/${locale}`} className="hover:text-zinc-900 dark:hover:text-zinc-100">{isAr ? "الرئيسية" : "Home"}</Link>
        <span className="mx-2">/</span>
        <Link href={`/${locale}/products`} className="hover:text-zinc-900 dark:hover:text-zinc-100">{isAr ? "المنتجات" : "Products"}</Link>
        <span className="mx-2">/</span>
        <Link href={`/${locale}/products?category=${product.category.slug}`} className="hover:text-zinc-900 dark:hover:text-zinc-100">{isAr ? product.category.nameAr : product.category.name}</Link>
        <span className="mx-2">/</span>
        <span className="text-zinc-900 dark:text-zinc-100">{isAr ? product.nameAr : product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Product Images */}
        <div>
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-800">
            {allImages.length > 0 ? (
              <Image
                src={allImages[selectedImage]?.url || ""}
                alt={allImages[selectedImage]?.alt || ""}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
                unoptimized
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-6xl text-zinc-300">📦</div>
            )}
            {totalStock === 0 && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <span className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white">{isAr ? "نفذت الكمية" : "Out of Stock"}</span>
              </div>
            )}
            {compareAt && (
              <span className="absolute start-4 top-4 rounded-full bg-red-500 px-3 py-1 text-sm font-bold text-white">
                -{Math.round(((compareAt - price) / compareAt) * 100)}%
              </span>
            )}
          </div>
          {allImages.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {allImages.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(i)}
                  className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${selectedImage === i ? "border-blue-500" : "border-transparent"}`}
                >
                  <Image src={img.url} alt={img.alt} fill className="object-cover" unoptimized />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div>
          <div className="flex items-center gap-2">
            <Link href={`/${locale}/products?brand=${product.brand.slug}`} className="text-sm font-medium text-blue-600 hover:underline">{product.brand.name}</Link>
            {totalStock > 0 && totalStock < 5 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                {isAr ? `${totalStock} فقط متبقي` : `Only ${totalStock} left`}
              </span>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-50 sm:text-3xl">
            {isAr ? product.nameAr : product.name}
          </h1>

          {/* Variant selector */}
          {product.variants.length > 1 && (
            <div className="mt-4">
              <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{isAr ? "الخيارات" : "Options"}</label>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.variants.map((v, i) => (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVariant(i)}
                    className={`rounded-lg border px-3 py-2 text-sm transition-colors ${selectedVariant === i ? "border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-900/20 dark:text-blue-300" : "border-zinc-300 text-zinc-700 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-300"}`}
                  >
                    {v.variantLabel || v.sku}
                    <span className="ms-1 text-xs text-zinc-500">{formatJod(v.priceJod)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Price */}
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">{formatJod(price)}</span>
            {compareAt && (
              <>
                <span className="text-lg text-zinc-400 line-through">{formatJod(compareAt)}</span>
                <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-600 dark:bg-red-900/40 dark:text-red-400">
                  {isAr ? "وفّر" : "Save"} {formatJod(compareAt - price)}
                </span>
              </>
            )}
          </div>

          {/* Description */}
          {(product.description || product.descriptionAr) && (
            <p className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {isAr ? product.descriptionAr : product.description}
            </p>
          )}

          {/* Stock status */}
          <div className="mt-4 flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${totalStock > 0 ? "bg-green-500" : "bg-red-500"}`} />
            <span className={`text-sm font-medium ${totalStock > 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
              {totalStock > 0
                ? (isAr ? `متوفر (${variant?.availableQty ?? totalStock} في المخزون)` : `In Stock (${variant?.availableQty ?? totalStock} available)`)
                : (isAr ? "غير متوفر" : "Out of Stock")}
            </span>
          </div>

          {/* Quantity + Add to cart */}
          <div className="mt-6 flex items-center gap-3">
            <div className="flex items-center rounded-lg border border-zinc-300 dark:border-zinc-700">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-3 py-2 text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">-</button>
              <span className="w-10 text-center text-sm font-medium text-zinc-900 dark:text-zinc-100">{quantity}</span>
              <button onClick={() => setQuantity(Math.min(variant?.availableQty || 1, quantity + 1))} className="px-3 py-2 text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">+</button>
            </div>
            <button
              onClick={handleAddToCart}
              disabled={totalStock === 0}
              className="flex-1 rounded-lg bg-blue-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-zinc-400"
            >
              {added ? (isAr ? "✓ تمت الإضافة!" : "✓ Added!") : totalStock === 0 ? (isAr ? "نفذت الكمية" : "Out of Stock") : (isAr ? "أضف إلى السلة" : "Add to Cart")}
            </button>
          </div>

          {/* Wishlist + Compare */}
          <div className="mt-4 flex gap-3">
            <button
              onClick={() => {
                if (wishlisted) {
                  removeFromWishlist(product.id);
                  addToast(isAr ? "تمت الإزالة من المفضلة" : "Removed from wishlist", "info");
                } else {
                  addToWishlist({ productId: product.id, name: product.name, nameAr: product.nameAr, slug: product.slug, priceJod: price, image: product.mainImageUrl || "", brand: product.brand.name });
                  addToast(isAr ? "تمت الإضافة للمفضلة" : "Added to wishlist", "success");
                }
              }}
              className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${wishlisted ? "border-red-200 bg-red-50 text-red-600 dark:border-red-800 dark:bg-red-900/30 dark:text-red-400" : "border-zinc-300 text-zinc-700 hover:border-zinc-500 dark:border-zinc-700 dark:text-zinc-300"}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill={wishlisted ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
              </svg>
              {wishlisted ? (isAr ? "في المفضلة" : "In Wishlist") : (isAr ? "أضف للمفضلة" : "Add to Wishlist")}
            </button>
            <button
              onClick={() => { if (!inCompare) { addToCompare(product.id); addToast(isAr ? "تمت الإضافة للمقارنة" : "Added to compare", "success"); } }}
              className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${inCompare ? "border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-400" : "border-zinc-300 text-zinc-700 hover:border-zinc-500 dark:border-zinc-700 dark:text-zinc-300"}`}
            >
              {inCompare ? (isAr ? "في المقارنة" : "In Compare") : (isAr ? "قارن" : "Compare")}
            </button>
          </div>

          {/* Delivery info */}
          <div className="mt-4 space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
            <div className="flex items-center gap-2">
              <svg className="h-4 w-4 shrink-0 text-zinc-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0H6.375m11.25 0h3.375a1.125 1.125 0 0 0 1.125-1.125v-3.375M3.375 14.25V3.375c0-.621.504-1.125 1.125-1.125h9.75c.621 0 1.125.504 1.125 1.125v11.25" /></svg>
              <span>{isAr ? "توصيل مجاني للطلبات فوق 100 د.أ" : "Free delivery on orders over 100 JOD"}</span>
            </div>
            <div className="flex items-center gap-2">
              <svg className="h-4 w-4 shrink-0 text-zinc-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z" /></svg>
              <span>{isAr ? "الدفع عند الاستلام متاح" : "Cash on delivery available"}</span>
            </div>
          </div>

          {variant && <p className="mt-4 text-xs text-zinc-500"><span className="font-medium">{isAr ? "كود المنتج:" : "SKU:"}</span> {variant.sku}</p>}
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-12 border-t border-zinc-200 pt-8 dark:border-zinc-800">
        <div className="flex gap-1 border-b border-zinc-200 dark:border-zinc-800">
          {(["description", "specs", "faq"] as const).map((tab) => {
            const labels = { description: isAr ? "الوصف" : "Overview", specs: isAr ? "المواصفات" : "Specifications", faq: isAr ? "الأسئلة الشائعة" : "FAQ" };
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`relative px-5 py-3 text-sm font-medium transition-colors ${activeTab === tab ? "text-blue-600 dark:text-blue-400" : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"}`}
              >
                {labels[tab]}
                {activeTab === tab && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-blue-600 dark:bg-blue-400" />}
              </button>
            );
          })}
        </div>

        <div className="py-6">
          {activeTab === "description" && (
            <p className="max-w-3xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {isAr ? product.descriptionAr : product.description}
            </p>
          )}

          {activeTab === "specs" && specsEntries.length > 0 && (
            <dl className="max-w-xl divide-y divide-zinc-200 dark:divide-zinc-800">
              {specsEntries.map(([key, value]) => (
                <div key={key} className="flex justify-between py-3 text-sm">
                  <dt className="text-zinc-500 dark:text-zinc-400">{key}</dt>
                  <dd className="font-medium text-zinc-900 dark:text-zinc-100">{String(value)}</dd>
                </div>
              ))}
            </dl>
          )}

          {activeTab === "faq" && (
            <div className="max-w-3xl space-y-4">
              {[
                { q: isAr ? "ما هي مدة الضمان؟" : "What is the warranty period?", a: isAr ? "جميع المنتجات تأتي مع ضمان المصنع." : "All products come with manufacturer warranty." },
                { q: isAr ? "هل يوجد توصيل لجميع مناطق الأردن؟" : "Do you deliver to all areas in Jordan?", a: isAr ? "نعم، نوصل لجميع مناطق الأردن. التوصيل مجاني للطلبات فوق 100 دينار." : "Yes, we deliver to all areas in Jordan. Delivery is free for orders above 100 JOD." },
                { q: isAr ? "هل يمكنني إرجاع المنتج؟" : "Can I return this product?", a: isAr ? "نعم، يمكنك الإرجاع خلال 7 أيام من الاستلام." : "Yes, you can return within 7 days of delivery." },
              ].map((faq, i) => (
                <details key={i} className="group rounded-lg border border-zinc-200 dark:border-zinc-800">
                  <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {faq.q}
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4 text-zinc-500 transition-transform group-open:rotate-180"><path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" /></svg>
                  </summary>
                  <p className="px-4 pb-3 text-sm text-zinc-600 dark:text-zinc-400">{faq.a}</p>
                </details>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
