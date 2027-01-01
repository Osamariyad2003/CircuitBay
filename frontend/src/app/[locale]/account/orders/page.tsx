"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, ordersApi } from "@/lib/api/services";
import { useAuthStore } from "@/store/auth.store";
import { formatJod } from "@/lib/utils/format";

interface OrderSummary {
  id: number;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalJod: number;
  itemCount: number;
  createdAt: string;
}

const statusStyles: Record<string, string> = {
  delivered: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  shipped: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  packed: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  processing: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  confirmed: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  pending: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400",
  cancelled: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  refunded: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
};

const statusLabels: Record<string, { en: string; ar: string }> = {
  delivered: { en: "Delivered", ar: "تم التوصيل" },
  shipped: { en: "Shipped", ar: "في الطريق" },
  packed: { en: "Packed", ar: "تم التجهيز" },
  processing: { en: "Processing", ar: "قيد المعالجة" },
  confirmed: { en: "Confirmed", ar: "تم التأكيد" },
  pending: { en: "Pending", ar: "في الانتظار" },
  cancelled: { en: "Cancelled", ar: "ملغي" },
  refunded: { en: "Refunded", ar: "مسترد" },
};

export default function OrdersPage() {
  const { locale } = useParams<{ locale: string }>();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const authLoading = useAuthStore((s) => s.loading);
  const isAr = locale === "ar";
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push(`/${locale}/auth/login?redirect=account/orders`);
      return;
    }
    ordersApi.list()
      .then((data) => { setOrders(data); setLoading(false); })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          router.push(`/${locale}/auth/login?redirect=account/orders`);
        } else {
          setError(isAr ? "فشل تحميل الطلبات" : "Failed to load orders");
          setLoading(false);
        }
      });
  }, [user, authLoading, locale, router, isAr]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <nav className="mb-4 text-sm text-zinc-500">
        <Link href={`/${locale}/account`} className="hover:text-zinc-900 dark:hover:text-zinc-100">
          {isAr ? "حسابي" : "My Account"}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-zinc-900 dark:text-zinc-100">{isAr ? "طلباتي" : "My Orders"}</span>
      </nav>

      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
        {isAr ? "طلباتي" : "My Orders"}
      </h1>

      {loading ? (
        <div className="mt-6 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
              <div className="flex justify-between">
                <div className="space-y-2">
                  <div className="h-4 w-32 rounded bg-zinc-200 dark:bg-zinc-700" />
                  <div className="h-3 w-20 rounded bg-zinc-200 dark:bg-zinc-700" />
                </div>
                <div className="h-6 w-20 rounded-full bg-zinc-200 dark:bg-zinc-700" />
              </div>
              <div className="mt-3 flex justify-between">
                <div className="h-3 w-16 rounded bg-zinc-200 dark:bg-zinc-700" />
                <div className="h-4 w-24 rounded bg-zinc-200 dark:bg-zinc-700" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="mt-8 text-center">
          <p className="text-zinc-500 dark:text-zinc-400">{error}</p>
          <button
            onClick={() => { setError(""); setLoading(true); ordersApi.list().then(setOrders).catch(() => setError(isAr ? "فشل تحميل الطلبات" : "Failed to load orders")).finally(() => setLoading(false)); }}
            className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            {isAr ? "إعادة المحاولة" : "Retry"}
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
            <svg className="h-8 w-8 text-zinc-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
            </svg>
          </div>
          <p className="mt-4 text-sm font-medium text-zinc-900 dark:text-zinc-100">
            {isAr ? "لا توجد طلبات بعد" : "No orders yet"}
          </p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {isAr ? "ابدأ التسوق واطلب منتجاتك المفضلة" : "Start shopping and place your first order"}
          </p>
          <Link
            href={`/${locale}/products`}
            className="mt-4 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            {isAr ? "تسوق الآن" : "Browse Products"}
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((order) => {
            const statusKey = order.status.toLowerCase();
            return (
              <Link
                key={order.id}
                href={`/${locale}/account/orders/${order.id}`}
                className="block rounded-xl border border-zinc-200 p-5 transition-colors hover:border-blue-300 dark:border-zinc-800 dark:hover:border-blue-700"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{order.orderNumber}</p>
                    <p className="text-xs text-zinc-500">{new Date(order.createdAt).toLocaleDateString(isAr ? "ar-JO" : "en-US", { year: "numeric", month: "short", day: "numeric" })}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles[statusKey] || statusStyles.pending}`}>
                    {statusLabels[statusKey]?.[isAr ? "ar" : "en"] || order.status}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="text-zinc-500 dark:text-zinc-400">
                    {isAr ? `${order.itemCount} منتجات` : `${order.itemCount} item${order.itemCount !== 1 ? "s" : ""}`}
                  </span>
                  <span className="font-bold text-zinc-900 dark:text-zinc-50">{formatJod(order.totalJod)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
