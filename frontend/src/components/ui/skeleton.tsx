import { cn } from "cn"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  )
}

function ProductCardSkeleton({ viewMode = "grid" }: { viewMode?: "grid" | "list" }) {
  if (viewMode === "list") {
    return (
      <div className="flex gap-6 rounded-lg border border-zinc-100 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
        <Skeleton className="h-40 w-40 shrink-0 rounded-lg" />
        <div className="flex flex-1 flex-col gap-2 py-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="mt-1 h-4 w-12" />
          <Skeleton className="mt-auto h-6 w-24" />
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-zinc-100 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
      <Skeleton className="h-48 w-full rounded-lg" />
      <div className="mt-3 space-y-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-6 w-24" />
      </div>
      <Skeleton className="mt-3 h-9 w-full rounded-md" />
    </div>
  );
}

function ProductGridSkeleton({
  count = 6,
  viewMode = "grid",
}: {
  count?: number;
  viewMode?: "grid" | "list";
}) {
  return (
    <div
      className={
        viewMode === "grid"
          ? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          : "flex flex-col gap-4"
      }
    >
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} viewMode={viewMode} />
      ))}
    </div>
  );
}

function HeroSkeleton() {
  return (
    <div className="grid gap-4 py-6 lg:grid-cols-5 lg:py-8">
      <Skeleton className="min-h-[320px] rounded-xl lg:col-span-3 lg:min-h-[440px]" />
      <div className="flex gap-4 lg:col-span-2 lg:flex-col">
        <Skeleton className="min-h-[140px] flex-1 rounded-xl" />
        <Skeleton className="min-h-[140px] flex-1 rounded-xl" />
      </div>
    </div>
  );
}

function BannerSkeleton() {
  return <Skeleton className="min-h-[200px] w-full rounded-xl" />;
}

function PromoBannerGridSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <BannerSkeleton />
      <BannerSkeleton />
      <BannerSkeleton />
    </div>
  );
}

export { Skeleton, ProductCardSkeleton, ProductGridSkeleton, HeroSkeleton, BannerSkeleton, PromoBannerGridSkeleton }
