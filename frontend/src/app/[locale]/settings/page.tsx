"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth.store";
import { useAddressStore, type Address } from "@/store/addresses.store";
import { authApi, ApiError } from "@/lib/api/services";

const t = {
  en: {
    settings: "Settings",
    profile: "Profile",
    addresses: "Addresses",
    security: "Security",
    preferences: "Preferences",
    fullName: "Full Name",
    email: "Email",
    phone: "Phone",
    save: "Save Changes",
    saving: "Saving...",
    saved: "Changes saved",
    cancel: "Cancel",
    addAddress: "Add Address",
    editAddress: "Edit",
    deleteAddress: "Delete",
    setDefault: "Set as Default",
    default: "Default",
    label: "Label",
    street: "Street Address",
    city: "City",
    country: "Country",
    currentPassword: "Current Password",
    newPassword: "New Password",
    confirmPassword: "Confirm Password",
    changePassword: "Change Password",
    changing: "Changing...",
    passwordChanged: "Password changed successfully",
    passwordMismatch: "Passwords don't match",
    language: "Language",
    theme: "Appearance",
    light: "Light",
    dark: "Dark",
    system: "System",
    emailNotifications: "Email Notifications",
    orderUpdates: "Order updates",
    orderUpdatesDesc: "Get notified when your order status changes",
    promotions: "Promotions & deals",
    promotionsDesc: "Receive exclusive offers and discount codes",
    newsletter: "Newsletter",
    newsletterDesc: "Weekly tech news and product highlights",
    backToHome: "Back to Home",
    signInRequired: "Please sign in to access settings",
    signIn: "Sign In",
    deleteAccount: "Delete Account",
    deleteAccountDesc: "Permanently delete your account and all associated data",
    dangerZone: "Danger Zone",
    addressLabel: "Address label (e.g. Home, Office)",
  },
  ar: {
    settings: "الإعدادات",
    profile: "الملف الشخصي",
    addresses: "العناوين",
    security: "الأمان",
    preferences: "التفضيلات",
    fullName: "الاسم الكامل",
    email: "البريد الإلكتروني",
    phone: "رقم الهاتف",
    save: "حفظ التغييرات",
    saving: "جارٍ الحفظ...",
    saved: "تم الحفظ",
    cancel: "إلغاء",
    addAddress: "إضافة عنوان",
    editAddress: "تعديل",
    deleteAddress: "حذف",
    setDefault: "تعيين كافتراضي",
    default: "افتراضي",
    label: "التسمية",
    street: "العنوان",
    city: "المدينة",
    country: "الدولة",
    currentPassword: "كلمة المرور الحالية",
    newPassword: "كلمة المرور الجديدة",
    confirmPassword: "تأكيد كلمة المرور",
    changePassword: "تغيير كلمة المرور",
    changing: "جارٍ التغيير...",
    passwordChanged: "تم تغيير كلمة المرور",
    passwordMismatch: "كلمتا المرور غير متطابقتين",
    language: "اللغة",
    theme: "المظهر",
    light: "فاتح",
    dark: "داكن",
    system: "النظام",
    emailNotifications: "إشعارات البريد الإلكتروني",
    orderUpdates: "تحديثات الطلبات",
    orderUpdatesDesc: "إشعار عند تغيير حالة طلبك",
    promotions: "العروض والخصومات",
    promotionsDesc: "احصل على عروض حصرية وأكواد خصم",
    newsletter: "النشرة الإخبارية",
    newsletterDesc: "أخبار التقنية وأبرز المنتجات أسبوعياً",
    backToHome: "العودة للرئيسية",
    signInRequired: "يرجى تسجيل الدخول للوصول إلى الإعدادات",
    signIn: "تسجيل الدخول",
    deleteAccount: "حذف الحساب",
    deleteAccountDesc: "حذف حسابك وجميع البيانات المرتبطة نهائياً",
    dangerZone: "منطقة الخطر",
    addressLabel: "تسمية العنوان (مثل: المنزل، المكتب)",
  },
};

type Tab = "profile" | "addresses" | "security" | "preferences";

export default function SettingsPage() {
  const params = useParams();
  const router = useRouter();
  const locale = (params?.locale as string) || "en";
  const isAr = locale === "ar";
  const labels = isAr ? t.ar : t.en;

  const user = useAuthStore((s) => s.user);
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [activeTab, setActiveTab] = useState<Tab>("profile");

  if (!mounted) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-64 rounded-lg bg-zinc-100 dark:bg-zinc-900" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center sm:px-6">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
          <svg className="h-7 w-7 text-zinc-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
          </svg>
        </div>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{labels.signInRequired}</p>
        <Link
          href={`/${locale}/auth/login`}
          className="mt-4 inline-block rounded-md bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
        >
          {labels.signIn}
        </Link>
      </div>
    );
  }

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    {
      key: "profile",
      label: labels.profile,
      icon: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
        </svg>
      ),
    },
    {
      key: "addresses",
      label: labels.addresses,
      icon: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
        </svg>
      ),
    },
    {
      key: "security",
      label: labels.security,
      icon: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
        </svg>
      ),
    },
    {
      key: "preferences",
      label: labels.preferences,
      icon: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75" />
        </svg>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
        <Link href={`/${locale}`} className="hover:text-zinc-900 dark:hover:text-zinc-100">
          {labels.backToHome}
        </Link>
        <svg className="h-3.5 w-3.5 rtl:rotate-180" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
        </svg>
        <span className="text-zinc-900 dark:text-zinc-100">{labels.settings}</span>
      </nav>

      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{labels.settings}</h1>

      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        {/* Sidebar tabs */}
        <nav className="flex gap-1 overflow-x-auto lg:w-56 lg:shrink-0 lg:flex-col">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Content */}
        <div className="min-w-0 flex-1">
          {activeTab === "profile" && <ProfileSection locale={locale} />}
          {activeTab === "addresses" && <AddressesSection locale={locale} />}
          {activeTab === "security" && <SecuritySection locale={locale} />}
          {activeTab === "preferences" && <PreferencesSection locale={locale} />}
        </div>
      </div>
    </div>
  );
}

