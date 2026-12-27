export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isAr = locale === "ar";

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-16">
      <h1 className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
        {isAr ? "مرحباً بكم في سيركت باي" : "Welcome to CircuitBay"}
      </h1>
      <p className="mt-4 max-w-lg text-center text-lg text-zinc-600 dark:text-zinc-400">
        {isAr
          ? "وجهتك الأولى للإلكترونيات وأجهزة الكمبيوتر في الأردن"
          : "Jordan's premier destination for electronics, PC components, and custom builds."}
      </p>
    </main>
  );
}
