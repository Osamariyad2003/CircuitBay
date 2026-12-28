"use client";

import { useState } from "react";

const auditEntries = [
  { id: 1, actor: "admin@circuitbay.com", action: "order.status_change", target: "CB-261227-a1b2c3d4", before: "Paid", after: "Processing", ip: "176.29.xxx.xxx", timestamp: "2026-12-27 09:15:32" },
  { id: 2, actor: "warehouse@circuitbay.com", action: "inventory.transfer", target: "PSU-CRS-850", before: "Amman: 5", after: "Amman: 3, Irbid: 2", ip: "176.29.xxx.xxx", timestamp: "2026-12-27 09:10:00" },
  { id: 3, actor: "admin@circuitbay.com", action: "product.price_change", target: "GPU-NV-4070S", before: "JOD 410.00", after: "JOD 390.00", ip: "176.29.xxx.xxx", timestamp: "2026-12-27 08:45:12" },
  { id: 4, actor: "sales@circuitbay.com", action: "coupon.create", target: "WINTER25", before: null, after: "25% off, min JOD 100", ip: "176.29.xxx.xxx", timestamp: "2026-12-27 08:30:00" },
  { id: 5, actor: "admin@circuitbay.com", action: "user.role_change", target: "warehouse@circuitbay.com", before: "SalesStaff", after: "WarehouseStaff", ip: "176.29.xxx.xxx", timestamp: "2026-12-27 08:00:00" },
  { id: 6, actor: "admin@circuitbay.com", action: "rma.approve", target: "RMA-7f3a", before: "Pending", after: "Approved", ip: "176.29.xxx.xxx", timestamp: "2026-12-26 22:15:00" },
  { id: 7, actor: "system", action: "flash_sale.start", target: "Winter Deals 2026", before: "Scheduled", after: "Active", ip: "—", timestamp: "2026-12-20 00:00:01" },
  { id: 8, actor: "admin@circuitbay.com", action: "product.create", target: "CASE-NZXT-H7F", before: null, after: "NZXT H7 Flow — JOD 110.00", ip: "176.29.xxx.xxx", timestamp: "2026-12-19 14:20:00" },
];

const actionColors: Record<string, string> = {
  "order.status_change": "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  "inventory.transfer": "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  "product.price_change": "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  "product.create": "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  "coupon.create": "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  "user.role_change": "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  "rma.approve": "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  "flash_sale.start": "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400",
};

export default function AuditLogPage() {
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("All");

  const actions = ["All", ...new Set(auditEntries.map((e) => e.action))];
  const filtered = auditEntries.filter((e) => {
    if (actionFilter !== "All" && e.action !== actionFilter) return false;
    if (search && !e.actor.includes(search) && !e.target.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Audit Log</h1>
          <p className="text-sm text-zinc-500">Immutable record of all admin actions</p>
        </div>
        <button className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">Export</button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          placeholder="Search actor or target…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 w-72 rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
        />
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="h-9 rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
        >
          {actions.map((a) => <option key={a}>{a}</option>)}
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 dark:border-zinc-800">
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Timestamp</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Actor</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Action</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Target</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Before</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">After</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {filtered.map((entry) => (
              <tr key={entry.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900">
                <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-zinc-500">{entry.timestamp}</td>
                <td className="px-5 py-3 text-xs text-zinc-700 dark:text-zinc-300">{entry.actor}</td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${actionColors[entry.action] ?? "bg-zinc-100 text-zinc-600"}`}>
                    {entry.action}
                  </span>
                </td>
                <td className="px-5 py-3 font-mono text-xs text-zinc-900 dark:text-zinc-100">{entry.target}</td>
                <td className="px-5 py-3 text-xs text-red-600">{entry.before ?? "—"}</td>
                <td className="px-5 py-3 text-xs text-green-600">{entry.after}</td>
                <td className="px-5 py-3 font-mono text-xs text-zinc-400">{entry.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
