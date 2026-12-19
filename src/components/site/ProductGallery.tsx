"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";

export function ProductGallery({
  images,
  name,
}: {
  images: string[];
  name: string;
}) {
  const list = images.length > 0 ? images : [null];
  const [active, setActive] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const clamped = Math.min(active, list.length - 1);

  const go = useCallback(
    (dir: 1 | -1) => {
      setActive((a) => {
        const cur = Math.min(a, list.length - 1);
        const next = cur + dir;
        if (next < 0 || next >= list.length) return cur;
        return next;
      });
    },
    [list.length],
  );

  useEffect(() => {
    if (!zoomOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomOpen(false);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [zoomOpen, go]);

  const current = list[clamped];

  return (
    <div className="flex flex-col gap-4">
      {/* Main stage (click = zoom viewer like the reference site) */}
      <button
        type="button"
        onClick={() => setZoomOpen(true)}
        aria-label={name}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current == null) return;
          const dx = e.changedTouches[0].clientX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }}
        className="relative block aspect-square w-full touch-pan-y overflow-hidden bg-white"
      >
        {current ? (
          <Image
            src={current}
            alt={name}
            fill
            priority={clamped === 0}
            className="object-contain"
            sizes="(min-width: 1024px) 50vw, 100vw"
          />
        ) : (
          <span className="flex h-full items-center justify-center font-eb text-4xl tracking-[0.3em] text-burgundy/40">
            CRAVE
          </span>
        )}
      </button>

      {/* Mobile dots (swipe via touch handlers on the stage wrapper below) */}
      {list.length > 1 && (
        <div className="flex justify-center gap-2 md:hidden" aria-hidden>
          {list.map((_, i) => (
            <span
              key={i}
              className={`h-2 w-2 rounded-full transition-colors ${
                i === clamped ? "bg-black" : "bg-black/25"
              }`}
            />
          ))}
        </div>
      )}

      {/* Desktop thumbnails */}
      {list.length > 1 && (
        <div className="hidden gap-3 overflow-x-auto pb-1 md:flex">
          {list.map((src, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              aria-label={name}
              aria-pressed={i === clamped}
              className={`relative h-20 w-20 shrink-0 overflow-hidden bg-white transition-opacity ${
                i === clamped ? "opacity-100" : "opacity-60 hover:opacity-100"
              }`}
            >
              {src ? (
                <Image
                  src={src}
                  alt=""
                  fill
                  className="object-contain"
                  sizes="80px"
                />
              ) : (
                <span className="grid h-full place-items-center text-[10px] text-burgundy/40">
                  CRAVE
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Zoom viewer (fullscreen modal with arrows + thumbnails) */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-[80] flex flex-col bg-white"
          role="dialog"
          aria-modal="true"
          aria-label={name}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current == null) return;
            const dx = e.changedTouches[0].clientX - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          }}
        >
          <div className="flex items-center justify-between px-4 py-3">
            <span className="font-eb text-sm font-bold tracking-widest text-black">
              {clamped + 1} / {list.length}
            </span>
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Close"
              className="flex h-10 w-10 items-center justify-center rounded-full text-2xl leading-none text-black transition-colors hover:bg-black/5"
            >
              ×
            </button>
          </div>

          <div className="relative flex-1">
            {current && (
              <Image
                src={current}
                alt={name}
                fill
                className="object-contain"
                sizes="100vw"
              />
            )}
            {list.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  disabled={clamped === 0}
                  aria-label="Previous"
                  className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl text-black shadow transition hover:bg-white disabled:opacity-30"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  disabled={clamped === list.length - 1}
                  aria-label="Next"
                  className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl text-black shadow transition hover:bg-white disabled:opacity-30"
                >
                  →
                </button>
              </>
            )}
          </div>

          {list.length > 1 && (
            <div className="flex justify-center gap-2 overflow-x-auto px-4 py-3">
              {list.map((src, i) =>
                src ? (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActive(i)}
                    aria-label={name}
                    className={`relative h-16 w-16 shrink-0 overflow-hidden bg-white transition-opacity ${
                      i === clamped ? "opacity-100" : "opacity-50 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={src}
                      alt=""
                      fill
                      className="object-contain"
                      sizes="64px"
                    />
                  </button>
                ) : null,
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
