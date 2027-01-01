"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { adminApi, type AdminInventoryItemDto } from "@/lib/api/services";

export default function InventoryPage() {
  const [items, setItems] = useState<AdminInventoryItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [warehouseFilter, setWarehouseFilter] = useState("all");
  const [mode, setMode] = useState<"none" | "transfer" | "receive">("none");
  const [submitting, setSubmitting] = useState(false);

  const [transferForm, setTransferForm] = useState({ sku: "", fromWarehouse: "", toWarehouse: "", quantity: "1" });
  const [receiveForm, setReceiveForm] = useState({ sku: "", warehouse: "", quantity: "1" });

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.inventory();
      setItems(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadInventory();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadInventory]);

  const warehouses = useMemo(() => {
    const map = new Map<string, { name: string; skus: number; totalUnits: number; lowStock: number }>();
    for (const row of items) {
      const existing = map.get(row.warehouseName) ?? { name: row.warehouseName, skus: 0, totalUnits: 0, lowStock: 0 };
      existing.skus += 1;
      existing.totalUnits += row.availableQty;
      if (row.availableQty <= row.reorderThreshold) existing.lowStock += 1;
      map.set(row.warehouseName, existing);
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [items]);

  const uniqueSkus = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of items) {
      if (!map.has(row.sku)) map.set(row.sku, row.productName);
    }
    return Array.from(map.entries()).map(([sku, name]) => ({ sku, name }));
  }, [items]);

  const filteredItems = warehouseFilter === "all"
    ? items
    : items.filter((i) => i.warehouseName === warehouseFilter);

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const qty = parseInt(transferForm.quantity, 10);
    if (!transferForm.sku || !transferForm.fromWarehouse || !transferForm.toWarehouse || Number.isNaN(qty) || qty <= 0) {
      setError("Please complete all transfer fields with a valid quantity.");
      return;
    }
    setSubmitting(true);
    try {
      await adminApi.transferStock({
        sku: transferForm.sku,
        fromWarehouse: transferForm.fromWarehouse,
        toWarehouse: transferForm.toWarehouse,
        quantity: qty,
      });
      setMessage(`Transferred ${qty} × ${transferForm.sku} from ${transferForm.fromWarehouse} to ${transferForm.toWarehouse}.`);
      setTransferForm({ sku: "", fromWarehouse: "", toWarehouse: "", quantity: "1" });
      setMode("none");
      await loadInventory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to transfer stock");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReceive = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const qty = parseInt(receiveForm.quantity, 10);
    if (!receiveForm.sku || !receiveForm.warehouse || Number.isNaN(qty) || qty <= 0) {
      setError("Please complete all receive fields with a valid quantity.");
      return;
    }
    setSubmitting(true);
    try {
      await adminApi.receiveStock({
        sku: receiveForm.sku,
        warehouse: receiveForm.warehouse,
        quantity: qty,
      });
      setMessage(`Received ${qty} × ${receiveForm.sku} into ${receiveForm.warehouse}.`);
      setReceiveForm({ sku: "", warehouse: "", quantity: "1" });
      setMode("none");
      await loadInventory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to receive stock");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Inventory</h1>
          <p className="text-sm text-zinc-500">Live multi-warehouse stock management</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setMode(mode === "transfer" ? "none" : "transfer")}
            className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
          >
            Transfer Stock
          </button>
          <button
            onClick={() => setMode(mode === "receive" ? "none" : "receive")}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            + Receive Stock
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-400">
          {message}
        </div>
      )}

      {/* Warehouse filter cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {warehouses.map((wh) => (
          <button
            key={wh.name}
            type="button"
            onClick={() => setWarehouseFilter(warehouseFilter === wh.name ? "all" : wh.name)}
            className={`rounded-xl border p-4 text-start transition-colors ${warehouseFilter === wh.name ? "border-blue-500 bg-blue-50/40 dark:bg-blue-950/20" : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{wh.name}</h3>
              {wh.lowStock > 0 && (
                <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-[10px] font-semibold text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">
                  {wh.lowStock} low
                </span>
              )}
            </div>
            <div className="mt-3 flex items-end justify-between">
              <div>
                <p className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">{wh.totalUnits}</p>
                <p className="text-xs text-zinc-500">available units</p>
              </div>
              <p className="text-xs text-zinc-500">{wh.skus} SKUs</p>
            </div>
          </button>
        ))}
      </div>

      {mode === "transfer" && (
        <form onSubmit={handleTransfer} className="rounded-xl border border-blue-200 bg-blue-50 p-5 dark:border-blue-900 dark:bg-blue-950/30">
          <h3 className="mb-3 font-semibold text-blue-900 dark:text-blue-300">Transfer Stock</h3>
          <div className="grid gap-3 md:grid-cols-4">
            <select
              value={transferForm.sku}
              onChange={(e) => setTransferForm((f) => ({ ...f, sku: e.target.value }))}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              <option value="">Select SKU…</option>
              {uniqueSkus.map((s) => <option key={s.sku} value={s.sku}>{s.sku} — {s.name}</option>)}
            </select>
            <select
              value={transferForm.fromWarehouse}
              onChange={(e) => setTransferForm((f) => ({ ...f, fromWarehouse: e.target.value }))}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              <option value="">From warehouse</option>
              {warehouses.map((w) => <option key={w.name} value={w.name}>{w.name}</option>)}
            </select>
            <select
              value={transferForm.toWarehouse}
              onChange={(e) => setTransferForm((f) => ({ ...f, toWarehouse: e.target.value }))}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              <option value="">To warehouse</option>
              {warehouses.map((w) => <option key={w.name} value={w.name}>{w.name}</option>)}
            </select>
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                value={transferForm.quantity}
                onChange={(e) => setTransferForm((f) => ({ ...f, quantity: e.target.value }))}
                className="w-24 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
              <button disabled={submitting} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
                {submitting ? "Saving…" : "Transfer"}
              </button>
            </div>
          </div>
        </form>
      )}

      {mode === "receive" && (
        <form onSubmit={handleReceive} className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950/30">
          <h3 className="mb-3 font-semibold text-emerald-900 dark:text-emerald-300">Receive Stock</h3>
          <div className="grid gap-3 md:grid-cols-3">
            <select
              value={receiveForm.sku}
              onChange={(e) => setReceiveForm((f) => ({ ...f, sku: e.target.value }))}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              <option value="">Select SKU…</option>
              {uniqueSkus.map((s) => <option key={s.sku} value={s.sku}>{s.sku} — {s.name}</option>)}
            </select>
            <select
              value={receiveForm.warehouse}
              onChange={(e) => setReceiveForm((f) => ({ ...f, warehouse: e.target.value }))}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              <option value="">Warehouse</option>
              {warehouses.map((w) => <option key={w.name} value={w.name}>{w.name}</option>)}
            </select>
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                value={receiveForm.quantity}
                onChange={(e) => setReceiveForm((f) => ({ ...f, quantity: e.target.value }))}
                className="w-24 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
              <button disabled={submitting} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50">
                {submitting ? "Saving…" : "Receive"}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 dark:border-zinc-800">
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Product</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">SKU</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Warehouse</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">On Hand</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Reserved</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Available</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Threshold</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {loading && items.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-sm text-zinc-400">Loading inventory…</td>
              </tr>
            ) : filteredItems.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-sm text-zinc-400">No inventory records found.</td>
              </tr>
            ) : (
              filteredItems.map((item) => {
                const status = item.availableQty <= 0 ? "Out" : item.availableQty <= item.reorderThreshold ? "Low" : "OK";
                const color = status === "Out" ? "text-red-600" : status === "Low" ? "text-yellow-600" : "text-green-600";
                const label = status === "Out" ? "Out of Stock" : status === "Low" ? "Low Stock" : "In Stock";
                return (
                  <tr key={item.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900">
                    <td className="px-5 py-3 font-medium text-zinc-900 dark:text-zinc-100">{item.productName}</td>
                    <td className="px-5 py-3 font-mono text-xs text-zinc-500">{item.sku}</td>
                    <td className="px-5 py-3 text-zinc-600 dark:text-zinc-400">{item.warehouseName}</td>
                    <td className="px-5 py-3 text-end text-zinc-700 dark:text-zinc-300">{item.onHandQty}</td>
                    <td className="px-5 py-3 text-end text-zinc-500">{item.reservedQty}</td>
                    <td className="px-5 py-3 text-end font-semibold text-zinc-900 dark:text-zinc-100">{item.availableQty}</td>
                    <td className="px-5 py-3 text-end text-zinc-500">{item.reorderThreshold}</td>
                    <td className={`px-5 py-3 font-semibold ${color}`}>{label}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
