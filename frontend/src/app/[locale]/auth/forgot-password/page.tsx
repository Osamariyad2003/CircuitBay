"use client";

import { useParams } from "next/navigation";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const { locale } = useParams<{ locale: string }>();
  const isAr = locale === "ar";

  return (
    <div className="flex min-h-[calc(100vh-200px)] items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/30">
          <svg className="h-8 w-8 text-blue-600" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
          </svg>
        </div>
        <h1 className="mt-4 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "نسيت كلمة المرور؟" : "Forgot Password?"}
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          {isAr
            ? "تتم إدارة تسجيل الدخول عبر حساب Google. لإعادة تعيين كلمة مرورك، استخدم إعدادات أمان حساب Google الخاص بك."
            : "CircuitBay uses Google Sign-In. To reset your password, manage it directly in your Google account security settings."}
        </p>
        <Link
          href={`/${locale}/auth/login`}
          className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          {isAr ? "الذهاب لتسجيل الدخول" : "Go to Sign In"}
        </Link>
      </div>
    </div>
  );
}
