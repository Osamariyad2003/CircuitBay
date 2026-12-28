"use client";

const inquiries = [
  { id: "INQ-001", customer: "Mohammad Ali", phone: "+962 79 123 4567", product: "RTX 4090", channel: "WhatsApp", status: "New", date: "2026-12-27", notes: "Wants bulk pricing for 5 units" },
  { id: "INQ-002", customer: "Dina Khalil", phone: "+962 78 234 5678", product: "Custom PC Build", channel: "Phone", status: "Contacted", date: "2026-12-27", notes: "Budget JOD 2,000, gaming focus" },
  { id: "INQ-003", customer: "Basel Qasem", phone: "+962 77 345 6789", product: "Server Parts", channel: "Email", status: "Quoted", date: "2026-12-26", notes: "B2B — 10x 64GB ECC RAM" },
  { id: "INQ-004", customer: "Rana Haddad", phone: "+962 79 456 7890", product: "MacBook Pro M4", channel: "Walk-in", status: "Won", date: "2026-12-25", notes: "Closed at JOD 1,650" },
  { id: "INQ-005", customer: "Tariq Said", phone: "+962 78 567 8901", product: "Monitors", channel: "WhatsApp", status: "Lost", date: "2026-12-24", notes: "Found cheaper elsewhere" },
];

const statusColors: Record<string, string> = {
  New: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  Contacted: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  Quoted: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  Won: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  Lost: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

export default function InquiriesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Sales Inquiries</h1>
          <p className="text-sm text-zinc-500">Track and convert customer inquiries</p>
        </div>
        <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">+ New Inquiry</button>
      </div>

      {/* Pipeline summary */}
      <div className="grid grid-cols-5 gap-4">
        {[
          { label: "New", count: 1, color: "border-blue-500" },
          { label: "Contacted", count: 1, color: "border-yellow-500" },
          { label: "Quoted", count: 1, color: "border-purple-500" },
          { label: "Won", count: 1, color: "border-green-500" },
          { label: "Lost", count: 1, color: "border-red-500" },
        ].map((s) => (
          <div key={s.label} className={`rounded-lg border-t-4 ${s.color} border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950`}>
            <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{s.count}</p>
            <p className="text-xs text-zinc-500">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 dark:border-zinc-800">
              <th className="px-5 py-3 text-start font-medium text-zinc-500">ID</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Customer</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Product</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Channel</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Status</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Notes</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {inquiries.map((inq) => (
              <tr key={inq.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900">
                <td className="px-5 py-3 font-mono text-xs font-semibold text-blue-600">{inq.id}</td>
                <td className="px-5 py-3">
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">{inq.customer}</p>
                  <p className="text-xs text-zinc-400">{inq.phone}</p>
                </td>
                <td className="px-5 py-3 text-zinc-700 dark:text-zinc-300">{inq.product}</td>
                <td className="px-5 py-3 text-zinc-500">{inq.channel}</td>
                <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusColors[inq.status]}`}>{inq.status}</span></td>
                <td className="max-w-xs truncate px-5 py-3 text-xs text-zinc-500">{inq.notes}</td>
                <td className="px-5 py-3 text-end text-xs text-zinc-500">{inq.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
