"use client";

import { useSignUp } from "@clerk/nextjs/legacy";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useState } from "react";

export default function RegisterPage() {
  const { locale } = useParams<{ locale: string }>();
  const { signUp, isLoaded } = useSignUp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isAr = locale === "ar";

  const handleGoogleSignUp = async () => {
    if (!isLoaded || !signUp) return;
    setLoading(true);
    setError(null);
    try {
      await signUp.authenticateWithRedirect({
        strategy: "oauth_google",
        redirectUrl: "/sso-callback",
        redirectUrlComplete: `/${locale}`,
      });
    } catch {
      setLoading(false);
      setError(
        isAr
          ? "فشل إنشاء الحساب عبر Google. يرجى المحاولة مرة أخرى."
          : "Google sign-up failed. Please try again.",
      );
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-200px)]">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-700">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white/20" />
          <div className="absolute bottom-24 left-12 h-64 w-64 rounded-full bg-white/10" />
          <div className="absolute top-1/3 right-1/4 h-48 w-48 rounded-full bg-white/10" />
        </div>
        <div className="relative z-10 flex flex-col justify-between p-12">
          <Link href={`/${locale}`} className="text-2xl font-bold text-white">
            Circuit<span className="text-purple-200">Bay</span>
          </Link>
          <div className="max-w-md">
            <h2 className="text-3xl font-bold text-white leading-tight">
              {isAr ? "انضم إلى CircuitBay" : "Join CircuitBay"}
            </h2>
            <p className="mt-3 text-base text-purple-100/80 leading-relaxed">
              {isAr
                ? "سجّل بحساب Google الخاص بك واحصل على أفضل أسعار الإلكترونيات في الأردن مع توصيل سريع وضمان شامل."
                : "Sign up with your Google account and get access to the best electronics deals in Jordan with fast delivery and comprehensive warranty."}
            </p>
            <div className="mt-8 space-y-3">
              {[
                { icon: "✓", text: isAr ? "تتبع الطلبات في الوقت الحقيقي" : "Real-time order tracking" },
                { icon: "✓", text: isAr ? "احفظ المنتجات المفضلة" : "Save your wishlist" },
                { icon: "✓", text: isAr ? "عروض حصرية للأعضاء" : "Exclusive member deals" },
                { icon: "✓", text: isAr ? "خدمة ما بعد البيع" : "After-sales support" },
              ].map((f) => (
                <div key={f.text} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-xs font-bold text-white">{f.icon}</span>
                  <span className="text-sm text-white/80">{f.text}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-purple-200/50">
            &copy; {new Date().getFullYear()} CircuitBay
          </p>
        </div>
      </div>

      {/* Right panel — custom Google sign-up */}
      <div className="flex w-full items-center justify-center px-4 py-12 sm:px-8 lg:w-1/2">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="mb-8 lg:hidden">
            <Link href={`/${locale}`} className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
              Circuit<span className="text-blue-600">Bay</span>
            </Link>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
              {isAr ? "إنشاء حساب" : "Create account"}
            </h1>
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              {isAr
                ? "سجّل بحساب Google للبدء"
                : "Sign up with Google to get started"}
            </p>

            <button
              onClick={handleGoogleSignUp}
              disabled={!isLoaded || loading}
              className="mt-8 flex w-full items-center justify-center gap-3 rounded-lg border border-zinc-300 bg-white px-4 py-3 text-sm font-medium text-zinc-700 shadow-sm transition-all hover:bg-zinc-50 hover:shadow disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {loading ? (
                <svg className="h-5 w-5 animate-spin text-zinc-400" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
              )}
              {loading
                ? (isAr ? "جارٍ التوجيه..." : "Redirecting...")
                : (isAr ? "التسجيل بحساب Google" : "Sign up with Google")}
            </button>

            {error && (
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-center text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-400">
                {error}
              </p>
            )}

            <p className="mt-5 text-center text-[11px] text-zinc-400 dark:text-zinc-500 leading-relaxed">
              {isAr
                ? "بالتسجيل، أنت توافق على شروط الخدمة وسياسة الخصوصية"
                : "By signing up, you agree to our Terms of Service and Privacy Policy"}
            </p>

            <div className="mt-5 text-center text-xs text-zinc-400 dark:text-zinc-500">
              {isAr ? "لديك حساب؟ " : "Already have an account? "}
              <Link href={`/${locale}/auth/login`} className="font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
                {isAr ? "سجّل دخولك" : "Sign in"}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
