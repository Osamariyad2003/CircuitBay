"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useCallback } from "react";

export interface HeroSlide {
  id: string;
  image: string;
  title: string;
  subtitle: string;
  cta: string;
  href: string;
  color: "dark" | "blue" | "gradient";
}

export function HeroCarousel({
  slides,
  autoPlay = 5000,
}: {
  slides: HeroSlide[];
  autoPlay?: number;
}) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  const next = useCallback(() => {
    setCurrent((c) => (c + 1) % slides.length);
  }, [slides.length]);

  const prev = useCallback(() => {
    setCurrent((c) => (c - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const id = setInterval(next, autoPlay);
    return () => clearInterval(id);
  }, [paused, next, autoPlay, slides.length]);

  if (slides.length === 0) return null;

  const slide = slides[current];

  const bgClass =
    slide.color === "blue"
      ? "bg-blue-700"
      : slide.color === "gradient"
        ? "bg-gradient-to-br from-zinc-900 via-zinc-800 to-blue-900"
        : "bg-zinc-900";

  return (
    <div
      className={`relative overflow-hidden rounded-xl ${bgClass}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative z-10 flex min-h-[320px] flex-col justify-end p-6 sm:min-h-[400px] sm:p-10 lg:min-h-[440px]">
        <p className="text-xs font-semibold uppercase tracking-widest text-white/60">
          {slide.subtitle}
        </p>
        <h2 className="mt-2 max-w-lg text-2xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
          {slide.title}
        </h2>
        <Link
          href={slide.href}
          className="mt-6 inline-flex w-fit items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-zinc-900 shadow-lg transition-all hover:bg-zinc-100 hover:shadow-xl"
        >
          {slide.cta}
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
        </Link>
      </div>

      {/* Background image */}
      {slide.image && (
        <Image
          src={slide.image}
          alt=""
          fill
          className="object-cover opacity-40 transition-all duration-700"
          unoptimized
          priority={current === 0}
        />
      )}

      {/* Nav arrows */}
      {slides.length > 1 && (
        <>
          <button
            onClick={prev}
            className="absolute start-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm transition-colors hover:bg-black/50"
            aria-label="Previous slide"
          >
            <svg className="h-5 w-5 rtl:rotate-180" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
            </svg>
          </button>
          <button
            onClick={next}
            className="absolute end-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm transition-colors hover:bg-black/50"
            aria-label="Next slide"
          >
            <svg className="h-5 w-5 rtl:rotate-180" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
            </svg>
          </button>

          {/* Dots */}
          <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`h-2 rounded-full transition-all ${
                  i === current
                    ? "w-6 bg-white"
                    : "w-2 bg-white/40 hover:bg-white/60"
                }`}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
