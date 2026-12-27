import type { Metadata } from "next";
import { Inter, Cairo } from "next/font/google";
import { notFound } from "next/navigation";
import { locales, localeDirection, type Locale } from "@/lib/i18n/config";
import "../globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CircuitBay — Electronics & PC Hardware",
    template: "%s | CircuitBay",
  },
  description:
    "Jordan's premier destination for electronics, PC components, and custom builds.",
};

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
  const fontClass = locale === "ar" ? cairo.variable : inter.variable;

  return (
    <html lang={locale} dir={dir} className={`${inter.variable} ${cairo.variable} h-full antialiased`}>
      <body
        className={`min-h-full flex flex-col font-sans ${fontClass}`}
        style={{ fontFamily: locale === "ar" ? "var(--font-cairo), sans-serif" : "var(--font-inter), sans-serif" }}
      >
        {children}
      </body>
    </html>
  );
}
