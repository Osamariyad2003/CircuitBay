"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import { useAuthStore } from "@/store/auth.store";

const menuItems = {
  en: [
    { icon: "📦", label: "My Orders", href: "orders", desc: "Track and manage your orders" },
    { icon: "❤️", label: "Wishlist", href: "wishlist", desc: "Products you've saved" },
    { icon: "📍", label: "Addresses", href: "addresses", desc: "Manage shipping addresses" },
    { icon: "🔔", label: "Alerts", href: "alerts", desc: "Price drop & restock notifications" },
    { icon: "⚙️", label: "Settings", href: "settings", desc: "Account preferences" },
  ],
  ar: [
    { icon: "📦", label: "طلباتي", href: "orders", desc: "تتبع وإدارة طلباتك" },
    { icon: "❤️", label: "المفضلة", href: "wishlist", desc: "المنتجات المحفوظة" },
    { icon: "📍", label: "العناوين", href: "addresses", desc: "إدارة عناوين الشحن" },
    { icon: "🔔", label: "التنبيهات", href: "alerts", desc: "إشعارات انخفاض الأسعار وتوفر المنتجات" },
    { icon: "⚙️", label: "الإعدادات", href: "settings", desc: "تفضيلات الحساب" },
  ],
};

export default function AccountPage() {
  const { locale } = useParams<{ locale: string }>();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { signOut } = useClerk();
  const isAr = locale === "ar";
  const items = isAr ? menuItems.ar : menuItems.en;

  const displayName = user?.fullName || (isAr ? "مستخدم" : "Guest");
  const displayEmail = user?.email || "";
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
        {isAr ? "حسابي" : "My Account"}
      </h1>

      {/* Profile card */}
      <div className="mt-6 flex items-center justify-between rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold text-blue-600 dark:bg-blue-900/30">
            {initial}
          </div>
          <div>
            <p className="font-semibold text-zinc-900 dark:text-zinc-50">{displayName}</p>
            {displayEmail && <p className="text-sm text-zinc-500 dark:text-zinc-400">{displayEmail}</p>}
          </div>
        </div>
        {user && (
          <button
            onClick={() => signOut({ redirectUrl: `/${locale}` })}
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {isAr ? "تسجيل الخروج" : "Sign Out"}
          </button>
        )}
      </div>

      {/* Menu grid */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {items.map((item) => (
          <Link
            key={item.href}
            href={`/${locale}/account/${item.href}`}
            className="flex items-start gap-4 rounded-xl border border-zinc-200 p-5 transition-all hover:border-blue-300 hover:shadow-sm dark:border-zinc-800 dark:hover:border-blue-700"
          >
            <span className="text-2xl">{item.icon}</span>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{item.label}</h3>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{item.desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
