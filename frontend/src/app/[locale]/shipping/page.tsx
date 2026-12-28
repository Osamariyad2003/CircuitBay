import { type Metadata } from "next";

export const metadata: Metadata = { title: "Shipping" };

export default async function ShippingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const isAr = locale === "ar";

  const zones = isAr
    ? [
        { city: "عمان", time: "1-2 يوم عمل", cost: "مجاني فوق 100 د.أ", color: "blue" },
        { city: "إربد / الزرقاء", time: "2-3 أيام عمل", cost: "مجاني فوق 100 د.أ", color: "indigo" },
        { city: "باقي المدن", time: "3-5 أيام عمل", cost: "3.50 د.أ", color: "violet" },
      ]
    : [
        { city: "Amman", time: "1-2 business days", cost: "Free over 100 JOD", color: "blue" },
        { city: "Irbid / Zarqa", time: "2-3 business days", cost: "Free over 100 JOD", color: "indigo" },
        { city: "Other cities", time: "3-5 business days", cost: "3.50 JOD", color: "violet" },
      ];

  const timeline = isAr
    ? [
        { step: "1", title: "تأكيد الطلب", desc: "تتلقى تأكيد الطلب بالبريد الإلكتروني فوراً" },
        { step: "2", title: "التجهيز", desc: "نقوم بتجهيز وفحص طلبك خلال ساعات" },
        { step: "3", title: "الشحن", desc: "يتم شحن الطلب ونرسل لك رقم التتبع" },
        { step: "4", title: "التوصيل", desc: "يصل طلبك إلى باب بيتك" },
      ]
    : [
        { step: "1", title: "Order Confirmed", desc: "You'll receive an email confirmation immediately" },
        { step: "2", title: "Processing", desc: "We prepare and inspect your order within hours" },
        { step: "3", title: "Shipped", desc: "Your order is shipped and tracking number is sent" },
        { step: "4", title: "Delivered", desc: "Your order arrives at your doorstep" },
      ];

  const faqs = isAr
    ? [
        { q: "هل يمكنني تغيير عنوان التوصيل؟", a: "نعم، يمكنك تغيير العنوان قبل شحن الطلب من صفحة حسابي." },
        { q: "ماذا لو لم أكن متواجداً؟", a: "سنحاول التوصيل مرتين إضافيتين. يمكنك أيضاً التواصل معنا لإعادة جدولة الموعد." },
        { q: "هل تشحنون إلى صناديق البريد؟", a: "لا، نحن نوصل فقط إلى العناوين السكنية والتجارية." },
        { q: "هل يمكنني تتبع طلبي؟", a: "نعم، ستتلقى رقم تتبع عبر البريد الإلكتروني بمجرد شحن طلبك." },
      ]
    : [
        { q: "Can I change my delivery address?", a: "Yes, you can update it from your account before the order ships." },
        { q: "What if I'm not available?", a: "We'll attempt delivery twice more. You can also contact us to reschedule." },
        { q: "Do you ship to P.O. boxes?", a: "No, we only deliver to residential and commercial addresses." },
        { q: "Can I track my order?", a: "Yes, you'll receive a tracking number via email once your order ships." },
      ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Hero */}
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-900/30">
          <svg className="h-8 w-8 text-blue-600" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0H6.375m11.25 3V14.25m0 0V5.625a1.125 1.125 0 0 0-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v8.625m13.5 0h3.375a1.125 1.125 0 0 1 1.125 1.125v3.375" />
          </svg>
        </div>
        <h1 className="mt-4 text-3xl font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "معلومات الشحن والتوصيل" : "Shipping & Delivery"}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-zinc-500 dark:text-zinc-400">
          {isAr
            ? "نوصل لجميع مناطق المملكة الأردنية الهاشمية. شحن مجاني للطلبات فوق 100 دينار."
            : "We deliver across Jordan. Free shipping on orders over 100 JOD."}
        </p>
      </div>

      {/* Delivery Zones */}
      <section className="mt-12">
        <h2 className="text-center text-lg font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "مناطق التوصيل" : "Delivery Zones"}
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {zones.map((zone) => (
            <div key={zone.city} className="group rounded-xl border border-zinc-200 bg-white p-6 text-center transition-all hover:border-blue-200 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-blue-800">
              <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${
                zone.color === "blue" ? "bg-blue-100 text-blue-600 dark:bg-blue-900/30" :
                zone.color === "indigo" ? "bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30" :
                "bg-violet-100 text-violet-600 dark:bg-violet-900/30"
              }`}>
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
                </svg>
              </div>
              <h3 className="mt-4 text-base font-semibold text-zinc-900 dark:text-zinc-100">{zone.city}</h3>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{zone.time}</p>
              <span className="mt-3 inline-block rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 dark:bg-green-900/20 dark:text-green-400">
                {zone.cost}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Free shipping banner */}
      <section className="mt-10">
        <div className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-center text-white sm:p-8">
          <p className="text-sm font-medium text-blue-100">
            {isAr ? "عرض خاص" : "Special Offer"}
          </p>
          <h3 className="mt-1 text-2xl font-bold">
            {isAr ? "🚚 شحن مجاني للطلبات فوق 100 دينار" : "🚚 Free Shipping on Orders Over 100 JOD"}
          </h3>
          <p className="mt-2 text-sm text-blue-100/80">
            {isAr ? "ينطبق على جميع المدن في الأردن" : "Applies to all cities across Jordan"}
          </p>
        </div>
      </section>

      {/* Order Timeline */}
      <section className="mt-12">
        <h2 className="text-center text-lg font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "كيف يتم توصيل طلبك" : "How Your Order Gets Delivered"}
        </h2>
        <div className="relative mt-8">
          {/* Connecting line */}
          <div className="absolute left-6 top-6 bottom-6 hidden w-0.5 bg-zinc-200 sm:block dark:bg-zinc-700" />
          <div className="space-y-6 sm:space-y-0">
            {timeline.map((item, i) => (
              <div key={item.step} className="relative flex gap-4 sm:gap-6 sm:py-4">
                <div className={`relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white shadow-lg ${
                  i === 0 ? "bg-blue-600" : i === 1 ? "bg-indigo-600" : i === 2 ? "bg-violet-600" : "bg-green-600"
                }`}>
                  {item.step}
                </div>
                <div className="pb-2">
                  <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">{item.title}</h3>
                  <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Shipping policies */}
      <section className="mt-12">
        <h2 className="text-center text-lg font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "سياسة الشحن" : "Shipping Policy"}
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {[
            {
              icon: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 0 1-1.043 3.296 3.745 3.745 0 0 1-3.296 1.043A3.745 3.745 0 0 1 12 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 0 1-3.296-1.043 3.745 3.745 0 0 1-1.043-3.296A3.745 3.745 0 0 1 3 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 0 1 1.043-3.296 3.746 3.746 0 0 1 3.296-1.043A3.746 3.746 0 0 1 12 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 0 1 3.296 1.043 3.746 3.746 0 0 1 1.043 3.296A3.745 3.745 0 0 1 21 12Z" /></svg>,
              title: isAr ? "فحص الجودة" : "Quality Check",
              desc: isAr ? "كل منتج يتم فحصه قبل الشحن" : "Every product is inspected before shipping",
            },
            {
              icon: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-2.25-1.313M21 7.5v2.25m0-2.25l-2.25 1.313M3 7.5l2.25-1.313M3 7.5l2.25 1.313M3 7.5v2.25m9 3l2.25-1.313M12 12.75l-2.25-1.313M12 12.75V15m0 6.75l2.25-1.313M12 21.75V19.5m0 2.25l-2.25-1.313m0-16.875L12 2.25l2.25 1.313M21 14.25v2.25l-2.25 1.313m-13.5 0L3 16.5v-2.25" /></svg>,
              title: isAr ? "تغليف آمن" : "Secure Packaging",
              desc: isAr ? "تغليف مضاد للصدمات للإلكترونيات" : "Anti-shock packaging for electronics",
            },
            {
              icon: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182" /></svg>,
              title: isAr ? "إرجاع سهل" : "Easy Returns",
              desc: isAr ? "إرجاع مجاني خلال 14 يوم" : "Free returns within 14 days",
            },
            {
              icon: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" /></svg>,
              title: isAr ? "تأمين الشحن" : "Shipping Insurance",
              desc: isAr ? "جميع الشحنات مؤمنة ضد التلف" : "All shipments are insured against damage",
            },
          ].map((item) => (
            <div key={item.title} className="flex gap-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-900/30">
                {item.icon}
              </div>
              <div>
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{item.title}</h3>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mt-12">
        <h2 className="text-center text-lg font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "أسئلة شائعة" : "Frequently Asked Questions"}
        </h2>
        <div className="mt-6 space-y-3">
          {faqs.map((faq) => (
            <details key={faq.q} className="group rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
              <summary className="flex cursor-pointer items-center justify-between px-5 py-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100 [&::-webkit-details-marker]:hidden">
                {faq.q}
                <svg className="h-4 w-4 shrink-0 text-zinc-400 transition-transform group-open:rotate-180" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                </svg>
              </summary>
              <div className="px-5 pb-4 text-sm text-zinc-500 dark:text-zinc-400">
                {faq.a}
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
