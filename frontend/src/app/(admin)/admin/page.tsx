"use client";

import { useState } from "react";

const kpis = [
  { label: "Revenue (Today)", value: "JOD 4,285.50", change: "+12.3%", up: true, icon: "💰" },
  { label: "Orders (Today)", value: "47", change: "+8.5%", up: true, icon: "📦" },
  { label: "Avg. Order Value", value: "JOD 91.18", change: "-2.1%", up: false, icon: "🧾" },
  { label: "Active Carts", value: "123", change: "+15.0%", up: true, icon: "🛒" },
  { label: "Pending RMA", value: "8", change: "+3", up: false, icon: "🔄" },
  { label: "Low Stock Items", value: "14", change: "+2", up: false, icon: "⚠️" },
];

const recentOrders = [
  { id: "CB-261227-a1b2c3d4", customer: "Ahmad Nasser", total: "JOD 342.00", status: "Processing", items: 3, time: "5m ago" },
  { id: "CB-261227-e5f6g7h8", customer: "Lina Haddad", total: "JOD 89.50", status: "Shipped", items: 1, time: "23m ago" },
  { id: "CB-261227-i9j0k1l2", customer: "Omar Khatib", total: "JOD 1,250.00", status: "Paid", items: 5, time: "1h ago" },
  { id: "CB-261227-m3n4o5p6", customer: "Sara Mansour", total: "JOD 67.00", status: "Delivered", items: 2, time: "2h ago" },
  { id: "CB-261226-q7r8s9t0", customer: "Fadi Ayyad", total: "JOD 455.00", status: "Processing", items: 4, time: "3h ago" },
];

const topProducts = [
  { name: "NVIDIA RTX 4070 Super", sold: 32, revenue: "JOD 12,480.00" },
  { name: "AMD Ryzen 7 7800X3D", sold: 28, revenue: "JOD 8,960.00" },
  { name: "Samsung 990 Pro 2TB NVMe", sold: 45, revenue: "JOD 5,850.00" },
  { name: "Corsair DDR5-6000 32GB", sold: 38, revenue: "JOD 4,560.00" },
  { name: "ASUS ROG Strix B650E-E", sold: 19, revenue: "JOD 4,370.00" },
];

const statusColors: Record<string, string> = {
  Processing: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  Shipped: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  Paid: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  Delivered: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400",
};

export default function AdminOverviewPage() {
  const [period, setPeriod] = useState("today");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Dashboard</h1>
          <p className="text-sm text-zinc-500">Welcome back. Here&apos;s what&apos;s happening at CircuitBay.</p>
        </div>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
        >
          <option value="today">Today</option>
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
          <option value="90d">Last 90 Days</option>
        </select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex items-center justify-between">
              <span className="text-2xl">{kpi.icon}</span>
              <span className={`text-xs font-medium ${kpi.up ? "text-green-600" : "text-red-500"}`}>{kpi.change}</span>
            </div>
            <p className="mt-3 text-2xl font-bold text-zinc-900 dark:text-zinc-50">{kpi.value}</p>
            <p className="mt-1 text-xs text-zinc-500">{kpi.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Recent Orders — 3 cols */}
        <div className="lg:col-span-3 rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">Recent Orders</h2>
            <a href="/admin/orders" className="text-xs font-medium text-blue-600 hover:underline">View all →</a>
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {recentOrders.map((order) => (
              <div key={order.id} className="flex items-center justify-between px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{order.customer}</p>
                  <p className="text-xs text-zinc-500">{order.id} · {order.items} items</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusColors[order.status]}`}>{order.status}</span>
                  <div className="text-end">
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{order.total}</p>
                    <p className="text-[10px] text-zinc-400">{order.time}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Products — 2 cols */}
        <div className="lg:col-span-2 rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">Top Products</h2>
            <a href="/admin/catalog/products" className="text-xs font-medium text-blue-600 hover:underline">View all →</a>
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {topProducts.map((p, i) => (
              <div key={p.name} className="flex items-center gap-3 px-5 py-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-100 text-xs font-bold text-zinc-500 dark:bg-zinc-800">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{p.name}</p>
                  <p className="text-xs text-zinc-500">{p.sold} sold</p>
                </div>
                <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">{p.revenue}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activity Timeline */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="mb-4 font-semibold text-zinc-900 dark:text-zinc-50">Activity Timeline</h2>
        <div className="space-y-4">
          {[
            { time: "2m ago", text: "New order CB-261227-a1b2c3d4 placed by Ahmad Nasser", type: "order" },
            { time: "15m ago", text: "Stock alert: Corsair RM850x below threshold (3 units)", type: "alert" },
            { time: "32m ago", text: "RMA #RMA-7f3a approved and return label generated", type: "rma" },
            { time: "1h ago", text: "Flash sale 'Winter Deals' started — 12 products", type: "sale" },
            { time: "2h ago", text: "Lina Haddad left a 5-star review on RTX 4070 Super", type: "review" },
          ].map((event, i) => (
            <div key={i} className="flex gap-3">
              <div className="relative flex flex-col items-center">
                <div className={`h-2.5 w-2.5 rounded-full ${event.type === "alert" ? "bg-red-500" : event.type === "order" ? "bg-blue-500" : event.type === "sale" ? "bg-green-500" : "bg-zinc-400"}`} />
                {i < 4 && <div className="mt-1 h-full w-px bg-zinc-200 dark:bg-zinc-700" />}
              </div>
              <div className="pb-4">
                <p className="text-sm text-zinc-700 dark:text-zinc-300">{event.text}</p>
                <p className="text-xs text-zinc-400">{event.time}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
