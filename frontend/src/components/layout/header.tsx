"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { useUser, useClerk } from "@clerk/nextjs";
import { useCartStore } from "@/store/cart.store";
import { useWishlistStore } from "@/store/wishlist.store";

const t = {
  en: {
    search: "Search products...",
    cart: "Cart",
    signIn: "Sign In",
    account: "Account",
    orders: "Orders",
    wishlist: "Wishlist",
    addresses: "Addresses",
    signOut: "Sign Out",
    menu: "Menu",
    free: "Free shipping on orders over 100 JOD",
    hotline: "Call us: 06-400-1234",
  },
  ar: {
    search: "ابحث عن منتجات...",
    cart: "السلة",
    signIn: "تسجيل الدخول",
    account: "حسابي",
    orders: "طلباتي",
    wishlist: "المفضلة",
    addresses: "العناوين",
    signOut: "تسجيل الخروج",
    menu: "القائمة",
    free: "شحن مجاني للطلبات فوق 100 دينار",
    hotline: "اتصل بنا: 06-400-1234",
  },
};

export function Header({ locale }: { locale: string }) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const isAr = locale === "ar";
  const labels = isAr ? t.ar : t.en;

  const { isSignedIn, user } = useUser();
  const { signOut } = useClerk();
  const cartCount = useCartStore((s) => s.totalItems);
  const wishlistCount = useWishlistStore((s) => s.items.length);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/${locale}/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const userInitial = user?.fullName?.charAt(0)?.toUpperCase() || user?.firstName?.charAt(0)?.toUpperCase() || "U";

  const desktopNav = isAr
    ? [
        { name: "المكونات", href: `/${locale}/products?category=components` },
        { name: "أجهزة محمولة", href: `/${locale}/products?category=laptops` },
        { name: "شاشات", href: `/${locale}/products?category=monitors` },
        { name: "ملحقات", href: `/${locale}/products?category=peripherals` },
        { name: "تجميع PC", href: `/${locale}/pc-builder` },
        { name: "العروض", href: `/${locale}/deals`, highlight: true },
      ]
    : [
        { name: "Components", href: `/${locale}/products?category=components` },
        { name: "Laptops", href: `/${locale}/products?category=laptops` },
        { name: "Monitors", href: `/${locale}/products?category=monitors` },
        { name: "Peripherals", href: `/${locale}/products?category=peripherals` },
        { name: "PC Builder", href: `/${locale}/pc-builder` },
        { name: "Deals", href: `/${locale}/deals`, highlight: true },
      ];

  return (
    <header className="sticky top-0 z-50 bg-white dark:bg-zinc-950">
      {/* Announcement bar */}
      <div className="bg-zinc-900 text-zinc-300 dark:bg-zinc-800">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 text-[11px] sm:px-6 lg:px-8">
          <span className="flex items-center gap-1.5">
            <svg className="h-3 w-3 text-green-400" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0H6.375m11.25 3V14.25" />
            </svg>
            {labels.free}
          </span>
          <div className="hidden items-center gap-4 sm:flex">
            <span className="flex items-center gap-1.5">
              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" />
              </svg>
              {labels.hotline}
            </span>
            <Link
              href={isAr ? "/en" : "/ar"}
              className="font-medium text-white hover:text-blue-300 transition-colors"
            >
              {isAr ? "English" : "العربية"}
            </Link>
          </div>
        </div>
      </div>

      {/* Main header */}
      <div className="border-b border-zinc-100 dark:border-zinc-800">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          {/* Mobile menu */}
          <button
            type="button"
            className="lg:hidden -ms-2 p-2 text-zinc-700 dark:text-zinc-300"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={labels.menu}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              )}
            </svg>
          </button>

          {/* Logo */}
          <Link href={`/${locale}`} className="shrink-0 text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Circuit<span className="text-blue-600">Bay</span>
          </Link>

          {/* Search */}
          <form onSubmit={handleSearch} className="hidden sm:flex flex-1 max-w-xl mx-auto">
            <div className="relative w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={labels.search}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2.5 pe-4 ps-10 text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
              />
              <button type="submit" className="absolute start-3 top-1/2 -translate-y-1/2 text-zinc-400">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
              </button>
            </div>
          </form>

          {/* Actions */}
          <div className="flex items-center gap-1 ms-auto">
            {/* Custom user dropdown (signed in) */}
            {isSignedIn ? (
              <div className="relative hidden sm:block" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  {user?.imageUrl ? (
                    <img src={user.imageUrl} alt="" className="h-7 w-7 rounded-full" />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-600 dark:bg-blue-900/40 dark:text-blue-300">
                      {userInitial}
                    </span>
                  )}
                  <span className="hidden md:inline max-w-[100px] truncate">
                    {user?.firstName || (isAr ? "حسابي" : "Account")}
                  </span>
                  <svg className={`h-3.5 w-3.5 transition-transform ${userMenuOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                  </svg>
                </button>

                {userMenuOpen && (
                  <div className="absolute end-0 top-full mt-1.5 w-56 rounded-xl border border-zinc-200 bg-white py-1.5 shadow-lg dark:border-zinc-700 dark:bg-zinc-900 z-50">
                    <div className="border-b border-zinc-100 px-4 py-2.5 dark:border-zinc-800">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {user?.fullName || user?.firstName}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                        {user?.primaryEmailAddress?.emailAddress}
                      </p>
                    </div>
                    <div className="py-1">
                      {[
                        { label: labels.account, href: `/${locale}/account`, icon: "M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" },
                        { label: labels.orders, href: `/${locale}/account/orders`, icon: "M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" },
                        { label: labels.wishlist, href: `/${locale}/account/wishlist`, icon: "M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" },
                        { label: labels.addresses, href: `/${locale}/account/addresses`, icon: "M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" },
                      ].map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        >
                          <svg className="h-4 w-4 text-zinc-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                          </svg>
                          {item.label}
                        </Link>
                      ))}
                    </div>
                    <div className="border-t border-zinc-100 py-1 dark:border-zinc-800">
                      <button
                        onClick={() => {
                          setUserMenuOpen(false);
                          signOut({ redirectUrl: `/${locale}` });
                        }}
                        className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
                        </svg>
                        {labels.signOut}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href={`/${locale}/auth/login`}
                className="hidden sm:flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
                </svg>
                {labels.signIn}
              </Link>
            )}

            <Link
              href={`/${locale}/account/wishlist`}
              className="relative rounded-lg p-2 text-zinc-700 transition-colors hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
              </svg>
              {mounted && wishlistCount > 0 && (
                <span className="absolute -end-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              href={`/${locale}/cart`}
              className="relative rounded-lg p-2 text-zinc-700 transition-colors hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
              </svg>
              {mounted && cartCount() > 0 && (
                <span className="absolute -end-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[9px] font-bold text-white">
                  {cartCount()}
                </span>
              )}
            </Link>

            {/* Mobile language */}
            <Link
              href={isAr ? "/en" : "/ar"}
              className="sm:hidden rounded-md px-2 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              {isAr ? "EN" : "عربي"}
            </Link>
          </div>
        </div>
      </div>

      {/* Desktop navigation bar */}
      <nav className="hidden border-b border-zinc-100 bg-white lg:block dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto flex max-w-7xl items-center gap-1 px-4 sm:px-6 lg:px-8">
          {desktopNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`px-3 py-2.5 text-[13px] font-medium transition-colors ${
                "highlight" in item && item.highlight
                  ? "text-red-600 hover:text-red-700 dark:text-red-400"
                  : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              }`}
            >
              {item.name}
            </Link>
          ))}
        </div>
      </nav>

      {/* Mobile search */}
      <form onSubmit={handleSearch} className="sm:hidden border-b border-zinc-100 px-4 py-2 dark:border-zinc-800">
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={labels.search}
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2 pe-4 ps-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
          <button type="submit" className="absolute start-2.5 top-1/2 -translate-y-1/2 text-zinc-400">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
            </svg>
          </button>
        </div>
      </form>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <nav className="lg:hidden border-b border-zinc-100 bg-white px-4 pb-4 dark:border-zinc-800 dark:bg-zinc-950">
          <MobileNavLinks locale={locale} onClose={() => setMobileMenuOpen(false)} />
        </nav>
      )}
    </header>
  );
}

function MobileNavLinks({ locale, onClose }: { locale: string; onClose: () => void }) {
  const isAr = locale === "ar";
  const categories = isAr
    ? [
        { name: "المكونات", href: `/${locale}/products?category=components` },
        { name: "الأجهزة المحمولة", href: `/${locale}/products?category=laptops` },
        { name: "الشاشات", href: `/${locale}/products?category=monitors` },
        { name: "الأجهزة الطرفية", href: `/${locale}/products?category=peripherals` },
        { name: "الشبكات", href: `/${locale}/products?category=networking` },
        { name: "تجميع PC", href: `/${locale}/pc-builder` },
        { name: "العروض", href: `/${locale}/deals`, highlight: true },
      ]
    : [
        { name: "Components", href: `/${locale}/products?category=components` },
        { name: "Laptops", href: `/${locale}/products?category=laptops` },
        { name: "Monitors", href: `/${locale}/products?category=monitors` },
        { name: "Peripherals", href: `/${locale}/products?category=peripherals` },
        { name: "Networking", href: `/${locale}/products?category=networking` },
        { name: "PC Builder", href: `/${locale}/pc-builder` },
        { name: "Deals", href: `/${locale}/deals`, highlight: true },
      ];

  return (
    <ul className="space-y-0.5 pt-2">
      {categories.map((cat) => (
        <li key={cat.href}>
          <Link
            href={cat.href}
            onClick={onClose}
            className={`block rounded-lg px-3 py-2.5 text-sm font-medium ${
              "highlight" in cat && cat.highlight
                ? "text-red-600 dark:text-red-400"
                : "text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
            }`}
          >
            {cat.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
