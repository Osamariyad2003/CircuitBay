import { type Metadata } from "next";

export const metadata: Metadata = { title: "About" };

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const isAr = locale === "ar";

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
        {isAr ? "من نحن" : "About CircuitBay"}
      </h1>
      <div className="mt-6 space-y-4 text-zinc-600 dark:text-zinc-400 leading-relaxed">
        <p>{isAr
          ? "سيركت باي هي الوجهة الأولى في الأردن للإلكترونيات وأجهزة الكمبيوتر والقطع المخصصة. تأسسنا بهدف توفير أحدث التقنيات بأسعار تنافسية مع خدمة عملاء استثنائية."
          : "CircuitBay is Jordan's premier destination for electronics, PC components, and custom builds. We were founded with the mission of providing the latest technology at competitive prices with exceptional customer service."
        }</p>
        <p>{isAr
          ? "نحن نقدم مجموعة واسعة من المنتجات من أفضل العلامات التجارية العالمية، مع ضمان سنتين على جميع المنتجات وسياسة إرجاع مرنة لمدة 14 يوماً."
          : "We offer a wide range of products from the world's top brands, backed by a 2-year warranty on all products and a flexible 14-day return policy."
        }</p>
        <p>{isAr
          ? "فريقنا من الخبراء متاح دائماً لمساعدتك في اختيار القطع المناسبة وتجميع جهازك المثالي."
          : "Our team of experts is always available to help you choose the right parts and build your perfect rig."
        }</p>
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-3">
        {[
          { num: "10K+", label: isAr ? "عميل سعيد" : "Happy Customers" },
          { num: "5K+", label: isAr ? "منتج" : "Products" },
          { num: "2+", label: isAr ? "سنوات خبرة" : "Years Experience" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-zinc-200 p-6 text-center dark:border-zinc-800">
            <p className="text-3xl font-bold text-blue-600">{stat.num}</p>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
