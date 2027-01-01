"use client";

import { useEffect, useState } from "react";
import { adminApi, type AdminAnalyticsResponse } from "@/lib/api/services";
import { formatJod } from "@/lib/utils/format";

export default function AnalyticsPage() {
  const [period, setPeriod] = useState("6m");
  const [data, setData] = useState<AdminAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminApi
      .analytics(period)
      .then((res) => {
        if (!active) return;
        setData(res);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load analytics");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [period]);

  const series = data?.revenueSeries ?? [];
  const maxRevenue = Math.max(1, ...series.map((d) => d.revenueJod));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Analytics</h1>
          <p className="text-sm text-zinc-500">Live business intelligence & reporting</p>
        </div>
        <div className="flex gap-2">
          {["7d", "30d", "6m", "1y"].map((p) => (
            <button
              key={p}
              onClick={() => {
                setLoading(true);
                setPeriod(p);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${period === p ? "bg-blue-600 text-white" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"}`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total Revenue", value: data ? formatJod(data.totalRevenueJod) : "—" },
          { label: "Total Orders", value: data ? String(data.totalOrders) : "—" },
          { label: "Avg. Order Value", value: data ? formatJod(data.avgOrderValueJod) : "—" },
          { label: "Cancel / Return Rate", value: data ? `${data.returnRatePercent}%` : "—" },
        ].map((m) => (
          <div key={m.label} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <p className="text-xs text-zinc-500">{m.label}</p>
            <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-50">{loading && !data ? "…" : m.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="mb-4 font-semibold text-zinc-900 dark:text-zinc-50">Revenue Trend</h2>
        {series.length === 0 ? (
          <p className="py-12 text-center text-sm text-zinc-400">No revenue data for this period.</p>
        ) : (
          <div className="flex items-end gap-4" style={{ height: 200 }}>
            {series.map((d) => (
              <div key={d.label} className="flex flex-1 flex-col items-center">
                <div
                  className="w-full rounded-t-md bg-blue-500 transition-all hover:bg-blue-600"
                  style={{ height: `${Math.max(4, (d.revenueJod / maxRevenue) * 165)}px` }}
                  title={`${formatJod(d.revenueJod)} (${d.orders} orders)`}
                />
                <span className="mt-2 text-xs text-zinc-500">{d.label}</span>
                <span className="text-[10px] text-zinc-400">{formatJod(d.revenueJod)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="mb-4 font-semibold text-zinc-900 dark:text-zinc-50">Revenue by Category</h2>
          {!data || data.categoryBreakdown.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-400">No category sales yet.</p>
          ) : (
            <div className="space-y-3">
              {data.categoryBreakdown.map((c) => (
                <div key={c.category}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-zinc-900 dark:text-zinc-100">{c.category}</span>
                    <span className="text-zinc-500">{formatJod(c.revenueJod)} ({c.percentage}%)</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div className="h-full rounded-full bg-blue-500" style={{ width: `${c.percentage}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="mb-4 font-semibold text-zinc-900 dark:text-zinc-50">Top Customers</h2>
          {!data || data.topCustomers.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-400">No customer data yet.</p>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {data.topCustomers.map((c, i) => (
                <div key={`${c.email}-${c.name}`} className="flex items-center gap-3 py-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-900/40 dark:text-blue-400">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{c.name}</p>
                    <p className="text-xs text-zinc-400">{c.email} · {c.orders} orders</p>
                  </div>
                  <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">{formatJod(c.spentJod)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
