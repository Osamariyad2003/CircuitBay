import Image from "next/image";
import Link from "next/link";

interface PromoBanner {
  id: string;
  image: string;
  tag: string;
  title: string;
  description: string;
  cta: string;
  href: string;
  color: string;
  textColor?: string;
}

export function PromoBannerGrid({ banners }: { banners: PromoBanner[] }) {
  if (banners.length === 0) return null;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {banners.map((banner) => (
        <Link
          key={banner.id}
          href={banner.href}
          className="group relative overflow-hidden rounded-xl"
          style={{ backgroundColor: banner.color }}
        >
          <div className="relative z-10 flex min-h-[200px] flex-col justify-between p-5 sm:min-h-[220px] sm:p-6">
            <span
              className="w-fit rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
              style={{
                backgroundColor: "rgba(255,255,255,0.15)",
                color: banner.textColor || "#fff",
              }}
            >
              {banner.tag}
            </span>
            <div>
              <h3
                className="mt-4 text-lg font-bold leading-tight sm:text-xl"
                style={{ color: banner.textColor || "#fff" }}
              >
                {banner.title}
              </h3>
              <p
                className="mt-1 text-xs leading-relaxed"
                style={{
                  color: banner.textColor
                    ? `${banner.textColor}cc`
                    : "rgba(255,255,255,0.7)",
                }}
              >
                {banner.description}
              </p>
              <span
                className="mt-3 inline-flex items-center gap-1 text-sm font-semibold transition-all group-hover:gap-2"
                style={{ color: banner.textColor || "#fff" }}
              >
                {banner.cta}
                <svg
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2.5}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
                  />
                </svg>
              </span>
            </div>
          </div>
          {banner.image && (
            <Image
              src={banner.image}
              alt=""
              fill
              className="object-cover opacity-25 transition-transform duration-500 group-hover:scale-105"
              unoptimized
            />
          )}
        </Link>
      ))}
    </div>
  );
}

export function FullWidthBanner({
  image,
  tag,
  title,
  description,
  cta,
  href,
  align = "left",
}: {
  image: string;
  tag: string;
  title: string;
  description: string;
  cta: string;
  href: string;
  align?: "left" | "center" | "right";
}) {
  const alignClass =
    align === "center"
      ? "items-center text-center"
      : align === "right"
        ? "items-end text-end"
        : "items-start text-start";

  return (
    <Link
      href={href}
      className="group relative block overflow-hidden rounded-xl bg-zinc-900"
    >
      <div
        className={`relative z-10 flex min-h-[180px] flex-col justify-center p-6 sm:min-h-[200px] sm:p-10 ${alignClass}`}
      >
        <span className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white/80 backdrop-blur-sm">
          {tag}
        </span>
        <h3 className="mt-3 max-w-md text-xl font-bold text-white sm:text-2xl">
          {title}
        </h3>
        <p className="mt-1 max-w-sm text-sm text-white/60">{description}</p>
        <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-white transition-all group-hover:gap-3">
          {cta}
          <svg
            className="h-4 w-4 rtl:rotate-180"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
            />
          </svg>
        </span>
      </div>
      {image && (
        <Image
          src={image}
          alt=""
          fill
          className="object-cover opacity-30 transition-transform duration-500 group-hover:scale-[1.03]"
          unoptimized
        />
      )}
    </Link>
  );
}
