"use client";

import { useState } from "react";

const revenueData = [
  { month: "Jul", value: 28500 },
  { month: "Aug", value: 32100 },
  { month: "Sep", value: 29800 },
  { month: "Oct", value: 35200 },
  { month: "Nov", value: 48900 },
  { month: "Dec", value: 52300 },
];

const categoryBreakdown = [
  { category: "GPUs", revenue: 18450, percentage: 35, orders: 48 },
  { category: "CPUs", revenue: 12300, percentage: 24, orders: 38 },
  { category: "Storage", revenue: 7850, percentage: 15, orders: 60 },
  { category: "Memory", revenue: 5600, percentage: 11, orders: 47 },
  { category: "Monitors", revenue: 4200, percentage: 8, orders: 15 },
  { category: "Other", revenue: 3900, percentage: 7, orders: 32 },
];

const topCustomers = [
  { name: "Khaled Tariq", company: "TechPro Solutions", orders: 12, spent: 15600 },
  { name: "Dr. Reem Nasser", company: "Jordan IT Academy", orders: 8, spent: 24000 },
  { name: "Omar Khatib", company: null, orders: 6, spent: 4200 },
  { name: "Ahmad Nasser", company: null, orders: 5, spent: 2800 },
  { name: "Laila Farah", company: "Amman Tech Hub", orders: 4, spent: 7800 },
];

const maxRevenue = Math.max(...revenueData.map((d) => d.value));

export default function AnalyticsPage() {
  const [period, setPeriod] = useState("6m");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Analytics</h1>
          <p className="text-sm text-zinc-500">Business intelligence & reporting</p>
        </div>
        <div className="flex gap-2">
          {["7d", "30d", "6m", "1y"].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${period === p ? "bg-blue-600 text-white" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"}`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Top metrics */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Total Revenue", value: "JOD 227,100", change: "+18.3%", up: true },
          { label: "Total Orders", value: "1,247", change: "+22.1%", up: true },
          { label: "Conversion Rate", value: "3.2%", change: "+0.4%", up: true },
          { label: "Return Rate", value: "2.1%", change: "-0.3%", up: true },
        ].map((m) => (
          <div key={m.label} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <p className="text-xs text-zinc-500">{m.label}</p>
            <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-50">{m.value}</p>
            <p className={`mt-1 text-xs font-medium ${m.up ? "text-green-600" : "text-red-500"}`}>{m.change} vs prev period</p>
          </div>
        ))}
      </div>

      {/* Revenue Chart (bar chart with divs) */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="mb-4 font-semibold text-zinc-900 dark:text-zinc-50">Monthly Revenue</h2>
        <div className="flex items-end gap-4" style={{ height: 200 }}>
          {revenueData.map((d) => (
            <div key={d.month} className="flex flex-1 flex-col items-center">
              <div
                className="w-full rounded-t-md bg-blue-500 transition-all hover:bg-blue-600"
                style={{ height: `${(d.value / maxRevenue) * 180}px` }}
                title={`JOD ${d.value.toLocaleString()}`}
              />
              <span className="mt-2 text-xs text-zinc-500">{d.month}</span>
              <span className="text-[10px] text-zinc-400">JOD {(d.value / 1000).toFixed(1)}k</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Category Breakdown */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="mb-4 font-semibold text-zinc-900 dark:text-zinc-50">Revenue by Category</h2>
          <div className="space-y-3">
            {categoryBreakdown.map((c) => (
              <div key={c.category}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">{c.category}</span>
                  <span className="text-zinc-500">JOD {c.revenue.toLocaleString()} ({c.percentage}%)</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                  <div className="h-full rounded-full bg-blue-500" style={{ width: `${c.percentage}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Customers */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="mb-4 font-semibold text-zinc-900 dark:text-zinc-50">Top Customers</h2>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {topCustomers.map((c, i) => (
              <div key={c.name} className="flex items-center gap-3 py-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-900/40 dark:text-blue-400">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{c.name}</p>
                  <p className="text-xs text-zinc-400">{c.company ?? "Individual"} · {c.orders} orders</p>
                </div>
                <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">JOD {c.spent.toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
