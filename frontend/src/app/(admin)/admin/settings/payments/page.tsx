"use client";

import { useState } from "react";

export default function PaymentSettingsPage() {
  const [stripeMode, setStripeMode] = useState<"test" | "live">("test");
  const [stripePk, setStripePk] = useState("pk_test_••••••••••••••••••••");
  const [stripeSk, setStripeSk] = useState("sk_test_••••••••••••••••••••");
  const [stripeWebhook, setStripeWebhook] = useState("whsec_••••••••••••••••••••");
  const [codEnabled, setCodEnabled] = useState(true);
  const [cliqEnabled, setCliqEnabled] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Payment Gateway</h1>
        <p className="text-sm text-zinc-500">Configure payment methods and processing</p>
      </div>

      {/* Payment Methods Overview */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { name: "Stripe", status: "Test Mode", enabled: true, icon: "💳", transactions: 234, volume: "JOD 45,200" },
          { name: "CliQ (JoMoPay)", status: "Not configured", enabled: cliqEnabled, icon: "🏦", transactions: 0, volume: "JOD 0" },
          { name: "Cash on Delivery", status: "Active", enabled: codEnabled, icon: "💵", transactions: 89, volume: "JOD 12,350" },
        ].map((method) => (
          <div key={method.name} className={`rounded-xl border bg-white p-5 dark:bg-zinc-950 ${method.enabled ? "border-zinc-200 dark:border-zinc-800" : "border-dashed border-zinc-300 opacity-60 dark:border-zinc-700"}`}>
            <div className="flex items-center justify-between">
              <span className="text-2xl">{method.icon}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                method.status === "Active" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                method.status === "Test Mode" ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" :
                "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"
              }`}>{method.status}</span>
            </div>
            <h3 className="mt-3 font-semibold text-zinc-900 dark:text-zinc-100">{method.name}</h3>
            <div className="mt-2 flex gap-4 text-xs text-zinc-500">
              <span>{method.transactions} transactions</span>
              <span>{method.volume}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Stripe Configuration */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/40">
              <span className="text-lg">💳</span>
            </div>
            <div>
              <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">Stripe Configuration</h2>
              <p className="text-xs text-zinc-500">Accept Visa, Mastercard, AMEX, and Apple Pay</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-zinc-200 p-1 dark:border-zinc-700">
            <button
              onClick={() => setStripeMode("test")}
              className={`rounded-md px-3 py-1 text-xs font-medium ${stripeMode === "test" ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" : "text-zinc-500"}`}
            >
              Test
            </button>
            <button
              onClick={() => setStripeMode("live")}
              className={`rounded-md px-3 py-1 text-xs font-medium ${stripeMode === "live" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "text-zinc-500"}`}
            >
              Live
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Publishable Key ({stripeMode})</label>
            <input value={stripePk} onChange={(e) => setStripePk(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Secret Key ({stripeMode})</label>
            <input type="password" value={stripeSk} onChange={(e) => setStripeSk(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Webhook Signing Secret</label>
            <input type="password" value={stripeWebhook} onChange={(e) => setStripeWebhook(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Webhook Endpoint URL</label>
            <div className="flex items-center gap-2">
              <input readOnly value="https://api.circuitbay.jo/webhooks/stripe" className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm font-mono text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400" />
              <button className="shrink-0 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300">Copy</button>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <h3 className="mb-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">Accepted Payment Methods</h3>
          <div className="flex flex-wrap gap-2">
            {["Visa", "Mastercard", "AMEX", "Apple Pay", "Google Pay"].map((m) => (
              <label key={m} className="flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 dark:border-zinc-700">
                <input type="checkbox" defaultChecked className="rounded border-zinc-300 text-blue-600" />
                <span className="text-sm text-zinc-700 dark:text-zinc-300">{m}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Save Stripe Settings</button>
          <button className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300">Test Connection</button>
        </div>
      </div>

      {/* CliQ Configuration */}
      <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-950">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/40">
              <span className="text-lg">🏦</span>
            </div>
            <div>
              <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">CliQ (JoMoPay)</h2>
              <p className="text-xs text-zinc-500">Jordan mobile payments — instant bank transfers</p>
            </div>
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={cliqEnabled} onChange={(e) => setCliqEnabled(e.target.checked)} className="rounded border-zinc-300 text-blue-600" />
            <span className="text-sm text-zinc-600 dark:text-zinc-400">Enable</span>
          </label>
        </div>
        {cliqEnabled && (
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-500">Merchant ID</label>
              <input placeholder="Enter CliQ Merchant ID" className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-500">API Key</label>
              <input type="password" placeholder="Enter API key" className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
            </div>
          </div>
        )}
      </div>

      {/* COD Configuration */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/40">
              <span className="text-lg">💵</span>
            </div>
            <div>
              <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">Cash on Delivery</h2>
              <p className="text-xs text-zinc-500">Collect payment when the order is delivered</p>
            </div>
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={codEnabled} onChange={(e) => setCodEnabled(e.target.checked)} className="rounded border-zinc-300 text-blue-600" />
            <span className="text-sm text-zinc-600 dark:text-zinc-400">Enable</span>
          </label>
        </div>
        {codEnabled && (
          <div className="mt-4 grid grid-cols-3 gap-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-500">COD Fee (JOD)</label>
              <input type="number" defaultValue={2} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-500">Min Order (JOD)</label>
              <input type="number" defaultValue={10} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-500">Max Order (JOD)</label>
              <input type="number" defaultValue={500} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
