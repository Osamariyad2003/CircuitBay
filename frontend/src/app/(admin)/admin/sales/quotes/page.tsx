"use client";

const quotes = [
  { id: "QT-2026-001", company: "TechPro Solutions", contact: "Khaled Tariq", items: 25, total: 12450.0, status: "Pending", validUntil: "2027-01-15", created: "2026-12-20" },
  { id: "QT-2026-002", company: "Jordan IT Academy", contact: "Dr. Reem Nasser", items: 50, total: 24000.0, status: "Accepted", validUntil: "2027-01-10", created: "2026-12-18" },
  { id: "QT-2026-003", company: "Golden Byte Cafe", contact: "Samer Obeidat", items: 10, total: 4500.0, status: "Expired", validUntil: "2026-12-25", created: "2026-12-10" },
  { id: "QT-2026-004", company: "Amman Tech Hub", contact: "Laila Farah", items: 15, total: 7800.0, status: "Pending", validUntil: "2027-01-20", created: "2026-12-26" },
];

const statusColors: Record<string, string> = {
  Pending: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  Accepted: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  Rejected: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  Expired: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
};

export default function QuotesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">B2B Quotes</h1>
          <p className="text-sm text-zinc-500">Manage business quotations</p>
        </div>
        <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">+ New Quote</button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 dark:border-zinc-800">
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Quote #</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Company</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Items</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Total</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Status</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Valid Until</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {quotes.map((q) => (
              <tr key={q.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900">
                <td className="px-5 py-3 font-mono text-xs font-semibold text-blue-600">{q.id}</td>
                <td className="px-5 py-3">
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">{q.company}</p>
                  <p className="text-xs text-zinc-400">{q.contact}</p>
                </td>
                <td className="px-5 py-3 text-end text-zinc-700 dark:text-zinc-300">{q.items}</td>
                <td className="px-5 py-3 text-end font-semibold text-zinc-900 dark:text-zinc-100">JOD {q.total.toLocaleString()}</td>
                <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusColors[q.status]}`}>{q.status}</span></td>
                <td className="px-5 py-3 text-end text-xs text-zinc-500">{q.validUntil}</td>
                <td className="px-5 py-3 text-end">
                  <button className="text-xs font-medium text-blue-600 hover:underline">View</button>
                  <span className="mx-1 text-zinc-300">|</span>
                  <button className="text-xs font-medium text-blue-600 hover:underline">PDF</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
