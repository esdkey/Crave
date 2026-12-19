"use client";

import { useRef, type ReactNode } from "react";

/** Horizontally scrollable product rail with prev/next arrow buttons. */
export function ProductRail({ children }: { children: ReactNode }) {
  const scroller = useRef<HTMLDivElement | null>(null);

  const scrollBy = (dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.8, 640), behavior: "smooth" });
  };

  return (
    <div className="relative">
      <div
        ref={scroller}
        className="flex snap-x gap-5 overflow-x-auto scroll-smooth pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      <button
        type="button"
        onClick={() => scrollBy(-1)}
        aria-label="Previous"
        className="absolute top-[38%] -left-2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-lg text-black shadow-md transition hover:bg-black hover:text-white md:flex"
      >
        ←
      </button>
      <button
        type="button"
        onClick={() => scrollBy(1)}
        aria-label="Next"
        className="absolute top-[38%] -right-2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-lg text-black shadow-md transition hover:bg-black hover:text-white md:flex"
      >
        →
      </button>
    </div>
  );
}
