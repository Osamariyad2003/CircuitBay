"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { adminApi, type AdminOrderDto, type AdminOrderListResponse } from "@/lib/api/services";
import { formatJod } from "@/lib/utils/format";

const ORDER_STATUSES = ["Pending", "Confirmed", "Packed", "Shipped", "Delivered", "Cancelled", "Refunded"];

const statusColors: Record<string, string> = {
  Pending: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400",
  Confirmed: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  Packed: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  Shipped: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  Delivered: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  Cancelled: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  Refunded: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
};

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  return `"${str.replace(/"/g, '""')}"`;
}

export default function OrdersPage() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get("search") ?? "";

  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState(initialSearch);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminOrderListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.orders({
        status: statusFilter === "All" ? undefined : statusFilter,
        search: search.trim() || undefined,
        page,
        pageSize: 20,
      });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadOrders();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadOrders]);

  const handleStatusChange = async (order: AdminOrderDto, nextStatus: string) => {
    if (nextStatus === order.status) return;
    setUpdatingId(order.id);
    setError(null);
    try {
      await adminApi.updateOrderStatus(order.id, nextStatus);
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update order status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCsv = () => {
    const rows = data?.items ?? [];
    if (rows.length === 0) return;
    const header = ["OrderNumber", "Customer", "Email", "Phone", "City", "Status", "PaymentMethod", "PaymentStatus", "TotalJod", "CreatedAt"];
    const lines = [
      header.join(","),
      ...rows.map((o) =>
        [
          o.orderNumber, o.customerName, o.email, o.phone, o.city ?? "",
          o.status, o.paymentMethod, o.paymentStatus, o.totalJod.toFixed(3), o.createdAt,
        ].map(escapeCsvCell).join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `circuitbay-orders-page-${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const orders = data?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Orders</h1>
          <p className="text-sm text-zinc-500">{data?.totalCount ?? 0} total orders</p>
        </div>
        <button
          onClick={handleExportCsv}
          disabled={orders.length === 0}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Export CSV
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          placeholder="Search order #, customer, or email…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="h-9 w-72 rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
        />
        {["All", ...ORDER_STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => {
              setStatusFilter(s);
              setPage(1);
            }}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${statusFilter === s ? "bg-blue-600 text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400"}`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 dark:border-zinc-800">
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Order</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Customer</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Status</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Payment</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">City</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Total</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {loading && !data ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-sm text-zinc-400">Loading orders…</td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-sm text-zinc-400">No orders match your filters.</td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900">
                  <td className="px-5 py-3">
                    <span className="font-mono text-xs font-semibold text-blue-600">{order.orderNumber}</span>
                    <p className="text-[11px] text-zinc-400">{order.itemCount} item(s)</p>
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">{order.customerName}</p>
                    <p className="text-xs text-zinc-400">{order.email}</p>
                  </td>
                  <td className="px-5 py-3">
                    <select
                      value={order.status}
                      disabled={updatingId === order.id}
                      onChange={(e) => void handleStatusChange(order, e.target.value)}
                      className={`rounded-full border-0 px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 ${statusColors[order.status] ?? statusColors.Pending}`}
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s} className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-5 py-3 text-xs text-zinc-600 dark:text-zinc-400">
                    <p className="font-medium">{order.paymentMethod}</p>
                    <p className="text-zinc-400">{order.paymentStatus}</p>
                  </td>
                  <td className="px-5 py-3 text-zinc-600 dark:text-zinc-400">{order.city || "—"}</td>
                  <td className="px-5 py-3 text-end font-semibold text-zinc-900 dark:text-zinc-100">
                    {formatJod(order.totalJod)}
                  </td>
                  <td className="px-5 py-3 text-end text-xs text-zinc-500">
                    {new Date(order.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <p className="text-zinc-500">
            Page {data.page} of {data.totalPages}
          </p>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium disabled:opacity-40 dark:border-zinc-700"
            >
              Previous
            </button>
            <button
              disabled={page >= data.totalPages}
              onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium disabled:opacity-40 dark:border-zinc-700"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
