"use client";

import { useState } from "react";

export default function StorageSettingsPage() {
  const [endpoint, setEndpoint] = useState("http://localhost:9000");
  const [bucket, setBucket] = useState("circuitbay");
  const [accessKey, setAccessKey] = useState("minioadmin");
  const [secretKey, setSecretKey] = useState("••••••••");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">File Storage</h1>
        <p className="text-sm text-zinc-500">MinIO / S3-compatible object storage for product images</p>
      </div>

      {/* Storage Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Total Files", value: "1,847", icon: "📁" },
          { label: "Storage Used", value: "2.3 GB", icon: "💾" },
          { label: "Product Images", value: "1,245", icon: "🖼️" },
          { label: "CDN Cache Hit", value: "97.8%", icon: "⚡" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <span className="text-2xl">{s.icon}</span>
            <p className="mt-2 text-2xl font-bold text-zinc-900 dark:text-zinc-50">{s.value}</p>
            <p className="text-xs text-zinc-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Connection Settings */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="mb-4 font-semibold text-zinc-900 dark:text-zinc-50">S3 Connection</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Endpoint URL</label>
            <input value={endpoint} onChange={(e) => setEndpoint(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Bucket Name</label>
            <input value={bucket} onChange={(e) => setBucket(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Access Key</label>
            <input value={accessKey} onChange={(e) => setAccessKey(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Secret Key</label>
            <input type="password" value={secretKey} onChange={(e) => setSecretKey(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
          </div>
        </div>

        <div className="mt-4">
          <label className="mb-1 block text-xs font-medium text-zinc-500">Public CDN URL</label>
          <input readOnly value="http://localhost:9000/circuitbay" className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm font-mono text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400" />
          <p className="mt-1 text-xs text-zinc-400">Set NEXT_PUBLIC_CDN_URL in production to your CDN domain</p>
        </div>

        <div className="mt-4 flex gap-2">
          <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Save Settings</button>
          <button className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300">Test Connection</button>
        </div>
      </div>

      {/* Upload Settings */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="mb-4 font-semibold text-zinc-900 dark:text-zinc-50">Upload Settings</h2>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Max File Size</label>
            <div className="flex items-center gap-2">
              <input type="number" defaultValue={10} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
              <span className="text-sm text-zinc-500">MB</span>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">Auto-resize Width</label>
            <div className="flex items-center gap-2">
              <input type="number" defaultValue={1200} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
              <span className="text-sm text-zinc-500">px</span>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">WebP Quality</label>
            <div className="flex items-center gap-2">
              <input type="number" defaultValue={85} min={1} max={100} className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
              <span className="text-sm text-zinc-500">%</span>
            </div>
          </div>
        </div>
        <div className="mt-4">
          <label className="mb-1 block text-xs font-medium text-zinc-500">Allowed File Types</label>
          <div className="flex flex-wrap gap-2">
            {["JPEG", "PNG", "WebP", "SVG", "GIF"].map((t) => (
              <label key={t} className="flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-1.5 dark:border-zinc-700">
                <input type="checkbox" defaultChecked={["JPEG", "PNG", "WebP"].includes(t)} className="rounded border-zinc-300 text-blue-600" />
                <span className="text-xs text-zinc-700 dark:text-zinc-300">{t}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
