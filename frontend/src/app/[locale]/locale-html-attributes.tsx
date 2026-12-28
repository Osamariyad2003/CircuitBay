"use client";

import { useEffect } from "react";

export function LocaleHtmlAttributes({ locale, dir }: { locale: string; dir: "ltr" | "rtl" }) {
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
    document.body.style.fontFamily =
      dir === "rtl" ? "var(--font-cairo), sans-serif" : "var(--font-inter), sans-serif";
  }, [locale, dir]);

  return null;
}
