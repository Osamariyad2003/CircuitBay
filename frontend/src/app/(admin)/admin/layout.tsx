"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AdminSidebar } from "@/components/admin/sidebar";
import { useAuthStore } from "@/store/auth.store";

const ADMIN_ROLES = ["Admin", "SalesStaff", "WarehouseStaff"];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.loading);
  const router = useRouter();

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = quickSearch.trim();
    if (!term) return;
    router.push(`/admin/orders?search=${encodeURIComponent(term)}`);
  };

  const isAuthorized = !isLoading && !!user && ADMIN_ROLES.includes(user.role);

  useEffect(() => {
    if (isLoading) return;
    if (!user || !ADMIN_ROLES.includes(user.role)) {
      router.replace("/en/auth/login?redirect=/admin");
    }
  }, [user, isLoading, router]);

  if (!isAuthorized) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-zinc-50 dark:bg-zinc-900">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-zinc-300 border-t-blue-600" />
          <p className="mt-4 text-sm text-zinc-500">Verifying access...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-zinc-50 dark:bg-zinc-900">
      <AdminSidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />

      <div className={`transition-all ${collapsed ? "ms-16" : "ms-60"}`}>
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-zinc-200 bg-white/80 px-6 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
          <form onSubmit={handleQuickSearch} className="relative w-80">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
            </svg>
            <input
              type="search"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Quick search orders, customers… (Enter)"
              className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 ps-9 pe-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </form>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg px-2 py-1">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-900/40 dark:text-blue-400">
                {(user.fullName || user.email || "A").charAt(0).toUpperCase()}
              </div>
              <div className="text-start leading-tight">
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{user.fullName || user.email}</p>
                <p className="text-[10px] text-zinc-400">{user.role}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
