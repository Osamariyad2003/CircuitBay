"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";

const mockOrder = {
  id: "CB-M2KXYZ1",
  date: "2026-12-25",
  status: "shipped",
  paymentMethod: "Credit Card •••• 4242",
  items: [
    { name: "NVIDIA RTX 4070 Super", qty: 1, price: 450, image: "https://images.unsplash.com/photo-1591488320449-011701bb6704?w=200" },
    { name: "Corsair Vengeance 32GB DDR5", qty: 2, price: 89, image: "https://images.unsplash.com/photo-1562976540-1502c2145186?w=200" },
  ],
  subtotal: 628,
  shipping: 0,
  total: 628,
  address: { name: "Ahmad Khalil", street: "Mecca St, Building 42, Floor 3", city: "Amman", phone: "0791234567" },
  timeline: [
    { status: "placed", label: "Order Placed", labelAr: "تم الطلب", date: "Dec 25, 10:30 AM", done: true },
    { status: "confirmed", label: "Order Confirmed", labelAr: "تم التأكيد", date: "Dec 25, 10:35 AM", done: true },
    { status: "processing", label: "Processing", labelAr: "قيد المعالجة", date: "Dec 25, 2:00 PM", done: true },
    { status: "shipped", label: "Shipped", labelAr: "تم الشحن", date: "Dec 26, 9:00 AM", done: true, tracking: "JO-TRK-984521" },
    { status: "out_for_delivery", label: "Out for Delivery", labelAr: "في الطريق", date: "", done: false },
    { status: "delivered", label: "Delivered", labelAr: "تم التسليم", date: "", done: false },
  ],
};

export default function OrderDetailPage() {
  const { locale, id } = useParams<{ locale: string; id: string }>();
  const isAr = locale === "ar";
  const order = { ...mockOrder, id: id || mockOrder.id };

  const statusColors: Record<string, string> = {
    placed: "bg-zinc-100 text-zinc-700",
    confirmed: "bg-blue-100 text-blue-700",
    processing: "bg-yellow-100 text-yellow-700",
    shipped: "bg-purple-100 text-purple-700",
    out_for_delivery: "bg-orange-100 text-orange-700",
    delivered: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link href={`/${locale}/account/orders`} className="text-sm text-blue-600 hover:underline">
            ← {isAr ? "العودة للطلبات" : "Back to Orders"}
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            {isAr ? "طلب" : "Order"} #{order.id}
          </h1>
          <p className="text-sm text-zinc-500">{isAr ? "تاريخ الطلب:" : "Placed on"} {order.date}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${statusColors[order.status]}`}>
          {order.status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
        </span>
      </div>

      {/* Timeline */}
      <div className="mt-8 rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">{isAr ? "تتبع الطلب" : "Order Tracking"}</h2>
        <div className="mt-6 space-y-0">
          {order.timeline.map((step, i) => (
            <div key={step.status} className="flex gap-4">
              {/* Indicator */}
              <div className="flex flex-col items-center">
                <div className={`flex h-8 w-8 items-center justify-center rounded-full ${step.done ? "bg-green-500 text-white" : "border-2 border-zinc-300 bg-white dark:border-zinc-600 dark:bg-zinc-900"}`}>
                  {step.done ? (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                    </svg>
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                  )}
                </div>
                {i < order.timeline.length - 1 && (
                  <div className={`w-0.5 flex-1 min-h-[2rem] ${step.done ? "bg-green-500" : "bg-zinc-200 dark:bg-zinc-700"}`} />
                )}
              </div>
              {/* Content */}
              <div className="pb-6">
                <p className={`text-sm font-semibold ${step.done ? "text-zinc-900 dark:text-zinc-50" : "text-zinc-400"}`}>
                  {isAr ? step.labelAr : step.label}
                </p>
                {step.date && <p className="text-xs text-zinc-500">{step.date}</p>}
                {step.tracking && (
                  <p className="mt-1 rounded bg-zinc-100 px-2 py-1 font-mono text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                    {isAr ? "رقم التتبع:" : "Tracking:"} {step.tracking}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {/* Items */}
        <div className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
          <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">{isAr ? "المنتجات" : "Items"}</h2>
          <ul className="mt-4 divide-y divide-zinc-200 dark:divide-zinc-800">
            {order.items.map((item, i) => (
              <li key={i} className="flex items-center gap-3 py-3">
                <Image src={item.image} alt={item.name} width={48} height={48} className="rounded-lg object-cover" unoptimized />
                <div className="flex-1">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{item.name}</p>
                  <p className="text-xs text-zinc-500">x{item.qty}</p>
                </div>
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{(item.price * item.qty).toFixed(2)} JOD</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1 border-t border-zinc-200 pt-3 text-sm dark:border-zinc-700">
            <div className="flex justify-between text-zinc-500">
              <dt>{isAr ? "المجموع الفرعي" : "Subtotal"}</dt>
              <dd>{order.subtotal.toFixed(2)} JOD</dd>
            </div>
            <div className="flex justify-between text-zinc-500">
              <dt>{isAr ? "الشحن" : "Shipping"}</dt>
              <dd>{order.shipping === 0 ? (isAr ? "مجاني" : "Free") : `${order.shipping.toFixed(2)} JOD`}</dd>
            </div>
            <div className="flex justify-between font-semibold text-zinc-900 dark:text-zinc-50">
              <dt>{isAr ? "الإجمالي" : "Total"}</dt>
              <dd>{order.total.toFixed(2)} JOD</dd>
            </div>
          </dl>
        </div>

        {/* Delivery & Payment info */}
        <div className="space-y-6">
          <div className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">{isAr ? "عنوان التوصيل" : "Delivery Address"}</h2>
            <div className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
              <p className="font-medium text-zinc-900 dark:text-zinc-100">{order.address.name}</p>
              <p>{order.address.street}</p>
              <p>{order.address.city}, Jordan</p>
              <p>{order.address.phone}</p>
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">{isAr ? "طريقة الدفع" : "Payment"}</h2>
            <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">{order.paymentMethod}</p>
          </div>
          <div className="flex gap-3">
            <button className="flex-1 rounded-lg border border-zinc-300 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300">
              {isAr ? "طلب مساعدة" : "Need Help?"}
            </button>
            <button className="flex-1 rounded-lg border border-red-300 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-900/20">
              {isAr ? "إرجاع / استبدال" : "Return / Exchange"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
