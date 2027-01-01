"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import { useCartStore } from "@/store/cart.store";
import { useAuthStore } from "@/store/auth.store";
import { useToastStore } from "@/store/toast.store";
import { ordersApi, ApiError, type ShippingRate } from "@/lib/api/services";
import { formatJod } from "@/lib/utils/format";
import { MapPicker, type MapLocation } from "@/components/ui/map-picker";

type PaymentMethod = "cod" | "zaincash" | "arabimobicash";
type Step = "shipping" | "payment" | "review" | "success";

const PAYMENT_METHOD_MAP: Record<PaymentMethod, number> = {
  cod: 0,
  zaincash: 2,
  arabimobicash: 3,
};

const JO_PHONE_REGEX = /^(\+9627|07)\d{8}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function CheckoutPage() {
  const { locale } = useParams<{ locale: string }>();
  const router = useRouter();
  const isAr = locale === "ar";
  const { items, subtotalJod, clearCart } = useCartStore();
  const user = useAuthStore((s) => s.user);
  const addToast = useToastStore((s) => s.addToast);

  const [step, setStep] = useState<Step>("shipping");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [processing, setProcessing] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");
  const [serverTotal, setServerTotal] = useState<{ subtotal: number; shipping: number; discount: number; codFee: number; total: number } | null>(null);

  const [shipping, setShipping] = useState({
    firstName: user?.fullName?.split(" ")[0] || "",
    lastName: user?.fullName?.split(" ").slice(1).join(" ") || "",
    email: user?.email || "",
    phone: "",
    address: "",
    city: "Amman",
    postalCode: "",
  });

  const [shippingErrors, setShippingErrors] = useState<Record<string, string>>({});

  const [couponCode, setCouponCode] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [shippingRates, setShippingRates] = useState<ShippingRate[]>([]);

  // Hydrate shipping name/email once Clerk finishes loading
  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      setShipping((prev) => ({
        ...prev,
        firstName: prev.firstName || user.fullName?.split(" ")[0] || "",
        lastName: prev.lastName || user.fullName?.split(" ").slice(1).join(" ") || "",
        email: prev.email || user.email || "",
      }));
    }, 0);
    return () => clearTimeout(timer);
  }, [user]);

  const subtotal = subtotalJod();

  const getDeliveryZone = useCallback(() => {
    return shipping.city === "Amman" ? 0 : 1;
  }, [shipping.city]);

  // Regenerate idempotency key when checkout payload materially changes
  useEffect(() => {
    const timer = setTimeout(() => {
      setIdempotencyKey(crypto.randomUUID());
    }, 0);
    return () => clearTimeout(timer);
  }, [items, paymentMethod, shipping.city, couponCode]);

  useEffect(() => {
    if (subtotal <= 0) return;
    ordersApi.shippingRates(subtotal).then(setShippingRates).catch(() => {});
  }, [subtotal]);

  const zone = getDeliveryZone();
  const matchedRate = shippingRates.find((r) => r.zone === zone);
  const shippingCost = matchedRate?.feeJod ?? (subtotal >= 100 ? 0 : zone === 0 ? 3.5 : 5);
  const codFee = paymentMethod === "cod" ? 2 : 0;
  const total = subtotal + shippingCost + codFee;

  const validateShipping = () => {
    const errs: Record<string, string> = {};
    if (!shipping.firstName.trim()) errs.firstName = isAr ? "مطلوب" : "Required";
    if (!shipping.email.trim()) {
      errs.email = isAr ? "مطلوب" : "Required";
    } else if (!EMAIL_REGEX.test(shipping.email.trim())) {
      errs.email = isAr ? "بريد إلكتروني غير صالح" : "Invalid email address";
    }
    if (!shipping.phone.trim()) {
      errs.phone = isAr ? "مطلوب" : "Required";
    } else if (!JO_PHONE_REGEX.test(shipping.phone.trim())) {
      errs.phone = isAr ? "أدخل رقم أردني صحيح (07XXXXXXXX أو +9627XXXXXXXX)" : "Enter a valid Jordanian number (07XXXXXXXX or +9627XXXXXXXX)";
    }
    if (!shipping.address.trim()) errs.address = isAr ? "مطلوب" : "Required";
    setShippingErrors(errs);
    return Object.keys(errs).length === 0;
  };

  if (items.length === 0 && step !== "success") {
    return (
      <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-24 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
          <svg className="h-10 w-10 text-zinc-400" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
          </svg>
        </div>
        <h1 className="mt-4 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "لا توجد منتجات للدفع" : "Nothing to checkout"}
        </h1>
        <Link href={`/${locale}/products`} className="mt-4 text-blue-600 hover:underline">
          {isAr ? "تصفح المنتجات" : "Browse products"}
        </Link>
      </div>
    );
  }

  if (step === "success") {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center">
        <div className="relative">
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
            <svg className="h-12 w-12 text-green-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
            </svg>
          </div>
          <div className="absolute -top-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-green-500 text-white text-lg">
            🎉
          </div>
        </div>
        <h1 className="mt-6 text-3xl font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "تم الطلب بنجاح!" : "Order Confirmed!"}
        </h1>
        <p className="mt-2 text-zinc-500 dark:text-zinc-400">
          {isAr ? "شكراً لتسوقك معنا" : "Thank you for shopping with us"}
        </p>
        {orderNumber && (
          <p className="mt-3 rounded-lg bg-zinc-100 px-4 py-2 font-mono text-sm text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {isAr ? "رقم الطلب:" : "Order #"} {orderNumber}
          </p>
        )}
        {serverTotal && (
          <div className="mt-4 w-full max-w-xs space-y-1 rounded-lg bg-zinc-50 p-4 text-sm dark:bg-zinc-800/50">
            <div className="flex justify-between"><span className="text-zinc-500">{isAr ? "المجموع الفرعي" : "Subtotal"}</span><span>{formatJod(serverTotal.subtotal)}</span></div>
            {serverTotal.discount > 0 && <div className="flex justify-between text-green-600"><span>{isAr ? "الخصم" : "Discount"}</span><span>-{formatJod(serverTotal.discount)}</span></div>}
            <div className="flex justify-between"><span className="text-zinc-500">{isAr ? "الشحن" : "Shipping"}</span><span>{serverTotal.shipping === 0 ? (isAr ? "مجاني" : "Free") : formatJod(serverTotal.shipping)}</span></div>
            {serverTotal.codFee > 0 && <div className="flex justify-between"><span className="text-zinc-500">{isAr ? "رسوم الدفع عند الاستلام" : "COD Fee"}</span><span>{formatJod(serverTotal.codFee)}</span></div>}
            <div className="flex justify-between border-t border-zinc-200 pt-1 font-semibold dark:border-zinc-700"><span>{isAr ? "الإجمالي" : "Total"}</span><span className="text-blue-600">{formatJod(serverTotal.total)}</span></div>
          </div>
        )}
        <p className="mt-4 text-sm text-zinc-500">
          {isAr ? "سنرسل لك تأكيداً بالبريد الإلكتروني." : "A confirmation email will be sent shortly."}
        </p>
        <div className="mt-8 flex gap-3">
          <Link href={`/${locale}/account/orders`} className="rounded-lg border border-zinc-300 px-6 py-3 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800">
            {isAr ? "تتبع الطلب" : "Track Order"}
          </Link>
          <Link href={`/${locale}`} className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700">
            {isAr ? "العودة للرئيسية" : "Continue Shopping"}
          </Link>
        </div>
      </div>
    );
  }

  const steps: { key: Step; label: string; icon: React.ReactNode }[] = [
    {
      key: "shipping", label: isAr ? "الشحن" : "Shipping",
      icon: <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0H6.375m11.25 3V14.25m0 0V5.625a1.125 1.125 0 0 0-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v8.625m13.5 0h3.375a1.125 1.125 0 0 1 1.125 1.125v3.375" /></svg>,
    },
    {
      key: "payment", label: isAr ? "الدفع" : "Payment",
      icon: <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z" /></svg>,
    },
    {
      key: "review", label: isAr ? "المراجعة" : "Review",
      icon: <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>,
    },
  ];

  const handlePlaceOrder = async () => {
    if (!user) {
      addToast(isAr ? "يجب تسجيل الدخول أولاً" : "Please log in to place an order", "error");
      router.push(`/${locale}/auth/login?redirect=checkout`);
      return;
    }

    if (!validateShipping()) {
      addToast(isAr ? "يرجى إكمال معلومات الشحن بشكل صحيح" : "Please complete valid shipping information", "error");
      setStep("shipping");
      return;
    }

    setProcessing(true);
    try {
      const deliveryZone = getDeliveryZone();
      const result = await ordersApi.checkout(
        {
          items: items.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
            selectedOptions: item.selectedOptions
              ? item.selectedOptions.map((o) => o.label).join(", ")
              : undefined,
          })),
          customerName: `${shipping.firstName} ${shipping.lastName}`.trim(),
          email: shipping.email.trim(),
          phone: shipping.phone.trim(),
          address: shipping.address.trim(),
          city: shipping.city,
          deliveryZone,
          paymentMethod: PAYMENT_METHOD_MAP[paymentMethod],
          couponCode: couponCode.trim() || undefined,
        },
        idempotencyKey,
      );

      setOrderNumber(result.orderNumber);
      setServerTotal({
        subtotal: result.subtotalJod,
        shipping: result.shippingJod,
        discount: result.discountJod,
        codFee: result.codFeeJod ?? (paymentMethod === "cod" ? 2 : 0),
        total: result.totalJod,
      });
      clearCart();
      setStep("success");
      setIdempotencyKey(crypto.randomUUID());
      addToast(isAr ? "تم تأكيد طلبك" : "Your order has been confirmed!", "success");

      if (result.paymentRedirectUrl) {
        window.location.href = result.paymentRedirectUrl;
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          addToast(isAr ? "انتهت الجلسة، يرجى تسجيل الدخول مرة أخرى" : "Session expired, please log in again", "error");
          router.push(`/${locale}/auth/login?redirect=checkout`);
          return;
        }
        addToast(err.message, "error");
      } else {
        addToast(isAr ? "فشل تقديم الطلب" : "Failed to place order", "error");
      }
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Login required banner */}
      {!user && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 px-5 py-4 dark:border-amber-800 dark:from-amber-900/20 dark:to-orange-900/20">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-800/30">
              <svg className="h-5 w-5 text-amber-600" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                {isAr ? "يجب تسجيل الدخول لإتمام الطلب" : "Sign in to complete your order"}
              </p>
              <p className="text-xs text-amber-600/80 dark:text-amber-400/70">
                {isAr ? "سجل دخولك أو أنشئ حساب جديد" : "Log in or create a new account"}
              </p>
            </div>
          </div>
          <Link href={`/${locale}/auth/login?redirect=checkout`} className="rounded-lg bg-amber-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-amber-700 transition-colors">
            {isAr ? "تسجيل الدخول" : "Sign In"}
          </Link>
        </div>
      )}

      {/* Progress steps */}
      <div className="mb-8">
        <div className="flex items-center justify-center">
          {steps.map((s, i) => {
            const currentIdx = steps.findIndex((x) => x.key === step);
            const isCompleted = currentIdx > i;
            const isCurrent = step === s.key;
            return (
              <div key={s.key} className="flex items-center">
                <button
                  onClick={() => { if (i <= currentIdx) setStep(s.key); }}
                  className="flex items-center gap-2"
                >
                  <div className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition-all ${
                    isCurrent
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-200 dark:shadow-blue-900/30"
                      : isCompleted
                        ? "bg-green-500 text-white"
                        : "bg-zinc-100 text-zinc-400 dark:bg-zinc-800"
                  }`}>
                    {isCompleted ? (
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                      </svg>
                    ) : s.icon}
                  </div>
                  <span className={`hidden text-sm font-medium sm:block ${isCurrent ? "text-zinc-900 dark:text-zinc-50" : "text-zinc-400"}`}>
                    {s.label}
                  </span>
                </button>
                {i < steps.length - 1 && (
                  <div className={`mx-3 h-0.5 w-8 rounded-full sm:w-16 transition-colors ${isCompleted ? "bg-green-500" : "bg-zinc-200 dark:bg-zinc-700"}`} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Step 1: Shipping */}
          {step === "shipping" && (
            <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-900/30">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0H6.375m11.25 3V14.25m0 0V5.625a1.125 1.125 0 0 0-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v8.625m13.5 0h3.375a1.125 1.125 0 0 1 1.125 1.125v3.375" />
                  </svg>
                </div>
                {isAr ? "معلومات الشحن" : "Shipping Information"}
              </h2>

              {/* Delivery estimate */}
              <div className="mt-4 flex items-center gap-3 rounded-lg bg-blue-50 px-4 py-3 dark:bg-blue-900/20">
                <svg className="h-5 w-5 text-blue-600 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                </svg>
                <div>
                  <p className="text-sm font-medium text-blue-800 dark:text-blue-300">
                    {isAr ? "التوصيل المتوقع" : "Estimated Delivery"}
                  </p>
                  <p className="text-xs text-blue-600/80 dark:text-blue-400/70">
                    {shipping.city === "Amman"
                      ? (isAr ? "1-2 أيام عمل (عمان)" : "1-2 business days (Amman)")
                      : (isAr ? "2-4 أيام عمل (خارج عمان)" : "2-4 business days (Outside Amman)")}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">{isAr ? "الاسم الأول" : "First Name"} *</label>
                  <input type="text" value={shipping.firstName} onChange={(e) => { setShipping({ ...shipping, firstName: e.target.value }); setShippingErrors((p) => ({ ...p, firstName: "" })); }} className={`mt-1 w-full rounded-lg border bg-zinc-50 px-3 py-2.5 text-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-800 ${shippingErrors.firstName ? "border-red-500" : "border-zinc-300 dark:border-zinc-700"}`} />
                  {shippingErrors.firstName && <p className="mt-1 text-xs text-red-500">{shippingErrors.firstName}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">{isAr ? "الاسم الأخير" : "Last Name"}</label>
                  <input type="text" value={shipping.lastName} onChange={(e) => setShipping({ ...shipping, lastName: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2.5 text-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-800" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">{isAr ? "البريد الإلكتروني" : "Email"} *</label>
                  <input type="email" value={shipping.email} onChange={(e) => { setShipping({ ...shipping, email: e.target.value }); setShippingErrors((p) => ({ ...p, email: "" })); }} className={`mt-1 w-full rounded-lg border bg-zinc-50 px-3 py-2.5 text-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-800 ${shippingErrors.email ? "border-red-500" : "border-zinc-300 dark:border-zinc-700"}`} />
                  {shippingErrors.email && <p className="mt-1 text-xs text-red-500">{shippingErrors.email}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">{isAr ? "رقم الهاتف" : "Phone"} *</label>
                  <input type="tel" value={shipping.phone} onChange={(e) => { setShipping({ ...shipping, phone: e.target.value }); setShippingErrors((p) => ({ ...p, phone: "" })); }} className={`mt-1 w-full rounded-lg border bg-zinc-50 px-3 py-2.5 text-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-800 ${shippingErrors.phone ? "border-red-500" : "border-zinc-300 dark:border-zinc-700"}`} placeholder="07XXXXXXXX" />
                  {shippingErrors.phone && <p className="mt-1 text-xs text-red-500">{shippingErrors.phone}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">{isAr ? "المدينة" : "City"}</label>
                  <select value={shipping.city} onChange={(e) => setShipping({ ...shipping, city: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2.5 text-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-800">
                    {["Amman", "Irbid", "Zarqa", "Aqaba", "Madaba", "Karak", "Jerash", "Ajloun", "Salt", "Mafraq", "Tafilah", "Ma'an"].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">{isAr ? "العنوان" : "Street Address"} *</label>
                  <input type="text" value={shipping.address} onChange={(e) => { setShipping({ ...shipping, address: e.target.value }); setShippingErrors((p) => ({ ...p, address: "" })); }} className={`mt-1 w-full rounded-lg border bg-zinc-50 px-3 py-2.5 text-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-800 ${shippingErrors.address ? "border-red-500" : "border-zinc-300 dark:border-zinc-700"}`} placeholder={isAr ? "الشارع، المبنى، الطابق" : "Street, building, floor"} />
                  {shippingErrors.address && <p className="mt-1 text-xs text-red-500">{shippingErrors.address}</p>}
                </div>

                {/* Map picker */}
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                    {isAr ? "حدد موقعك على الخريطة" : "Pin your location on the map"}
                  </label>
                  <MapPicker
                    onChange={(loc: MapLocation) => {
                      setShipping((prev) => ({
                        ...prev,
                        address: loc.street || loc.address || prev.address,
                        city: loc.city || prev.city,
                      }));
                      setShippingErrors((p) => ({ ...p, address: "" }));
                    }}
                    height="250px"
                    isAr={isAr}
                  />
                </div>
              </div>
              <button
                onClick={() => { if (validateShipping()) setStep("payment"); }}
                className="mt-6 w-full rounded-lg bg-blue-600 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow-md active:scale-[0.99]"
              >
                {isAr ? "متابعة إلى الدفع" : "Continue to Payment"} →
              </button>
            </div>
          )}

          {/* Step 2: Payment */}
          {step === "payment" && (
            <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-900/30">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z" />
                  </svg>
                </div>
                {isAr ? "طريقة الدفع" : "Payment Method"}
              </h2>

              <div className="mt-4 space-y-3">
                {([
                  {
                    id: "cod" as const,
                    label: isAr ? "الدفع عند الاستلام" : "Cash on Delivery",
                    desc: isAr ? `رسوم إضافية ${formatJod(2)}` : `Additional ${formatJod(2)} fee`,
                    badges: ["COD"],
                  },
                  {
                    id: "zaincash" as const,
                    label: isAr ? "زين كاش (ZainCash)" : "ZainCash",
                    desc: isAr ? "الدفع الفوري عبر محفظة زين كاش" : "Instant payment via ZainCash mobile wallet",
                    badges: ["ZainCash"],
                  },
                  {
                    id: "arabimobicash" as const,
                    label: isAr ? "عربي موبي كاش (Arabi MobiCash)" : "Arabi MobiCash",
                    desc: isAr ? "تحويل فوري عبر البنك العربي" : "Instant transfer via Arab Bank MobiCash",
                    badges: ["MobiCash"],
                  },
                ]).map((pm) => (
                  <label
                    key={pm.id}
                    className={`flex cursor-pointer items-center gap-4 rounded-xl border-2 p-4 transition-all ${
                      paymentMethod === pm.id
                        ? "border-blue-500 bg-blue-50/50 shadow-sm dark:border-blue-400 dark:bg-blue-900/10"
                        : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-700 dark:hover:border-zinc-600"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === pm.id}
                      onChange={() => setPaymentMethod(pm.id)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{pm.label}</span>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{pm.desc}</p>
                    </div>
                    <div className="flex gap-1">
                      {pm.badges.map((b) => (
                        <span key={b} className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
                          {b}
                        </span>
                      ))}
                    </div>
                  </label>
                ))}
              </div>

              {/* Mobile wallet info */}
              {(paymentMethod === "zaincash" || paymentMethod === "arabimobicash") && (
                <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
                  <div className="flex items-start gap-3">
                    <svg className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z" />
                    </svg>
                    <div>
                      <p className="text-sm font-medium text-blue-800 dark:text-blue-300">
                        {isAr ? "خطوات الدفع الإلكتروني" : "How wallet payment works"}
                      </p>
                      <ol className="mt-2 space-y-1 text-xs text-blue-700/80 dark:text-blue-400/70">
                        <li>{isAr ? "1. أكمل الطلب" : "1. Complete your order"}</li>
                        <li>{isAr ? "2. ستتلقى تعليمات التحويل" : "2. Receive transfer instructions"}</li>
                        <li>{isAr ? "3. أرسل المبلغ خلال 15 دقيقة" : "3. Send payment within 15 minutes to keep stock reserved"}</li>
                        <li>{isAr ? "4. سنشحن طلبك بعد تأكيد الدفع" : "4. We ship after payment confirmation"}</li>
                      </ol>
                    </div>
                  </div>
                </div>
              )}

              {/* COD info */}
              {paymentMethod === "cod" && (
                <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-900/20">
                  <div className="flex items-start gap-3">
                    <span className="text-xl">💵</span>
                    <div>
                      <p className="text-sm font-medium text-green-800 dark:text-green-300">
                        {isAr ? "الدفع عند الاستلام" : "Cash on Delivery"}
                      </p>
                      <p className="mt-1 text-xs text-green-700/80 dark:text-green-400/70">
                        {isAr
                          ? `ادفع نقداً عند استلام الطلب. رسوم إضافية ${formatJod(2)} على خدمة التوصيل.`
                          : `Pay cash when your order is delivered. An additional ${formatJod(2)} COD service fee applies.`}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-6 flex gap-3">
                <button onClick={() => setStep("shipping")} className="rounded-lg border border-zinc-300 px-6 py-3 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800">
                  ← {isAr ? "رجوع" : "Back"}
                </button>
                <button onClick={() => setStep("review")} className="flex-1 rounded-lg bg-blue-600 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow-md active:scale-[0.99]">
                  {isAr ? "مراجعة الطلب" : "Review Order"} →
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Review */}
          {step === "review" && (
            <div className="space-y-4">
              {/* Shipping summary */}
              <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-50">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900/30">
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
                    </span>
                    {isAr ? "عنوان الشحن" : "Shipping Address"}
                  </h3>
                  <button onClick={() => setStep("shipping")} className="text-sm text-blue-600 hover:underline">{isAr ? "تعديل" : "Edit"}</button>
                </div>
                <div className="mt-3 rounded-lg bg-zinc-50 p-3 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">{shipping.firstName} {shipping.lastName}</p>
                  <p>{shipping.address}</p>
                  <p>{shipping.city}, Jordan</p>
                  <p>{shipping.phone}</p>
                </div>
              </div>

              {/* Payment summary */}
              <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-50">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900/30">
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
                    </span>
                    {isAr ? "طريقة الدفع" : "Payment"}
                  </h3>
                  <button onClick={() => setStep("payment")} className="text-sm text-blue-600 hover:underline">{isAr ? "تعديل" : "Edit"}</button>
                </div>
                <div className="mt-3 rounded-lg bg-zinc-50 p-3 text-sm dark:bg-zinc-900">
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">
                    {paymentMethod === "cod" && (isAr ? "💵 الدفع عند الاستلام" : "💵 Cash on Delivery")}
                    {paymentMethod === "zaincash" && (isAr ? "📱 زين كاش (ZainCash)" : "📱 ZainCash Wallet")}
                    {paymentMethod === "arabimobicash" && (isAr ? "🏦 عربي موبي كاش (Arabi MobiCash)" : "🏦 Arabi MobiCash")}
                  </p>
                </div>
              </div>

              {/* Items */}
              <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">{isAr ? "المنتجات" : "Items"} ({items.length})</h3>
                <ul className="mt-3 divide-y divide-zinc-100 dark:divide-zinc-800">
                  {items.map((item) => (
                    <li key={item.variantId} className="flex items-center gap-4 py-3">
                      {(item.image || item.imageUrl) ? (
                        <Image src={item.image || item.imageUrl || ""} alt={item.name} width={56} height={56} className="rounded-lg object-cover" unoptimized />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-zinc-100 text-2xl dark:bg-zinc-800">📦</div>
                      )}
                      <div className="flex-1">
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{item.name}</p>
                        <p className="text-xs text-zinc-500">x{item.quantity}</p>
                      </div>
                      <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatJod((item.priceJod + (item.selectedOptions?.reduce((s, o) => s + o.priceJod, 0) ?? 0)) * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setStep("payment")} className="rounded-lg border border-zinc-300 px-6 py-3 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800">
                  ← {isAr ? "رجوع" : "Back"}
                </button>
                <button
                  onClick={handlePlaceOrder}
                  disabled={processing}
                  className="flex-1 rounded-lg bg-green-600 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-green-700 hover:shadow-md active:scale-[0.99] disabled:opacity-50"
                >
                  {processing
                    ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        {isAr ? "جارٍ تقديم الطلب..." : "Placing Order..."}
                      </span>
                    )
                    : (isAr ? `تأكيد الطلب — ${formatJod(total)}` : `Place Order — ${formatJod(total)}`)}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Order Summary sidebar */}
        <div>
          <div className="sticky top-24 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              {isAr ? "ملخص الطلب" : "Order Summary"}
            </h2>
            <ul className="mt-4 max-h-48 divide-y divide-zinc-100 overflow-y-auto dark:divide-zinc-800">
              {items.map((item) => (
                <li key={item.variantId} className="flex justify-between py-2 text-sm">
                  <span className="text-zinc-600 dark:text-zinc-400">{item.name} <span className="text-zinc-400">x{item.quantity}</span></span>
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">
                    {formatJod((item.priceJod + (item.selectedOptions?.reduce((s, o) => s + o.priceJod, 0) ?? 0)) * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-zinc-100 pt-4 text-sm dark:border-zinc-800">
              <div className="flex justify-between">
                <dt className="text-zinc-500">{isAr ? "المجموع الفرعي" : "Subtotal"}</dt>
                <dd className="font-medium text-zinc-900 dark:text-zinc-100">{formatJod(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">{isAr ? "الشحن" : "Shipping"}</dt>
                <dd className="font-medium text-zinc-900 dark:text-zinc-100">
                  {shippingCost === 0 ? (
                    <span className="text-green-600">{isAr ? "مجاني" : "Free"}</span>
                  ) : formatJod(shippingCost)}
                </dd>
              </div>
              {paymentMethod === "cod" && (
                <div className="flex justify-between">
                  <dt className="text-zinc-500">{isAr ? "رسوم الدفع عند الاستلام" : "COD Fee"}</dt>
                  <dd className="font-medium text-zinc-900 dark:text-zinc-100">{formatJod(2)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-zinc-100 pt-2 dark:border-zinc-800">
                <dt className="font-semibold text-zinc-900 dark:text-zinc-50">{isAr ? "الإجمالي" : "Total"}</dt>
                <dd className="text-lg font-bold text-blue-600">{formatJod(total)}</dd>
              </div>
            </dl>
            <p className="mt-2 text-[11px] text-zinc-400">{isAr ? "* الإجمالي النهائي يُحدد عند تأكيد الطلب" : "* Final total confirmed at checkout"}</p>

            {/* Coupon code */}
            <div className="mt-4 border-t border-zinc-100 pt-4 dark:border-zinc-800">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">{isAr ? "كود الخصم" : "Coupon Code"}</label>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  placeholder={isAr ? "أدخل الكود" : "Enter code"}
                />
              </div>
            </div>

            {shippingCost === 0 && (
              <div className="mt-3 rounded-lg bg-green-50 p-2 text-center dark:bg-green-900/20">
                <p className="text-xs font-medium text-green-600">
                  🎉 {isAr ? "أنت مؤهل للشحن المجاني!" : "You qualify for free shipping!"}
                </p>
              </div>
            )}

            {/* Security badges */}
            <div className="mt-4 flex items-center justify-center gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
              <div className="flex items-center gap-1 text-[10px] text-zinc-400">
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
                </svg>
                SSL
              </div>
              <div className="flex items-center gap-1 text-[10px] text-zinc-400">
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                </svg>
                {isAr ? "آمن" : "Secure"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
