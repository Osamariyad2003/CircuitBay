"use client";

const rmaItems = [
  { id: "RMA-7f3a", order: "CB-261220-abc", customer: "Ahmad Nasser", product: "Corsair RM850x PSU", reason: "DOA — no power output", status: "Approved", created: "2026-12-25" },
  { id: "RMA-8b4c", order: "CB-261218-def", customer: "Lina Haddad", product: "LG 27GP850-B Monitor", reason: "Dead pixels (3 in center)", status: "Pending", created: "2026-12-26" },
  { id: "RMA-9d5e", order: "CB-261215-ghi", customer: "Omar Khatib", product: "Logitech G Pro X Superlight 2", reason: "Scroll wheel defect", status: "Shipped Back", created: "2026-12-22" },
  { id: "RMA-1a2b", order: "CB-261210-jkl", customer: "Sara Mansour", product: "Samsung 990 Pro 2TB", reason: "SMART errors after 2 days", status: "Refunded", created: "2026-12-18" },
  { id: "RMA-3c4d", order: "CB-261205-mno", customer: "Fadi Ayyad", product: "ASUS ROG Strix B650E-E", reason: "Changed mind", status: "Rejected", created: "2026-12-20" },
];

const statusColors: Record<string, string> = {
  Pending: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  Approved: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  "Shipped Back": "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  Refunded: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  Replaced: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  Rejected: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

export default function RMAPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">RMA Queue</h1>
          <p className="text-sm text-zinc-500">Return Merchandise Authorization management</p>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-4">
        {[
          { label: "Pending", count: 1, color: "text-yellow-600" },
          { label: "Approved", count: 1, color: "text-blue-600" },
          { label: "In Transit", count: 1, color: "text-purple-600" },
          { label: "Resolved", count: 1, color: "text-green-600" },
          { label: "Rejected", count: 1, color: "text-red-600" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <p className={`text-2xl font-bold ${s.color}`}>{s.count}</p>
            <p className="text-xs text-zinc-500">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 dark:border-zinc-800">
              <th className="px-5 py-3 text-start font-medium text-zinc-500">RMA #</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Customer</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Product</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Reason</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Status</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Date</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {rmaItems.map((rma) => (
              <tr key={rma.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900">
                <td className="px-5 py-3 font-mono text-xs font-semibold text-blue-600">{rma.id}</td>
                <td className="px-5 py-3 font-medium text-zinc-900 dark:text-zinc-100">{rma.customer}</td>
                <td className="px-5 py-3 text-zinc-700 dark:text-zinc-300">{rma.product}</td>
                <td className="max-w-xs truncate px-5 py-3 text-xs text-zinc-500">{rma.reason}</td>
                <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusColors[rma.status]}`}>{rma.status}</span></td>
                <td className="px-5 py-3 text-end text-xs text-zinc-500">{rma.created}</td>
                <td className="px-5 py-3 text-end">
                  {rma.status === "Pending" && (
                    <>
                      <button className="text-xs font-medium text-green-600 hover:underline">Approve</button>
                      <span className="mx-1 text-zinc-300">|</span>
                      <button className="text-xs font-medium text-red-600 hover:underline">Reject</button>
                    </>
                  )}
                  {rma.status !== "Pending" && <button className="text-xs font-medium text-blue-600 hover:underline">View</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
