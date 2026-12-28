"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState, useMemo } from "react";
import { useAuthStore } from "@/store/auth.store";
import { useToastStore } from "@/store/toast.store";
import { ApiError } from "@/lib/api/services";

function PasswordStrength({ password }: { password: string }) {
  const { score, label, color } = useMemo(() => {
    let s = 0;
    if (password.length >= 8) s++;
    if (password.length >= 12) s++;
    if (/[A-Z]/.test(password)) s++;
    if (/[0-9]/.test(password)) s++;
    if (/[^A-Za-z0-9]/.test(password)) s++;
    const labels = [
      { label: "", color: "" },
      { label: "Weak", color: "bg-red-500" },
      { label: "Fair", color: "bg-orange-500" },
      { label: "Good", color: "bg-yellow-500" },
      { label: "Strong", color: "bg-green-500" },
      { label: "Very Strong", color: "bg-emerald-500" },
    ];
    return { score: s, ...labels[s] };
  }, [password]);

  if (!password) return null;

  return (
    <div className="mt-2">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= score ? color : "bg-zinc-200 dark:bg-zinc-700"}`} />
        ))}
      </div>
      <p className={`mt-1 text-[11px] ${score <= 1 ? "text-red-500" : score <= 2 ? "text-orange-500" : score <= 3 ? "text-yellow-600" : "text-green-600"}`}>
        {label}
      </p>
    </div>
  );
}

export default function RegisterPage() {
  const { locale } = useParams<{ locale: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect");
  const register = useAuthStore((s) => s.register);
  const addToast = useToastStore((s) => s.addToast);
  const isAr = locale === "ar";
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", password: "", confirm: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [agreed, setAgreed] = useState(false);

  const update = (field: string, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: "" }));
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.firstName.trim()) errs.firstName = isAr ? "الاسم الأول مطلوب" : "First name is required";
    if (!form.lastName.trim()) errs.lastName = isAr ? "الاسم الأخير مطلوب" : "Last name is required";
    if (!form.email.trim()) errs.email = isAr ? "البريد الإلكتروني مطلوب" : "Email is required";
    if (form.password.length < 8) errs.password = isAr ? "كلمة المرور يجب أن تكون 8 أحرف على الأقل" : "Password must be at least 8 characters";
    if (form.password !== form.confirm) errs.confirm = isAr ? "كلمات المرور غير متطابقة" : "Passwords do not match";
    if (form.phone.trim() && !/^(\+962|07)\d{8}$/.test(form.phone.trim())) errs.phone = isAr ? "رقم هاتف أردني غير صالح" : "Invalid Jordanian phone number";
    setErrors(errs);
    return Object.keys(errs).length === 0;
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
                ? "أنشئ حسابك واحصل على أفضل أسعار الإلكترونيات في الأردن مع توصيل سريع وضمان شامل."
                : "Create your account and get access to the best electronics deals in Jordan with fast delivery and comprehensive warranty."}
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

      {/* Right form panel */}
      <div className="flex w-full items-center justify-center px-4 py-12 sm:px-8 lg:w-1/2">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="mb-8 lg:hidden">
            <Link href={`/${locale}`} className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
              Circuit<span className="text-blue-600">Bay</span>
            </Link>
          </div>

          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            {isAr ? "إنشاء حساب" : "Create Account"}
          </h1>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            {isAr ? "لديك حساب بالفعل؟" : "Already have an account?"}{" "}
            <Link href={`/${locale}/auth/login${redirectTo ? `?redirect=${redirectTo}` : ""}`} className="font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
              {isAr ? "سجل دخول" : "Sign in"}
            </Link>
          </p>

          {/* Social login buttons */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button type="button" className="flex items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800">
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Google
            </button>
            <button type="button" className="flex items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800">
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
              </svg>
              Apple
            </button>
          </div>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-zinc-200 dark:border-zinc-700" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-zinc-400 dark:bg-zinc-950 dark:text-zinc-500">
                {isAr ? "أو بالبريد الإلكتروني" : "or continue with email"}
              </span>
            </div>
          </div>

          <form className="space-y-4" onSubmit={async (e) => {
            e.preventDefault();
            if (!validate()) return;
            setLoading(true);
            try {
              await register({
                email: form.email,
                password: form.password,
                fullName: `${form.firstName.trim()} ${form.lastName.trim()}`,
                phone: form.phone || undefined,
              });
              addToast(isAr ? "تم إنشاء الحساب بنجاح" : "Account created successfully", "success");
              router.push(redirectTo ? `/${locale}/${redirectTo}` : `/${locale}`);
            } catch (err: unknown) {
              if (err instanceof ApiError && err.status === 409) {
                setErrors({ email: isAr ? "هذا البريد مسجّل بالفعل. سجّل دخولك بدلاً من ذلك." : "This email is already registered. Try signing in instead." });
              } else {
                const msg = err instanceof Error ? err.message : (isAr ? "فشل إنشاء الحساب" : "Registration failed");
                addToast(msg, "error");
              }
            } finally {
              setLoading(false);
            }
          }}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  {isAr ? "الاسم الأول" : "First Name"}
                </label>
                <input type="text" value={form.firstName} onChange={(e) => update("firstName", e.target.value)} className={`mt-1 w-full rounded-lg border bg-zinc-50 px-4 py-2.5 text-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-800 ${errors.firstName ? "border-red-500" : "border-zinc-300 dark:border-zinc-700"}`} />
                {errors.firstName && <p className="mt-1 text-xs text-red-500">{errors.firstName}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  {isAr ? "الاسم الأخير" : "Last Name"}
                </label>
                <input type="text" value={form.lastName} onChange={(e) => update("lastName", e.target.value)} className={`mt-1 w-full rounded-lg border bg-zinc-50 px-4 py-2.5 text-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-800 ${errors.lastName ? "border-red-500" : "border-zinc-300 dark:border-zinc-700"}`} />
                {errors.lastName && <p className="mt-1 text-xs text-red-500">{errors.lastName}</p>}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                {isAr ? "البريد الإلكتروني" : "Email"}
              </label>
              <div className="relative mt-1">
                <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3.5">
                  <svg className="h-4 w-4 text-zinc-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
                  </svg>
                </div>
                <input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} className={`w-full rounded-lg border bg-zinc-50 py-2.5 pe-4 ps-10 text-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-800 ${errors.email ? "border-red-500" : "border-zinc-300 dark:border-zinc-700"}`} placeholder="you@example.com" />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-red-500">
                  {errors.email}{" "}
                  {errors.email.includes("already") || errors.email.includes("مسجّل") ? (
                    <Link href={`/${locale}/auth/login${redirectTo ? `?redirect=${redirectTo}` : ""}`} className="font-semibold text-blue-600 underline">
                      {isAr ? "تسجيل الدخول" : "Sign in"}
                    </Link>
                  ) : null}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                {isAr ? "رقم الهاتف" : "Phone"} <span className="text-zinc-400">({isAr ? "اختياري" : "optional"})</span>
              </label>
              <div className="relative mt-1">
                <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3.5">
                  <svg className="h-4 w-4 text-zinc-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 0 0 6 3.75v16.5a2.25 2.25 0 0 0 2.25 2.25h7.5A2.25 2.25 0 0 0 18 20.25V3.75a2.25 2.25 0 0 0-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3" />
                  </svg>
                </div>
                <input type="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} className={`w-full rounded-lg border bg-zinc-50 py-2.5 pe-4 ps-10 text-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-800 ${errors.phone ? "border-red-500" : "border-zinc-300 dark:border-zinc-700"}`} placeholder="07XXXXXXXX" />
              </div>
              {errors.phone ? <p className="mt-1 text-xs text-red-500">{errors.phone}</p> : <p className="mt-1 text-xs text-zinc-400">{isAr ? "مثال: 0791234567 أو +96279123456" : "e.g. 0791234567 or +96279123456"}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                {isAr ? "كلمة المرور" : "Password"}
              </label>
              <div className="relative mt-1">
                <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3.5">
                  <svg className="h-4 w-4 text-zinc-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                  </svg>
                </div>
                <input type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => update("password", e.target.value)} className={`w-full rounded-lg border bg-zinc-50 py-2.5 pe-10 ps-10 text-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-800 ${errors.password ? "border-red-500" : "border-zinc-300 dark:border-zinc-700"}`} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 end-0 flex items-center pe-3 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300">
                  {showPassword ? (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
                  ) : (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>
                  )}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password}</p>}
              <PasswordStrength password={form.password} />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                {isAr ? "تأكيد كلمة المرور" : "Confirm Password"}
              </label>
              <div className="relative mt-1">
                <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3.5">
                  <svg className="h-4 w-4 text-zinc-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                  </svg>
                </div>
                <input type={showConfirm ? "text" : "password"} value={form.confirm} onChange={(e) => update("confirm", e.target.value)} className={`w-full rounded-lg border bg-zinc-50 py-2.5 pe-10 ps-10 text-sm transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-800 ${errors.confirm ? "border-red-500" : "border-zinc-300 dark:border-zinc-700"}`} />
                <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute inset-y-0 end-0 flex items-center pe-3 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300">
                  {showConfirm ? (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>
                  ) : (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>
                  )}
                </button>
              </div>
              {errors.confirm && <p className="mt-1 text-xs text-red-500">{errors.confirm}</p>}
              {form.confirm && form.password === form.confirm && !errors.confirm && (
                <p className="mt-1 flex items-center gap-1 text-xs text-green-600">
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>
                  {isAr ? "كلمات المرور متطابقة" : "Passwords match"}
                </p>
              )}
            </div>

            <div className="flex items-start gap-2">
              <input
                type="checkbox"
                id="terms"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 rounded border-zinc-300 text-blue-600 focus:ring-blue-500 dark:border-zinc-600"
              />
              <label htmlFor="terms" className="text-xs text-zinc-500 dark:text-zinc-400">
                {isAr ? "أوافق على " : "I agree to the "}
                <span className="text-blue-600 hover:underline cursor-pointer">{isAr ? "الشروط والأحكام" : "Terms & Conditions"}</span>
                {isAr ? " و" : " and "}
                <span className="text-blue-600 hover:underline cursor-pointer">{isAr ? "سياسة الخصوصية" : "Privacy Policy"}</span>
              </label>
            </div>

            <button type="submit" disabled={loading || !agreed} className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow-md active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100">
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  {isAr ? "جارٍ الإنشاء..." : "Creating..."}
                </span>
              ) : (isAr ? "إنشاء الحساب" : "Create Account")}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
