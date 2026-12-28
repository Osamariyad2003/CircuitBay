"use client";

import { useParams } from "next/navigation";
import { useState } from "react";

const faqs = {
  en: [
    { q: "What payment methods do you accept?", a: "We accept cash on delivery, credit/debit cards (Visa, Mastercard), and bank transfers." },
    { q: "How long does shipping take?", a: "Orders within Amman are delivered in 1-2 business days. Other cities in Jordan take 2-4 business days." },
    { q: "Do you offer international shipping?", a: "Currently we ship only within Jordan. International shipping is coming soon." },
    { q: "What is your return policy?", a: "We offer a 14-day return policy on all products. Items must be in their original packaging and unused condition." },
    { q: "Do products come with a warranty?", a: "Yes, all products come with a minimum 2-year warranty. Some products may have extended manufacturer warranties." },
    { q: "Can you help me build a custom PC?", a: "Absolutely! Use our PC Builder tool or contact our team for personalized recommendations." },
    { q: "Do you offer financing?", a: "Yes, we offer installment plans through our financing partners. Apply through the financing page." },
    { q: "How can I track my order?", a: "You can track your order through the My Account > My Orders section after logging in." },
  ],
  ar: [
    { q: "ما هي طرق الدفع المتاحة؟", a: "نقبل الدفع عند الاستلام، بطاقات الائتمان/الخصم (Visa, Mastercard)، والتحويل البنكي." },
    { q: "كم يستغرق الشحن؟", a: "الطلبات داخل عمان تصل خلال 1-2 يوم عمل. المدن الأخرى في الأردن 2-4 أيام عمل." },
    { q: "هل تقدمون شحن دولي؟", a: "حالياً نشحن داخل الأردن فقط. الشحن الدولي قادم قريباً." },
    { q: "ما هي سياسة الإرجاع؟", a: "نقدم سياسة إرجاع لمدة 14 يوماً على جميع المنتجات. يجب أن تكون المنتجات في عبوتها الأصلية وغير مستخدمة." },
    { q: "هل المنتجات تأتي مع ضمان؟", a: "نعم، جميع المنتجات تأتي مع ضمان سنتين كحد أدنى." },
    { q: "هل يمكنكم مساعدتي في تجميع كمبيوتر؟", a: "بالتأكيد! استخدم أداة تجميع الكمبيوتر أو تواصل مع فريقنا للحصول على توصيات مخصصة." },
    { q: "هل تقدمون تقسيط؟", a: "نعم، نقدم خطط تقسيط من خلال شركائنا. تقدم بطلب من صفحة التمويل." },
    { q: "كيف أتتبع طلبي؟", a: "يمكنك تتبع طلبك من خلال قسم حسابي > طلباتي بعد تسجيل الدخول." },
  ],
};

export default function FaqPage() {
  const { locale } = useParams<{ locale: string }>();
  const isAr = locale === "ar";
  const items = isAr ? faqs.ar : faqs.en;
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-center text-3xl font-bold text-zinc-900 dark:text-zinc-50">
        {isAr ? "الأسئلة الشائعة" : "Frequently Asked Questions"}
      </h1>

      <div className="mt-8 divide-y divide-zinc-200 dark:divide-zinc-800">
        {items.map((faq, i) => (
          <div key={i}>
            <button
              onClick={() => setOpenIndex(openIndex === i ? null : i)}
              className="flex w-full items-center justify-between py-4 text-start"
            >
              <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{faq.q}</span>
              <svg className={`h-5 w-5 shrink-0 text-zinc-400 transition-transform ${openIndex === i ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
              </svg>
            </button>
            {openIndex === i && (
              <p className="pb-4 text-sm text-zinc-600 dark:text-zinc-400">{faq.a}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
