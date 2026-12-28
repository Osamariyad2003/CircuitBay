"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useToastStore } from "@/store/toast.store";
import { authApi } from "@/lib/api/services";

export default function ResetPasswordPage() {
  const { locale } = useParams<{ locale: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const addToast = useToastStore((s) => s.addToast);
  const isAr = locale === "ar";

  const emailParam = searchParams.get("email") ?? "";
  const tokenParam = searchParams.get("token") ?? "";

  const [email, setEmail] = useState(emailParam);
  const [token, setToken] = useState(tokenParam);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      addToast(isAr ? "كلمات المرور غير متطابقة" : "Passwords do not match", "error");
      return;
    }
    if (password.length < 8) {
      addToast(isAr ? "كلمة المرور يجب أن تكون 8 أحرف على الأقل" : "Password must be at least 8 characters", "error");
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword({ email, token, newPassword: password });
      setDone(true);
      addToast(isAr ? "تم إعادة تعيين كلمة المرور بنجاح" : "Password reset successfully", "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : (isAr ? "فشل إعادة التعيين" : "Reset failed");
      addToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="mx-auto flex max-w-md flex-col px-4 py-16 sm:px-6">
        <div className="rounded-lg border border-green-200 bg-green-50 p-6 text-center dark:border-green-800 dark:bg-green-900/20">
          <svg className="mx-auto h-12 w-12 text-green-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
          </svg>
          <h2 className="mt-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {isAr ? "تم إعادة تعيين كلمة المرور" : "Password Reset"}
          </h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {isAr ? "يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة" : "You can now sign in with your new password."}
          </p>
          <button
            onClick={() => router.push(`/${locale}/auth/login`)}
            className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            {isAr ? "تسجيل الدخول" : "Sign In"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16 sm:px-6">
      <h1 className="text-center text-2xl font-bold text-zinc-900 dark:text-zinc-50">
        {isAr ? "إعادة تعيين كلمة المرور" : "Reset Password"}
      </h1>
      <p className="mt-2 text-center text-sm text-zinc-500 dark:text-zinc-400">
        {isAr ? "أدخل كلمة المرور الجديدة" : "Enter your new password"}
      </p>

      <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
        {!emailParam && (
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
        )}
        {!tokenParam && (
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {isAr ? "رمز التعيين" : "Reset Token"}
            </label>
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              placeholder={isAr ? "الصق الرمز هنا" : "Paste token here"}
            />
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {isAr ? "كلمة المرور الجديدة" : "New Password"}
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {isAr ? "تأكيد كلمة المرور" : "Confirm Password"}
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? (isAr ? "جارٍ التعيين..." : "Resetting...") : (isAr ? "تعيين كلمة المرور" : "Reset Password")}
        </button>
        <p className="text-center text-sm text-zinc-500">
          <Link href={`/${locale}/auth/login`} className="text-blue-600 hover:underline">
            {isAr ? "العودة لتسجيل الدخول" : "Back to Sign In"}
          </Link>
        </p>
      </form>
    </div>
  );
}
