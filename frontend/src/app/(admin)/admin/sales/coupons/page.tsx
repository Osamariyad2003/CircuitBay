"use client";

import { useState } from "react";

const coupons = [
  { code: "WINTER25", type: "Percentage", value: 25, minOrder: 100, maxDiscount: 75, used: 142, limit: 500, status: "Active", expires: "2027-01-31" },
  { code: "NEWUSER10", type: "Percentage", value: 10, minOrder: 0, maxDiscount: 50, used: 1023, limit: null, status: "Active", expires: "2027-06-30" },
  { code: "FLAT20JOD", type: "Fixed", value: 20, minOrder: 150, maxDiscount: 20, used: 87, limit: 200, status: "Active", expires: "2027-02-28" },
  { code: "BDAY2026", type: "Percentage", value: 15, minOrder: 50, maxDiscount: 40, used: 45, limit: 100, status: "Expired", expires: "2026-12-25" },
  { code: "VIP50", type: "Fixed", value: 50, minOrder: 500, maxDiscount: 50, used: 12, limit: 20, status: "Active", expires: "2027-03-31" },
];

export default function CouponsPage() {
  const [showCreate, setShowCreate] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Coupons</h1>
          <p className="text-sm text-zinc-500">Manage discount codes</p>
        </div>
        <button onClick={() => setShowCreate(!showCreate)} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">+ Create Coupon</button>
      </div>

      {showCreate && (
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <h3 className="mb-4 font-semibold text-zinc-900 dark:text-zinc-50">New Coupon</h3>
          <div className="grid grid-cols-3 gap-4">
            <input placeholder="Code (e.g. SUMMER30)" className="rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
            <select className="rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              <option>Percentage</option>
              <option>Fixed Amount</option>
            </select>
            <input type="number" placeholder="Value" className="rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
            <input type="number" placeholder="Min order (JOD)" className="rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
            <input type="number" placeholder="Usage limit" className="rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
            <input type="date" className="rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
          </div>
          <div className="mt-4 flex gap-2">
            <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Create</button>
            <button onClick={() => setShowCreate(false)} className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 dark:border-zinc-700 dark:text-zinc-300">Cancel</button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 dark:border-zinc-800">
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Code</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Type</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Value</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Min Order</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Used / Limit</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Status</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Expires</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {coupons.map((c) => (
              <tr key={c.code} className="hover:bg-zinc-50 dark:hover:bg-zinc-900">
                <td className="px-5 py-3 font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">{c.code}</td>
                <td className="px-5 py-3 text-zinc-600 dark:text-zinc-400">{c.type}</td>
                <td className="px-5 py-3 text-end font-semibold text-zinc-900 dark:text-zinc-100">{c.type === "Percentage" ? `${c.value}%` : `JOD ${c.value}`}</td>
                <td className="px-5 py-3 text-end text-zinc-500">JOD {c.minOrder}</td>
                <td className="px-5 py-3 text-end text-zinc-700 dark:text-zinc-300">{c.used} / {c.limit ?? "∞"}</td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${c.status === "Active" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"}`}>{c.status}</span>
                </td>
                <td className="px-5 py-3 text-end text-xs text-zinc-500">{c.expires}</td>
                <td className="px-5 py-3 text-end">
                  <button className="text-xs font-medium text-blue-600 hover:underline">Edit</button>
                  <span className="mx-1 text-zinc-300">|</span>
                  <button className="text-xs font-medium text-red-600 hover:underline">Disable</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
