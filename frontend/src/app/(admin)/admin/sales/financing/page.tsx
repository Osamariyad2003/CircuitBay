"use client";

const applications = [
  { id: "FIN-001", customer: "Ahmad Nasser", amount: 2400.0, term: "12 months", monthly: 215.0, status: "Approved", score: 720, date: "2026-12-27" },
  { id: "FIN-002", customer: "Lina Haddad", amount: 1800.0, term: "6 months", monthly: 310.0, status: "Pending Review", score: 680, date: "2026-12-27" },
  { id: "FIN-003", customer: "Omar Khatib", amount: 5000.0, term: "24 months", monthly: 230.0, status: "Active", score: 750, date: "2026-12-20" },
  { id: "FIN-004", customer: "Sara Mansour", amount: 900.0, term: "3 months", monthly: 305.0, status: "Completed", score: 710, date: "2026-11-15" },
  { id: "FIN-005", customer: "Fadi Ayyad", amount: 3200.0, term: "12 months", monthly: 285.0, status: "Rejected", score: 520, date: "2026-12-26" },
];

const statusColors: Record<string, string> = {
  "Pending Review": "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  Approved: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  Active: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  Completed: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400",
  Rejected: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

export default function FinancingPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Financing</h1>
          <p className="text-sm text-zinc-500">Installment plan applications</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Active Plans", value: "1", color: "text-green-600" },
          { label: "Pending Review", value: "1", color: "text-yellow-600" },
          { label: "Total Financed", value: "JOD 13,300", color: "text-blue-600" },
          { label: "Monthly Revenue", value: "JOD 1,345", color: "text-zinc-900 dark:text-zinc-100" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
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
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Amount</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Term</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Monthly</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Score</th>
              <th className="px-5 py-3 text-start font-medium text-zinc-500">Status</th>
              <th className="px-5 py-3 text-end font-medium text-zinc-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {applications.map((app) => (
              <tr key={app.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900">
                <td className="px-5 py-3 font-mono text-xs font-semibold text-blue-600">{app.id}</td>
                <td className="px-5 py-3 font-medium text-zinc-900 dark:text-zinc-100">{app.customer}</td>
                <td className="px-5 py-3 text-end font-semibold text-zinc-900 dark:text-zinc-100">JOD {app.amount.toLocaleString()}</td>
                <td className="px-5 py-3 text-zinc-600 dark:text-zinc-400">{app.term}</td>
                <td className="px-5 py-3 text-end text-zinc-700 dark:text-zinc-300">JOD {app.monthly}</td>
                <td className="px-5 py-3 text-end"><span className={app.score >= 700 ? "text-green-600" : app.score >= 600 ? "text-yellow-600" : "text-red-600"}>{app.score}</span></td>
                <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusColors[app.status]}`}>{app.status}</span></td>
                <td className="px-5 py-3 text-end">
                  {app.status === "Pending Review" && (
                    <>
                      <button className="text-xs font-medium text-green-600 hover:underline">Approve</button>
                      <span className="mx-1 text-zinc-300">|</span>
                      <button className="text-xs font-medium text-red-600 hover:underline">Reject</button>
                    </>
                  )}
                  {app.status !== "Pending Review" && <button className="text-xs font-medium text-blue-600 hover:underline">View</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
