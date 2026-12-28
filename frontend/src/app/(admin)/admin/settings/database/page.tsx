"use client";

import { useState } from "react";

export default function DatabaseSettingsPage() {
  const [pgHost, setPgHost] = useState("localhost");
  const [pgPort, setPgPort] = useState("5432");
  const [pgDb, setPgDb] = useState("circuitbay");
  const [pgUser, setPgUser] = useState("postgres");
  const [pgPassword, setPgPassword] = useState("••••••••");
  const [redisHost, setRedisHost] = useState("localhost:6379");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Database Configuration</h1>
        <p className="text-sm text-zinc-500">PostgreSQL and Redis connection settings</p>
      </div>

      {/* Connection Status */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/40">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5 text-blue-600">
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">PostgreSQL</h3>
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-xs text-green-600">Connected · v16.1</span>
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900">
              <p className="text-zinc-400">Tables</p>
              <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">24</p>
            </div>
            <div className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900">
              <p className="text-zinc-400">DB Size</p>
              <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">128 MB</p>
            </div>
            <div className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900">
              <p className="text-zinc-400">Connections</p>
              <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">3 / 100</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100 dark:bg-red-900/40">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5 text-red-600">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 14.25h13.5m-13.5 0a3 3 0 0 1-3-3m3 3a3 3 0 1 0 0 6h13.5a3 3 0 1 0 0-6m-16.5-3a3 3 0 0 1 3-3h13.5a3 3 0 0 1 3 3m-19.5 0a4.5 4.5 0 0 1 .9-2.7L5.737 5.1a3.375 3.375 0 0 1 2.7-1.35h7.126c1.062 0 2.062.5 2.7 1.35l2.587 3.45a4.5 4.5 0 0 1 .9 2.7m0 0a3 3 0 0 1-3 3m0 3h.008v.008h-.008v-.008Zm0-6h.008v.008h-.008v-.008ZM6.75 8.25h.008v.008H6.75V8.25Zm0 6h.008v.008H6.75v-.008Z" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">Redis Cache</h3>
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-xs text-green-600">Connected · v7.2</span>
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900">
              <p className="text-zinc-400">Keys</p>
              <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">1,247</p>
            </div>
            <div className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900">
              <p className="text-zinc-400">Memory</p>
              <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">24 MB</p>
            </div>
            <div className="rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900">
              <p className="text-zinc-400">Hit Rate</p>
              <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">94.2%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Connection Settings */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="mb-4 font-semibold text-zinc-900 dark:text-zinc-50">PostgreSQL Connection</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Host</label>
            <input value={pgHost} onChange={(e) => setPgHost(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Port</label>
            <input value={pgPort} onChange={(e) => setPgPort(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Database</label>
            <input value={pgDb} onChange={(e) => setPgDb(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Username</label>
            <input value={pgUser} onChange={(e) => setPgUser(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Password</label>
            <input type="password" value={pgPassword} onChange={(e) => setPgPassword(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Redis Host</label>
            <input value={redisHost} onChange={(e) => setRedisHost(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Save Changes</button>
          <button className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300">Test Connection</button>
        </div>
      </div>

      {/* Migrations */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">Migrations</h2>
          <button className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300">Run Pending</button>
        </div>
        <div className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800">
          {[
            { name: "20261201_InitialCreate", status: "Applied", date: "2026-12-01 10:00" },
            { name: "20261205_AddPgVector", status: "Applied", date: "2026-12-05 14:30" },
            { name: "20261210_AddInventoryTables", status: "Applied", date: "2026-12-10 09:15" },
            { name: "20261215_AddRBACClaims", status: "Applied", date: "2026-12-15 11:00" },
            { name: "20261220_AddAuditLog", status: "Applied", date: "2026-12-20 16:45" },
            { name: "20261227_AddFinancingTables", status: "Pending", date: "—" },
          ].map((m) => (
            <div key={m.name} className="flex items-center justify-between py-2.5">
              <span className="font-mono text-xs text-zinc-700 dark:text-zinc-300">{m.name}</span>
              <div className="flex items-center gap-3">
                <span className="text-xs text-zinc-400">{m.date}</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${m.status === "Applied" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"}`}>{m.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
