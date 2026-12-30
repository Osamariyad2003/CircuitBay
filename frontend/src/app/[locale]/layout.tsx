import { Suspense } from "react";
import { notFound } from "next/navigation";
import { locales, localeDirection, type Locale } from "@/lib/i18n/config";
import { LocaleHtmlAttributes } from "./locale-html-attributes";
import { Header } from "@/components/layout/header";
import { CategoryNav } from "@/components/layout/category-nav";
import { Footer } from "@/components/layout/footer";
import { ToastContainer } from "@/components/ui/toast-container";
import { WhatsAppButton } from "@/components/whatsapp-button";

export const instant = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!locales.includes(locale as Locale)) {
    notFound();
  }

  const dir = localeDirection[locale as Locale];

  return (
    <>
      <LocaleHtmlAttributes locale={locale} dir={dir} />
      <Header locale={locale} />
      <CategoryNav locale={locale} />
      <div className="flex-1">
        {children}
      </div>
      <Footer locale={locale} />
      <ToastContainer />
      {/* useParams suspends on routes like /products/[slug] */}
      <Suspense>
        <WhatsAppButton />
      </Suspense>
    </>
  );
}
