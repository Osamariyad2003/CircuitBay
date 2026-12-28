"use client";

import Link from "next/link";

const settingSections = [
  {
    title: "Database",
    description: "PostgreSQL connection, Redis cache, and migration status",
    href: "/admin/settings/database",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-8 w-8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
      </svg>
    ),
    status: "Connected",
    statusColor: "text-green-600",
  },
  {
    title: "Payment Gateway",
    description: "Stripe, CliQ, and cash-on-delivery payment methods",
    href: "/admin/settings/payments",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-8 w-8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z" />
      </svg>
    ),
    status: "Test Mode",
    statusColor: "text-yellow-600",
  },
  {
    title: "File Storage",
    description: "MinIO / S3 object storage for product images and assets",
    href: "/admin/settings/storage",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-8 w-8">
        <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
      </svg>
    ),
    status: "Connected",
    statusColor: "text-green-600",
  },
];

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Settings</h1>
        <p className="text-sm text-zinc-500">System configuration and integrations</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {settingSections.map((section) => (
          <Link
            key={section.title}
            href={section.href}
            className="group rounded-xl border border-zinc-200 bg-white p-6 transition-all hover:border-blue-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-blue-700"
          >
            <div className="flex items-start justify-between">
              <div className="text-zinc-400 group-hover:text-blue-500 dark:text-zinc-500">{section.icon}</div>
              <span className={`rounded-full bg-zinc-50 px-2.5 py-0.5 text-[10px] font-semibold dark:bg-zinc-900 ${section.statusColor}`}>
                {section.status}
              </span>
            </div>
            <h3 className="mt-4 font-semibold text-zinc-900 group-hover:text-blue-600 dark:text-zinc-100">{section.title}</h3>
            <p className="mt-1 text-sm text-zinc-500">{section.description}</p>
          </Link>
        ))}
      </div>

      {/* Environment Info */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">Environment</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { label: "API Server", value: "http://localhost:5000", status: true },
            { label: "Frontend", value: "http://localhost:3000", status: true },
            { label: "WebSocket", value: "ws://localhost:5000/hubs/store", status: false },
            { label: "Environment", value: "Development", status: true },
          ].map((env) => (
            <div key={env.label} className="rounded-lg border border-zinc-100 p-3 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <div className={`h-2 w-2 rounded-full ${env.status ? "bg-green-500" : "bg-red-500"}`} />
                <span className="text-xs font-medium text-zinc-500">{env.label}</span>
              </div>
              <p className="mt-1 truncate font-mono text-xs text-zinc-700 dark:text-zinc-300">{env.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
