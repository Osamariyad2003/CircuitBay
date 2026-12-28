"use client";

const reviews = [
  { id: 1, customer: "Lina Haddad", product: "NVIDIA RTX 4070 Super", rating: 5, text: "Amazing GPU! Runs everything at max settings.", status: "Published", date: "2026-12-27" },
  { id: 2, customer: "Omar Khatib", product: "AMD Ryzen 7 7800X3D", rating: 5, text: "Best gaming CPU on the market. Zero regrets.", status: "Published", date: "2026-12-26" },
  { id: 3, customer: "Fadi Ayyad", product: "Samsung 990 Pro 2TB", rating: 4, text: "Fast SSD, runs warm under sustained writes though.", status: "Published", date: "2026-12-25" },
  { id: 4, customer: "Guest User", product: "Corsair RM850x", rating: 1, text: "DOA. Waste of money. AVOID.", status: "Flagged", date: "2026-12-26" },
  { id: 5, customer: "Rania Hamed", product: "LG 27GP850-B 27\"", rating: 4, text: "Great colors, stand is a bit wobbly.", status: "Pending", date: "2026-12-27" },
  { id: 6, customer: "Spam Bot", product: "Logitech G Pro X Superlight 2", rating: 5, text: "Buy cheap electronics at spamsite.example! Best deals!", status: "Flagged", date: "2026-12-27" },
];

const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

export default function ReviewsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Reviews</h1>
          <p className="text-sm text-zinc-500">Moderate customer reviews</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Published", count: 3, color: "text-green-600" },
          { label: "Pending", count: 1, color: "text-yellow-600" },
          { label: "Flagged", count: 2, color: "text-red-600" },
          { label: "Avg Rating", count: "4.0", color: "text-blue-600" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <p className={`text-2xl font-bold ${s.color}`}>{s.count}</p>
            <p className="text-xs text-zinc-500">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        {reviews.map((review) => (
          <div key={review.id} className={`rounded-xl border bg-white p-5 dark:bg-zinc-950 ${review.status === "Flagged" ? "border-red-200 dark:border-red-900" : "border-zinc-200 dark:border-zinc-800"}`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-yellow-500">{stars(review.rating)}</span>
                  <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{review.customer}</span>
                </div>
                <p className="text-xs text-zinc-400">on {review.product} · {review.date}</p>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                review.status === "Published" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                review.status === "Pending" ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" :
                "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
              }`}>{review.status}</span>
            </div>
            <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">{review.text}</p>
            <div className="mt-3 flex gap-2">
              {review.status === "Pending" && <button className="text-xs font-medium text-green-600 hover:underline">Approve</button>}
              {review.status === "Flagged" && <button className="text-xs font-medium text-green-600 hover:underline">Publish</button>}
              {review.status !== "Flagged" && <button className="text-xs font-medium text-yellow-600 hover:underline">Flag</button>}
              <button className="text-xs font-medium text-red-600 hover:underline">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
