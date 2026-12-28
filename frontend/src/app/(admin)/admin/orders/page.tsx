"use client";

import { useState } from "react";

const orders = [
  { id: "CB-261227-a1b2c3d4", customer: "Ahmad Nasser", email: "ahmad@example.com", total: 342.0, items: 3, status: "Processing", payment: "Paid", date: "2026-12-27 09:12", channel: "Web" },
  { id: "CB-261227-e5f6g7h8", customer: "Lina Haddad", email: "lina@example.com", total: 89.5, items: 1, status: "Shipped", payment: "Paid", date: "2026-12-27 08:45", channel: "Web" },
  { id: "CB-261227-i9j0k1l2", customer: "Omar Khatib", email: "omar@example.com", total: 1250.0, items: 5, status: "Paid", payment: "Paid", date: "2026-12-27 07:30", channel: "WhatsApp" },
  { id: "CB-261227-m3n4o5p6", customer: "Sara Mansour", email: "sara@example.com", total: 67.0, items: 2, status: "Delivered", payment: "Paid", date: "2026-12-27 05:00", channel: "Web" },
  { id: "CB-261226-q7r8s9t0", customer: "Fadi Ayyad", email: "fadi@example.com", total: 455.0, items: 4, status: "Processing", payment: "COD", date: "2026-12-26 22:15", channel: "Web" },
  { id: "CB-261226-u1v2w3x4", customer: "Rania Hamed", email: "rania@example.com", total: 178.0, items: 2, status: "Cancelled", payment: "Refunded", date: "2026-12-26 20:00", channel: "Web" },
  { id: "CB-261226-y5z6a7b8", customer: "Khaled Tariq", email: "khaled@example.com", total: 2340.0, items: 8, status: "Shipped", payment: "Paid", date: "2026-12-26 18:30", channel: "B2B" },
  { id: "CB-261226-c9d0e1f2", customer: "Nour Saleh", email: "nour@example.com", total: 95.0, items: 1, status: "Pending", payment: "Awaiting", date: "2026-12-26 16:45", channel: "Web" },
];

const statusColors: Record<string, string> = {
  Pending: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400",
  Processing: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  Paid: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  Shipped: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  Delivered: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  Cancelled: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

export default function OrdersPage() {
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");

  const filtered = orders.filter((o) => {
    if (statusFilter !== "All" && o.status !== statusFilter) return false;
    if (search && !o.id.toLowerCase().includes(search.toLowerCase()) && !o.customer.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Orders</h1>
          <p className="text-sm text-zinc-500">{orders.length} total orders</p>
        </div>
        <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Export CSV</button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          placeholder="Search order ID or customer…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 w-72 rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
        />
        {["All", "Pending", "Processing", "Paid", "Shipped", "Delivered", "Cancelled"].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${statusFilter === s ? "bg-blue-600 text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400"}`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 dark:border-zinc-800">
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Order</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Customer</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Status</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Payment</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Channel</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Total</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {filtered.map((order) => (
              <tr key={order.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900 cursor-pointer">
                <td className="px-5 py-3">
                  <span className="font-mono text-xs font-semibold text-blue-600">{order.id}</span>
                </td>
                <td className="px-5 py-3">
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">{order.customer}</p>
                  <p className="text-xs text-zinc-400">{order.email}</p>
                </td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusColors[order.status]}`}>{order.status}</span>
                </td>
                <td className="px-5 py-3 text-zinc-600 dark:text-zinc-400">{order.payment}</td>
                <td className="px-5 py-3 text-zinc-600 dark:text-zinc-400">{order.channel}</td>
                <td className="px-5 py-3 text-end font-semibold text-zinc-900 dark:text-zinc-100">JOD {order.total.toFixed(2)}</td>
                <td className="px-5 py-3 text-end text-xs text-zinc-500">{order.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-12 text-center text-sm text-zinc-400">No orders match your filters.</div>
        )}
      </div>
    </div>
  );
}
