"use client";

const alerts = [
  { id: 1, type: "Restock", product: "Corsair RM850x PSU", sku: "PSU-CRS-850", subscribers: 23, currentStock: 3, threshold: 5, status: "Active" },
  { id: 2, type: "Restock", product: "Logitech G Pro X Superlight 2", sku: "PER-LOG-GPXS2", subscribers: 45, currentStock: 0, threshold: 5, status: "Active" },
  { id: 3, type: "Price Drop", product: "NVIDIA RTX 4070 Super", sku: "GPU-NV-4070S", subscribers: 67, currentStock: 24, threshold: null, status: "Active" },
  { id: 4, type: "Price Drop", product: "AMD Ryzen 7 7800X3D", sku: "CPU-AMD-7800X3D", subscribers: 32, currentStock: 18, threshold: null, status: "Active" },
  { id: 5, type: "Restock", product: "ASUS ROG Strix Z790-E", sku: "MB-ASUS-Z790E", subscribers: 12, currentStock: 0, threshold: 3, status: "Triggered" },
];

export default function AlertsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Customer Alerts</h1>
          <p className="text-sm text-zinc-500">Restock and price drop notification subscriptions</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total Subscriptions", value: "179", icon: "🔔" },
          { label: "Restock Alerts", value: "3", icon: "📦" },
          { label: "Price Drop Alerts", value: "2", icon: "💲" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex items-center justify-between">
              <span className="text-2xl">{s.icon}</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-zinc-900 dark:text-zinc-50">{s.value}</p>
            <p className="text-xs text-zinc-500">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 dark:border-zinc-800">
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Type</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Product</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">SKU</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Subscribers</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Stock</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Status</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {alerts.map((alert) => (
              <tr key={alert.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900">
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${alert.type === "Restock" ? "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"}`}>{alert.type}</span>
                </td>
                <td className="px-5 py-3 font-medium text-zinc-900 dark:text-zinc-100">{alert.product}</td>
                <td className="px-5 py-3 font-mono text-xs text-zinc-500">{alert.sku}</td>
                <td className="px-5 py-3 text-end font-semibold text-zinc-700 dark:text-zinc-300">{alert.subscribers}</td>
                <td className="px-5 py-3 text-end">
                  <span className={alert.currentStock === 0 ? "font-semibold text-red-600" : alert.currentStock < 5 ? "font-semibold text-yellow-600" : "text-zinc-700 dark:text-zinc-300"}>
                    {alert.currentStock}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${alert.status === "Active" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"}`}>{alert.status}</span>
                </td>
                <td className="px-5 py-3 text-end">
                  {alert.status === "Triggered" && <button className="text-xs font-medium text-blue-600 hover:underline">Send Notifications</button>}
                  {alert.status === "Active" && <button className="text-xs font-medium text-blue-600 hover:underline">View Subscribers</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
