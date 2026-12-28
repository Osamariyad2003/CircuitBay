"use client";

import { useState } from "react";

const warehouses = [
  { id: "wh-amman", name: "Amman Central", location: "Amman, Jordan", items: 342, capacity: 85 },
  { id: "wh-irbid", name: "Irbid Depot", location: "Irbid, Jordan", items: 128, capacity: 62 },
  { id: "wh-aqaba", name: "Aqaba Port", location: "Aqaba, Jordan", items: 95, capacity: 40 },
];

const inventory = [
  { sku: "GPU-NV-4070S", name: "NVIDIA RTX 4070 Super", amman: 15, irbid: 6, aqaba: 3, threshold: 5, status: "OK" },
  { sku: "CPU-AMD-7800X3D", name: "AMD Ryzen 7 7800X3D", amman: 10, irbid: 5, aqaba: 3, threshold: 5, status: "OK" },
  { sku: "SSD-SAM-990P-2T", name: "Samsung 990 Pro 2TB", amman: 25, irbid: 12, aqaba: 8, threshold: 10, status: "OK" },
  { sku: "RAM-CRS-D5-32", name: "Corsair DDR5-6000 32GB", amman: 20, irbid: 10, aqaba: 8, threshold: 8, status: "OK" },
  { sku: "PSU-CRS-850", name: "Corsair RM850x", amman: 2, irbid: 1, aqaba: 0, threshold: 5, status: "Low" },
  { sku: "PER-LOG-GPXS2", name: "Logitech G Pro X Superlight 2", amman: 0, irbid: 0, aqaba: 0, threshold: 5, status: "Out" },
  { sku: "MB-ASUS-B650E", name: "ASUS ROG Strix B650E-E", amman: 8, irbid: 3, aqaba: 1, threshold: 5, status: "OK" },
  { sku: "MON-LG-27GP850", name: "LG 27GP850-B 27\"", amman: 5, irbid: 3, aqaba: 1, threshold: 3, status: "OK" },
];

const statusColors: Record<string, string> = {
  OK: "text-green-600",
  Low: "text-yellow-600",
  Out: "text-red-600",
};

export default function InventoryPage() {
  const [warehouseFilter, setWarehouseFilter] = useState("all");
  const [showTransfer, setShowTransfer] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Inventory</h1>
          <p className="text-sm text-zinc-500">Multi-warehouse stock management</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowTransfer(!showTransfer)} className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            Transfer Stock
          </button>
          <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">+ Receive Stock</button>
        </div>
      </div>

      {/* Warehouse Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {warehouses.map((wh) => (
          <div key={wh.id} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{wh.name}</h3>
              <span className="text-xs text-zinc-400">{wh.location}</span>
            </div>
            <div className="mt-3 flex items-end justify-between">
              <div>
                <p className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">{wh.items}</p>
                <p className="text-xs text-zinc-500">unique SKUs</p>
              </div>
              <div className="text-end">
                <div className="mb-1 h-2 w-24 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                  <div className={`h-full rounded-full ${wh.capacity > 80 ? "bg-red-500" : wh.capacity > 60 ? "bg-yellow-500" : "bg-green-500"}`} style={{ width: `${wh.capacity}%` }} />
                </div>
                <p className="text-xs text-zinc-500">{wh.capacity}% capacity</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Transfer modal */}
      {showTransfer && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 dark:border-blue-900 dark:bg-blue-950/30">
          <h3 className="mb-3 font-semibold text-blue-900 dark:text-blue-300">Transfer Stock</h3>
          <div className="grid grid-cols-4 gap-3">
            <select className="rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              <option>Select SKU…</option>
              {inventory.map((i) => <option key={i.sku} value={i.sku}>{i.name}</option>)}
            </select>
            <select className="rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              <option>From warehouse</option>
              {warehouses.map((w) => <option key={w.id}>{w.name}</option>)}
            </select>
            <select className="rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              <option>To warehouse</option>
              {warehouses.map((w) => <option key={w.id}>{w.name}</option>)}
            </select>
            <div className="flex gap-2">
              <input type="number" placeholder="Qty" min={1} className="w-20 rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100" />
              <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Transfer</button>
            </div>
          </div>
        </div>
      )}

      {/* Inventory Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 dark:border-zinc-800">
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Product</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">SKU</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Amman</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Irbid</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Aqaba</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Total</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Threshold</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {inventory.map((item) => {
              const total = item.amman + item.irbid + item.aqaba;
              return (
                <tr key={item.sku} className="hover:bg-zinc-50 dark:hover:bg-zinc-900">
                  <td className="px-5 py-3 font-medium text-zinc-900 dark:text-zinc-100">{item.name}</td>
                  <td className="px-5 py-3 font-mono text-xs text-zinc-500">{item.sku}</td>
                  <td className="px-5 py-3 text-end text-zinc-700 dark:text-zinc-300">{item.amman}</td>
                  <td className="px-5 py-3 text-end text-zinc-700 dark:text-zinc-300">{item.irbid}</td>
                  <td className="px-5 py-3 text-end text-zinc-700 dark:text-zinc-300">{item.aqaba}</td>
                  <td className="px-5 py-3 text-end font-semibold text-zinc-900 dark:text-zinc-100">{total}</td>
                  <td className="px-5 py-3 text-end text-zinc-500">{item.threshold}</td>
                  <td className={`px-5 py-3 font-semibold ${statusColors[item.status]}`}>{item.status === "Out" ? "Out of Stock" : item.status === "Low" ? "Low Stock" : "In Stock"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