function ProfileSection({ locale }: { locale: string }) {
  const isAr = locale === "ar";
  const labels = isAr ? t.ar : t.en;
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    authApi.me().then((profile) => {
      setPhone(profile.phone || "");
      setFullName(profile.fullName);
    }).catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/auth/profile`,
        {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fullName, phone }),
        }
      );
      if (user) setUser({ ...user, fullName });
      setMessage(labels.saved);
    } catch {
      setMessage("Error saving changes");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="border-b border-zinc-100 px-6 py-4 dark:border-zinc-800">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">{labels.profile}</h2>
      </div>
      <form onSubmit={handleSave} className="space-y-5 px-6 py-5">
        {/* Avatar placeholder */}
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 text-xl font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            {user?.fullName?.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{user?.fullName}</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{user?.email}</p>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {labels.fullName}
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {labels.email}
          </label>
          <input
            type="email"
            value={user?.email || ""}
            disabled
            className="w-full rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {labels.phone}
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            placeholder="+962 7XX XXX XXXX"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
          >
            {saving ? labels.saving : labels.save}
          </button>
          {message && (
            <span className="text-sm text-green-600 dark:text-green-400">{message}</span>
          )}
        </div>
      </form>
    </div>
  );
}

function AddressesSection({ locale }: { locale: string }) {
  const isAr = locale === "ar";
  const labels = isAr ? t.ar : t.en;
  const { addresses, addAddress, removeAddress, setDefault } = useAddressStore();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    label: "",
    fullName: "",
    phone: "",
    street: "",
    city: "",
    country: "Jordan",
    isDefault: false,
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addAddress(form);
    setForm({ label: "", fullName: "", phone: "", street: "", city: "", country: "Jordan", isDefault: false });
    setShowForm(false);
  };

  return (
    <div className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4 dark:border-zinc-800">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">{labels.addresses}</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
        >
          {showForm ? labels.cancel : `+ ${labels.addAddress}`}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="space-y-4 border-b border-zinc-100 px-6 py-5 dark:border-zinc-800">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                {labels.label}
              </label>
              <input
                type="text"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                placeholder={labels.addressLabel}
                required
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                {labels.fullName}
              </label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {labels.phone}
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {labels.street}
            </label>
            <input
              type="text"
              value={form.street}
              onChange={(e) => setForm({ ...form, street: e.target.value })}
              required
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                {labels.city}
              </label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                required
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                {labels.country}
              </label>
              <input
                type="text"
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
          >
            {labels.addAddress}
          </button>
        </form>
      )}

      <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {addresses.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-zinc-400 dark:text-zinc-500">
            {isAr ? "لا توجد عناوين محفوظة" : "No saved addresses"}
          </div>
        ) : (
          addresses.map((addr) => (
            <div key={addr.id} className="flex items-start justify-between gap-4 px-6 py-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{addr.label}</p>
                  {addr.isDefault && (
                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                      {labels.default}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
                  {addr.fullName} &middot; {addr.phone}
                </p>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  {addr.street}, {addr.city}, {addr.country}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {!addr.isDefault && (
                  <button
                    onClick={() => setDefault(addr.id)}
                    className="text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                  >
                    {labels.setDefault}
                  </button>
                )}
                <button
                  onClick={() => removeAddress(addr.id)}
                  className="text-xs text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                >
                  {labels.deleteAddress}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function SecuritySection({ locale }: { locale: string }) {
  const isAr = locale === "ar";
  const labels = isAr ? t.ar : t.en;

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (newPassword !== confirmPw) {
      setError(labels.passwordMismatch);
      return;
    }

    setSaving(true);
    try {
      await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/auth/change-password`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ currentPassword, newPassword }),
        }
      );
      setMessage(labels.passwordChanged);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPw("");
    } catch {
      setError("Failed to change password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="border-b border-zinc-100 px-6 py-4 dark:border-zinc-800">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">{labels.changePassword}</h2>
        </div>
        <form onSubmit={handleChangePassword} className="space-y-4 px-6 py-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {labels.currentPassword}
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {labels.newPassword}
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {labels.confirmPassword}
            </label>
            <input
              type="password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              required
              className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          {message && <p className="text-sm text-green-600 dark:text-green-400">{message}</p>}

          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
          >
            {saving ? labels.changing : labels.changePassword}
          </button>
        </form>
      </div>

      {/* Danger zone */}
      <div className="rounded-lg border border-red-200 bg-white dark:border-red-900/50 dark:bg-zinc-950">
        <div className="border-b border-red-100 px-6 py-4 dark:border-red-900/30">
          <h2 className="text-base font-semibold text-red-600 dark:text-red-400">{labels.dangerZone}</h2>
        </div>
        <div className="flex items-center justify-between px-6 py-5">
          <div>
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{labels.deleteAccount}</p>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{labels.deleteAccountDesc}</p>
          </div>
          <button className="rounded-md border border-red-300 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950">
            {labels.deleteAccount}
          </button>
        </div>
      </div>
    </div>
  );
}

