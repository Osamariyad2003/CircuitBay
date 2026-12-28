"use client";

const flashSales = [
  { id: 1, name: "Winter Deals 2026", products: 12, discount: "15-30%", starts: "2026-12-20 00:00", ends: "2027-01-05 23:59", status: "Active", revenue: 8450.0 },
  { id: 2, name: "New Year Blowout", products: 20, discount: "20-50%", starts: "2026-12-31 18:00", ends: "2027-01-02 23:59", status: "Scheduled", revenue: 0 },
  { id: 3, name: "Black Friday JO", products: 35, discount: "25-60%", starts: "2026-11-29 00:00", ends: "2026-12-01 23:59", status: "Ended", revenue: 32100.0 },
  { id: 4, name: "Back to School", products: 15, discount: "10-25%", starts: "2026-09-01 00:00", ends: "2026-09-15 23:59", status: "Ended", revenue: 12300.0 },
];

const statusColors: Record<string, string> = {
  Active: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  Scheduled: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  Ended: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
};

export default function FlashSalesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Flash Sales</h1>
          <p className="text-sm text-zinc-500">Time-limited promotions</p>
        </div>
        <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">+ Create Flash Sale</button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {flashSales.map((sale) => (
          <div key={sale.id} className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{sale.name}</h3>
                <p className="text-xs text-zinc-500">{sale.products} products · {sale.discount} off</p>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusColors[sale.status]}`}>{sale.status}</span>
            </div>
            <div className="mt-4 flex items-end justify-between">
              <div className="space-y-1 text-xs text-zinc-500">
                <p>Start: {sale.starts}</p>
                <p>End: {sale.ends}</p>
              </div>
              <div className="text-end">
                <p className="text-xl font-bold text-zinc-900 dark:text-zinc-50">JOD {sale.revenue.toLocaleString()}</p>
                <p className="text-xs text-zinc-500">revenue</p>
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <button className="text-xs font-medium text-blue-600 hover:underline">Edit</button>
              {sale.status === "Active" && <button className="text-xs font-medium text-red-600 hover:underline">End Early</button>}
              {sale.status === "Scheduled" && <button className="text-xs font-medium text-red-600 hover:underline">Cancel</button>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
