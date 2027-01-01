"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, ordersApi, type OrderDetailPayload } from "@/lib/api/services";
import { useAuthStore } from "@/store/auth.store";
import { formatJod } from "@/lib/utils/format";

const statusColors: Record<string, string> = {
  pending: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  confirmed: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  packed: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  shipped: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  delivered: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  cancelled: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  refunded: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
};

export default function OrderDetailPage() {
  const { locale, id } = useParams<{ locale: string; id: string }>();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const authLoading = useAuthStore((s) => s.loading);
  const isAr = locale === "ar";
  const [order, setOrder] = useState<OrderDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push(`/${locale}/auth/login?redirect=account/orders/${id}`);
      return;
    }

    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      const timer = setTimeout(() => {
        setError(isAr ? "رقم الطلب غير صالح" : "Invalid order ID");
        setLoading(false);
      }, 0);
      return () => clearTimeout(timer);
    }

    let active = true;
    ordersApi
      .get(numericId)
      .then((res) => {
        if (!active) return;
        setOrder(res);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          router.push(`/${locale}/auth/login?redirect=account/orders/${id}`);
          return;
        }
        setError(err instanceof Error ? err.message : isAr ? "فشل تحميل تفاصيل الطلب" : "Failed to load order details");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, locale, user, authLoading, router, isAr]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-zinc-300 border-t-blue-600" />
        <p className="mt-4 text-sm text-zinc-500">{isAr ? "جارٍ تحميل الطلب..." : "Loading order..."}</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-sm text-red-600 dark:text-red-400">{error ?? (isAr ? "الطلب غير موجود" : "Order not found")}</p>
        <Link href={`/${locale}/account/orders`} className="mt-4 inline-block text-sm font-medium text-blue-600 hover:underline">
          ← {isAr ? "العودة للطلبات" : "Back to Orders"}
        </Link>
      </div>
    );
  }

  const statusKey = order.status.toLowerCase();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href={`/${locale}/account/orders`} className="text-sm text-blue-600 hover:underline">
            ← {isAr ? "العودة للطلبات" : "Back to Orders"}
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            {isAr ? "طلب" : "Order"} #{order.orderNumber}
          </h1>
          <p className="text-sm text-zinc-500">
            {isAr ? "تاريخ الطلب:" : "Placed on"} {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${statusColors[statusKey] ?? statusColors.pending}`}>
          {order.status}
        </span>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
          <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">{isAr ? "المنتجات" : "Items"}</h2>
          <ul className="mt-4 divide-y divide-zinc-200 dark:divide-zinc-800">
            {order.items.map((item) => (
              <li key={`${item.variantId}-${item.sku}`} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{item.productName}</p>
                  <p className="text-xs text-zinc-500">
                    {item.sku} · x{item.quantity} · {formatJod(item.unitPriceJod)}
                  </p>
                </div>
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {formatJod(item.lineTotalJod)}
                </span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1 border-t border-zinc-200 pt-3 text-sm dark:border-zinc-700">
            <div className="flex justify-between text-zinc-500">
              <dt>{isAr ? "المجموع الفرعي" : "Subtotal"}</dt>
              <dd>{formatJod(order.subtotalJod)}</dd>
            </div>
            {order.discountJod > 0 && (
              <div className="flex justify-between text-green-600">
                <dt>{isAr ? "الخصم" : "Discount"}</dt>
                <dd>-{formatJod(order.discountJod)}</dd>
              </div>
            )}
            <div className="flex justify-between text-zinc-500">
              <dt>{isAr ? "الشحن" : "Shipping"}</dt>
              <dd>{order.shippingJod === 0 ? (isAr ? "مجاني" : "Free") : formatJod(order.shippingJod)}</dd>
            </div>
            {order.codFeeJod > 0 && (
              <div className="flex justify-between text-zinc-500">
                <dt>{isAr ? "رسوم الدفع عند الاستلام" : "COD Fee"}</dt>
                <dd>{formatJod(order.codFeeJod)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-zinc-200 pt-2 font-semibold text-zinc-900 dark:border-zinc-700 dark:text-zinc-50">
              <dt>{isAr ? "الإجمالي" : "Total"}</dt>
              <dd>{formatJod(order.totalJod)}</dd>
            </div>
          </dl>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">{isAr ? "عنوان الشحن" : "Shipping Address"}</h2>
            <div className="mt-3 space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
              <p className="font-medium text-zinc-900 dark:text-zinc-100">{order.customerName}</p>
              <p>{order.address}</p>
              <p>{order.city || "Jordan"}</p>
              <p>{order.phone}</p>
              <p>{order.email}</p>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">{isAr ? "تفاصيل الدفع" : "Payment Details"}</h2>
            <div className="mt-3 space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
              <p><span className="font-medium text-zinc-900 dark:text-zinc-100">{isAr ? "الطريقة:" : "Method:"}</span> {order.paymentMethod}</p>
              <p><span className="font-medium text-zinc-900 dark:text-zinc-100">{isAr ? "الحالة:" : "Status:"}</span> {order.paymentStatus}</p>
              <p><span className="font-medium text-zinc-900 dark:text-zinc-100">{isAr ? "منطقة التوصيل:" : "Zone:"}</span> {order.deliveryZone}</p>
              {order.paymentReference && (
                <p className="font-mono text-xs">{order.paymentReference}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
