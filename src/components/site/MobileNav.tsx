"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Locale } from "@/app/[lang]/dictionaries";

type NavDict = {
  home: string;
  products: string;
  about: string;
  story: string;
  contact: string;
  shopAll: string;
  bestSellers: string;
  refundPolicy: string;
};

type Categories = {
  him: string;
  her: string;
  unisex: string;
};

function HamburgerIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="M1 3.5H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M1 10.5H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 12L2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Mobile menu drawer styled like the reference site: a compact two-line
 * hamburger (14px) in the header bar opens a full-height side drawer
 * (95vw, max 500px) sliding from the inline-start edge, with big
 * EB Garamond links and a close (×) button inside.
 */
export function MobileNav({
  lang,
  dict,
  categories,
}: {
  lang: Locale;
  dict: NavDict;
  categories: Categories;
}) {
  const [open, setOpen] = useState(false);
  const isAr = lang === "ar";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const links = [
    { href: `/${lang}/products`, label: dict.shopAll },
    { href: `/${lang}/products`, label: dict.bestSellers },
    { href: `/${lang}/products?cat=HIM`, label: categories.him },
    { href: `/${lang}/products?cat=HER`, label: categories.her },
    { href: `/${lang}/products?cat=UNISEX`, label: categories.unisex },
    { href: `/${lang}/contact`, label: dict.refundPolicy },
  ];

  const secondaryLinks = [
    { href: `/${lang}`, label: dict.home },
    { href: `/${lang}/about`, label: dict.about },
    { href: `/${lang}/story`, label: dict.story },
    { href: `/${lang}/contact`, label: dict.contact },
  ];

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Menu"
        aria-expanded={open}
        aria-haspopup="dialog"
        className="flex h-10 w-10 items-center justify-center text-black transition-opacity hover:opacity-60"
      >
        <HamburgerIcon />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-[70] bg-black/40"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="fixed top-0 z-[71] flex h-full w-[95vw] max-w-[500px] flex-col bg-white shadow-2xl"
            style={{
              [isAr ? "right" : "left"]: 0,
            }}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
              <span className="font-eb text-2xl font-bold tracking-[0.08em] text-black">
                CRAVE
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="flex h-10 w-10 items-center justify-center rounded-full text-black transition-colors hover:bg-black/5"
              >
                <CloseIcon />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-6 py-6" aria-label="Mobile">
              <ul className="space-y-1">
                {links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      onClick={() => setOpen(false)}
                      className="block py-2 font-eb text-[28px] leading-tight font-bold text-black transition-colors hover:text-black/60"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="mt-8 border-t border-neutral-200 pt-5">
                <ul className="space-y-2.5">
                  {secondaryLinks.map((l) => (
                    <li key={l.label}>
                      <Link
                        href={l.href}
                        onClick={() => setOpen(false)}
                        className="block font-eb text-base text-black/60 transition-colors hover:text-black"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>

            <div className="border-t border-neutral-200 px-6 py-4">
              <p className="text-center font-eb text-sm text-black/50">
                CRAVE — Maison de Parfum
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
