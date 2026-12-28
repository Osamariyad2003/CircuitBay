"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useToastStore } from "@/store/toast.store";
import { apiConfig } from "@/lib/api/config";

export default function ForgotPasswordPage() {
  const { locale } = useParams<{ locale: string }>();
  const addToast = useToastStore((s) => s.addToast);
  const isAr = locale === "ar";
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      await fetch(`${apiConfig.baseUrl}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setSent(true);
      addToast(isAr ? "تم إرسال رابط إعادة التعيين" : "Reset link sent to your email", "success");
    } catch {
      addToast(isAr ? "حدث خطأ" : "Something went wrong", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16 sm:px-6">
      <h1 className="text-center text-2xl font-bold text-zinc-900 dark:text-zinc-50">
        {isAr ? "نسيت كلمة المرور" : "Forgot Password"}
      </h1>
      <p className="mt-2 text-center text-sm text-zinc-500 dark:text-zinc-400">
        {isAr
          ? "أدخل بريدك الإلكتروني وسنرسل لك رابط إعادة التعيين"
          : "Enter your email and we'll send you a reset link"}
      </p>

      {sent ? (
        <div className="mt-8 rounded-lg border border-green-200 bg-green-50 p-6 text-center dark:border-green-800 dark:bg-green-900/20">
          <svg className="mx-auto h-12 w-12 text-green-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
          </svg>
          <h2 className="mt-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {isAr ? "تحقق من بريدك الإلكتروني" : "Check Your Email"}
          </h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {isAr
              ? `إذا كان هناك حساب مرتبط بـ ${email}، سنرسل لك رابط إعادة التعيين.`
              : `If an account exists for ${email}, we've sent a password reset link.`}
          </p>
          <Link
            href={`/${locale}/auth/login`}
            className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            {isAr ? "العودة لتسجيل الدخول" : "Back to Sign In"}
          </Link>
        </div>
      ) : (
        <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {isAr ? "البريد الإلكتروني" : "Email"}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              placeholder="you@example.com"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? (isAr ? "جارٍ الإرسال..." : "Sending...") : (isAr ? "إرسال رابط التعيين" : "Send Reset Link")}
          </button>
          <p className="text-center text-sm text-zinc-500">
            <Link href={`/${locale}/auth/login`} className="text-blue-600 hover:underline">
              {isAr ? "العودة لتسجيل الدخول" : "Back to Sign In"}
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}