function PreferencesSection({ locale }: { locale: string }) {
  const isAr = locale === "ar";
  const labels = isAr ? t.ar : t.en;
  const router = useRouter();

  const [theme, setTheme] = useState<"light" | "dark" | "system">("system");
  const [notifications, setNotifications] = useState({
    orderUpdates: true,
    promotions: false,
    newsletter: false,
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      const stored = localStorage.getItem("circuitbay-theme") || "system";
      setTheme(stored as "light" | "dark" | "system");

      const storedNotifs = localStorage.getItem("circuitbay-notifications");
      if (storedNotifs) {
        try { setNotifications(JSON.parse(storedNotifs)); } catch {}
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleThemeChange = (value: "light" | "dark" | "system") => {
    setTheme(value);
    localStorage.setItem("circuitbay-theme", value);
    const root = document.documentElement;
    if (value === "dark") {
      root.classList.add("dark");
    } else if (value === "light") {
      root.classList.remove("dark");
    } else {
      if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
        root.classList.add("dark");
      } else {
        root.classList.remove("dark");
      }
    }
  };

  const handleNotificationChange = (key: keyof typeof notifications) => {
    const updated = { ...notifications, [key]: !notifications[key] };
    setNotifications(updated);
    localStorage.setItem("circuitbay-notifications", JSON.stringify(updated));
  };

  return (
    <div className="space-y-6">
      {/* Language */}
      <div className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="border-b border-zinc-100 px-6 py-4 dark:border-zinc-800">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">{labels.language}</h2>
        </div>
        <div className="px-6 py-5">
          <div className="flex gap-3">
            <button
              onClick={() => router.push(`/en/settings`)}
              className={`rounded-md border px-4 py-2 text-sm font-medium transition-colors ${
                !isAr
                  ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
                  : "border-zinc-200 text-zinc-700 hover:border-zinc-300 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-600"
              }`}
            >
              English
            </button>
            <button
              onClick={() => router.push(`/ar/settings`)}
              className={`rounded-md border px-4 py-2 text-sm font-medium transition-colors ${
                isAr
                  ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
                  : "border-zinc-200 text-zinc-700 hover:border-zinc-300 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-600"
              }`}
            >
              العربية
            </button>
          </div>
        </div>
      </div>

      {/* Theme */}
      <div className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="border-b border-zinc-100 px-6 py-4 dark:border-zinc-800">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">{labels.theme}</h2>
        </div>
        <div className="px-6 py-5">
          <div className="flex gap-3">
            {(["light", "dark", "system"] as const).map((value) => (
              <button
                key={value}
                onClick={() => handleThemeChange(value)}
                className={`flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium transition-colors ${
                  theme === value
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
                    : "border-zinc-200 text-zinc-700 hover:border-zinc-300 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-600"
                }`}
              >
                {value === "light" && (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
                  </svg>
                )}
                {value === "dark" && (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
                  </svg>
                )}
                {value === "system" && (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25A2.25 2.25 0 0 1 5.25 3h13.5A2.25 2.25 0 0 1 21 5.25Z" />
                  </svg>
                )}
                {labels[value]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="border-b border-zinc-100 px-6 py-4 dark:border-zinc-800">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">{labels.emailNotifications}</h2>
        </div>
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {([
            { key: "orderUpdates" as const, title: labels.orderUpdates, desc: labels.orderUpdatesDesc },
            { key: "promotions" as const, title: labels.promotions, desc: labels.promotionsDesc },
            { key: "newsletter" as const, title: labels.newsletter, desc: labels.newsletterDesc },
          ]).map((item) => (
            <div key={item.key} className="flex items-center justify-between px-6 py-4">
              <div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{item.title}</p>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{item.desc}</p>
              </div>
              <button
                role="switch"
                aria-checked={notifications[item.key]}
                onClick={() => handleNotificationChange(item.key)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                  notifications[item.key]
                    ? "bg-zinc-900 dark:bg-white"
                    : "bg-zinc-200 dark:bg-zinc-700"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform dark:bg-zinc-900 ${
                    notifications[item.key]
                      ? "translate-x-5 rtl:-translate-x-5"
                      : "translate-x-0.5 rtl:-translate-x-0.5"
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
