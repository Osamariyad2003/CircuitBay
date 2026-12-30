"use client";

import { useParams } from "next/navigation";
import Link from "next/link";

export default function ResetPasswordPage() {
  const { locale } = useParams<{ locale: string }>();
  const isAr = locale === "ar";

  return (
    <div className="flex min-h-[calc(100vh-200px)] items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "إعادة تعيين كلمة المرور" : "Reset Password"}
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          {isAr
            ? "يتم التعامل مع إعادة تعيين كلمة المرور تلقائياً عبر صفحة تسجيل الدخول."
            : "Password reset is handled automatically through the sign-in page."}
        </p>
        <Link
          href={`/${locale}/auth/login`}
          className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          {isAr ? "تسجيل الدخول" : "Sign In"}
        </Link>
      </div>
    </div>
  );
}
