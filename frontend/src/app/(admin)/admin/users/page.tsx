"use client";

import { useState } from "react";

const users = [
  { id: 1, name: "Admin User", email: "admin@circuitbay.com", role: "Admin", status: "Active", lastLogin: "2026-12-27 09:00", permissions: ["*"] },
  { id: 2, name: "Ahmad Sales", email: "sales@circuitbay.com", role: "SalesStaff", status: "Active", lastLogin: "2026-12-27 08:30", permissions: ["orders.read", "orders.write", "inquiries.write", "quotes.write"] },
  { id: 3, name: "Omar Warehouse", email: "warehouse@circuitbay.com", role: "WarehouseStaff", status: "Active", lastLogin: "2026-12-27 07:45", permissions: ["inventory.read", "inventory.transfer", "orders.read"] },
  { id: 4, name: "Lina Support", email: "support@circuitbay.com", role: "SalesStaff", status: "Active", lastLogin: "2026-12-26 18:00", permissions: ["orders.read", "rma.write", "reviews.moderate"] },
  { id: 5, name: "Fadi Manager", email: "fadi@circuitbay.com", role: "Admin", status: "Inactive", lastLogin: "2026-12-01 10:00", permissions: ["*"] },
];

const roleColors: Record<string, string> = {
  Admin: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  SalesStaff: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  WarehouseStaff: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
};

export default function UsersPage() {
  const [showInvite, setShowInvite] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Users & RBAC</h1>
          <p className="text-sm text-zinc-500">Manage admin users and permissions</p>
        </div>
        <button onClick={() => setShowInvite(!showInvite)} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">+ Invite User</button>
      </div>

      {showInvite && (
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <h3 className="mb-4 font-semibold text-zinc-900 dark:text-zinc-50">Invite New User</h3>
          <div className="grid grid-cols-3 gap-4">
            <input placeholder="Full name" className="rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
            <input placeholder="Email address" type="email" className="rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
            <select className="rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              <option>Admin</option>
              <option>SalesStaff</option>
              <option>WarehouseStaff</option>
            </select>
          </div>
          <div className="mt-4 flex gap-2">
            <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Send Invite</button>
            <button onClick={() => setShowInvite(false)} className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 dark:border-zinc-700 dark:text-zinc-300">Cancel</button>
          </div>
        </div>
      )}

      {/* Role summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { role: "Admin", count: 2, desc: "Full access to all modules" },
          { role: "SalesStaff", count: 2, desc: "Orders, inquiries, quotes, coupons" },
          { role: "WarehouseStaff", count: 1, desc: "Inventory, stock transfers, receiving" },
        ].map((r) => (
          <div key={r.role} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${roleColors[r.role]}`}>{r.role}</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-zinc-900 dark:text-zinc-50">{r.count}</p>
            <p className="text-xs text-zinc-500">{r.desc}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 dark:border-zinc-800">
              <th className="px-5 py-3 text-start font-medium text-zinc-500">User</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Role</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Status</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Permissions</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Last Login</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-900/40 dark:text-blue-400">
                      {user.name.split(" ").map((n) => n[0]).join("")}
                    </div>
                    <div>
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">{user.name}</p>
                      <p className="text-xs text-zinc-400">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${roleColors[user.role]}`}>{user.role}</span>
                </td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${user.status === "Active" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"}`}>{user.status}</span>
                </td>
                <td className="max-w-xs px-5 py-3">
                  <div className="flex flex-wrap gap-1">
                    {user.permissions.slice(0, 3).map((p) => (
                      <span key={p} className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">{p}</span>
                    ))}
                    {user.permissions.length > 3 && <span className="text-[10px] text-zinc-400">+{user.permissions.length - 3} more</span>}
                  </div>
                </td>
                <td className="px-5 py-3 text-end text-xs text-zinc-500">{user.lastLogin}</td>
                <td className="px-5 py-3 text-end">
                  <button className="text-xs font-medium text-blue-600 hover:underline">Edit</button>
                  <span className="mx-1 text-zinc-300">|</span>
                  <button className="text-xs font-medium text-red-600 hover:underline">{user.status === "Active" ? "Deactivate" : "Activate"}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
