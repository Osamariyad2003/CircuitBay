import { type Metadata } from "next";

export const metadata: Metadata = { title: "Returns" };

export default async function ReturnsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const isAr = locale === "ar";

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
        {isAr ? "سياسة الإرجاع" : "Return Policy"}
      </h1>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            {isAr ? "سياسة الإرجاع خلال 14 يوماً" : "14-Day Return Policy"}
          </h2>
          <p className="mt-2">
            {isAr
              ? "يمكنك إرجاع أي منتج خلال 14 يوماً من تاريخ الاستلام بشرط أن يكون في حالته الأصلية وعبوته الأصلية."
              : "You may return any product within 14 days of receiving it, provided it is in its original condition and packaging."}
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            {isAr ? "كيفية الإرجاع" : "How to Return"}
          </h2>
          <ol className="mt-2 list-decimal space-y-1 ps-5">
            <li>{isAr ? "سجل دخول إلى حسابك واذهب إلى طلباتي" : "Log in to your account and go to My Orders"}</li>
            <li>{isAr ? "اختر الطلب والمنتج الذي تريد إرجاعه" : "Select the order and the product you want to return"}</li>
            <li>{isAr ? "اختر سبب الإرجاع" : "Select the reason for the return"}</li>
            <li>{isAr ? "ستحصل على رقم RMA وتعليمات الشحن" : "You'll receive an RMA number and shipping instructions"}</li>
            <li>{isAr ? "أرسل المنتج في عبوته الأصلية" : "Ship the product in its original packaging"}</li>
          </ol>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            {isAr ? "استثناءات" : "Exceptions"}
          </h2>
          <ul className="mt-2 space-y-1">
            {(isAr
              ? ["البرامج والمنتجات الرقمية غير قابلة للإرجاع", "المنتجات المستعملة أو التالفة لا يمكن إرجاعها", "يجب إرفاق جميع الملحقات والكابلات الأصلية"]
              : ["Software and digital products are non-returnable", "Used or damaged products cannot be returned", "All original accessories and cables must be included"]
            ).map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-0.5 text-red-500">×</span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            {isAr ? "استرداد الأموال" : "Refunds"}
          </h2>
          <p className="mt-2">
            {isAr
              ? "يتم معالجة المبالغ المستردة خلال 5-7 أيام عمل بعد استلام المنتج المرتجع وفحصه."
              : "Refunds are processed within 5-7 business days after the returned product is received and inspected."}
          </p>
        </div>
      </div>
    </div>
  );
}
