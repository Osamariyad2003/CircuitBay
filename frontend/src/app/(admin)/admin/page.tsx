"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminApi, type AdminDashboardResponse } from "@/lib/api/services";
import { formatJod } from "@/lib/utils/format";

const statusColors: Record<string, string> = {
  Pending: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400",
  Confirmed: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  Packed: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  Shipped: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  Delivered: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  Cancelled: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  Refunded: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
};

export default function AdminOverviewPage() {
  const [period, setPeriod] = useState("today");
  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminApi
      .dashboard(period)
      .then((res) => {
        if (!active) return;
        setData(res);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [period]);

  const kpis = data
    ? [
        { label: "Revenue", value: formatJod(data.revenueJod), icon: "💰" },
        { label: "Orders", value: String(data.orderCount), icon: "📦" },
        { label: "Avg. Order Value", value: formatJod(data.avgOrderValueJod), icon: "🧾" },
        { label: "Active Products", value: String(data.activeProducts), icon: "🛍️" },
        { label: "Pending RMA", value: String(data.pendingRma), icon: "🔄" },
        { label: "Low Stock Items", value: String(data.lowStockCount), icon: "⚠️" },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Dashboard</h1>
          <p className="text-sm text-zinc-500">Live store metrics from CircuitBay API.</p>
        </div>
        <select
          value={period}
          onChange={(e) => {
            setLoading(true);
            setPeriod(e.target.value);
          }}
          className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
        >
          <option value="today">Today</option>
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
          <option value="90d">Last 90 Days</option>
        </select>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex items-center justify-between">
                <span className="text-2xl">{kpi.icon}</span>
              </div>
              <p className="mt-3 text-xl font-bold text-zinc-900 dark:text-zinc-50">{kpi.value}</p>
              <p className="mt-1 text-xs text-zinc-500">{kpi.label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">Recent Orders</h2>
            <Link href="/admin/orders" className="text-xs font-medium text-blue-600 hover:underline">View all →</Link>
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {!data || data.recentOrders.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-zinc-500">No orders yet.</p>
            ) : (
              data.recentOrders.map((order) => (
                <div key={order.id} className="flex items-center justify-between px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{order.customer}</p>
                    <p className="text-xs text-zinc-500">{order.orderNumber} · {order.itemCount} items</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusColors[order.status] ?? statusColors.Pending}`}>
                      {order.status}
                    </span>
                    <div className="text-end">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{formatJod(order.totalJod)}</p>
                      <p className="text-[10px] text-zinc-400">{new Date(order.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">Top Products</h2>
            <Link href="/admin/catalog/products" className="text-xs font-medium text-blue-600 hover:underline">View all →</Link>
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {!data || data.topProducts.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-zinc-500">No sales data for this period.</p>
            ) : (
              data.topProducts.map((p, i) => (
                <div key={p.name} className="flex items-center gap-3 px-5 py-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-100 text-xs font-bold text-zinc-500 dark:bg-zinc-800">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{p.name}</p>
                    <p className="text-xs text-zinc-500">{p.sold} sold</p>
                  </div>
                  <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">{formatJod(p.revenueJod)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
