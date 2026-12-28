import Link from "next/link";

export default function RootNotFound() {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-white text-zinc-900">
        <h1 className="text-7xl font-bold">404</h1>
        <p className="mt-4 text-lg text-zinc-600">Page not found</p>
        <Link
          href="/en"
          className="mt-6 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Back to CircuitBay
        </Link>
      </body>
    </html>
  );
}
