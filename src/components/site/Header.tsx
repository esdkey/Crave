import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileNav } from "./MobileNav";
import { HeaderActions } from "./HeaderActions";
import type { Locale } from "@/app/[lang]/dictionaries";
import Link from "next/link";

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
  himSubtitle: string;
  herSubtitle: string;
  unisexSubtitle: string;
};

type Announcement = {
  text: string;
  href: string;
  messages?: string[];
};

export function Header({
  nav,
  categories,
  lang,
  announcement,
}: {
  nav: NavDict;
  categories: Categories;
  lang: Locale;
  announcement?: Announcement;
}) {
  const links = [
    { href: `/${lang}/products`, label: nav.shopAll },
    { href: `/${lang}/products`, label: nav.bestSellers },
    { href: `/${lang}/products?cat=HIM`, label: categories.him },
    { href: `/${lang}/products?cat=HER`, label: categories.her },
    { href: `/${lang}/products?cat=UNISEX`, label: categories.unisex },
    { href: `/${lang}/contact`, label: nav.refundPolicy },
  ];

  const marqueeItems =
    announcement?.messages && announcement.messages.length > 0
      ? announcement.messages
      : announcement
        ? [announcement.text]
        : [];

  return (
    <header className="sticky top-0 z-40 bg-white">
      {/* Announcement marquee — black bar, scrolling messages */}
      {marqueeItems.length > 0 && (
        <div
          className="overflow-hidden bg-black py-2 text-white"
          aria-label={announcement?.text}
        >
          <div className="marquee-track flex w-max items-center gap-10 pe-10">
            {[...marqueeItems, ...marqueeItems, ...marqueeItems, ...marqueeItems].map(
              (msg, i) => (
                <span
                  key={i}
                  className="flex items-center gap-10 font-eb text-sm font-bold tracking-wider whitespace-nowrap uppercase"
                >
                  {msg}
                  <span aria-hidden className="text-white/70">
                    ✦
                  </span>
                </span>
              ),
            )}
          </div>
        </div>
      )}

      {/* Main bar — logo centered, icons at the side */}
      <div className="border-b border-neutral-200 bg-white">
        <div className="relative mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-6">
          <div className="w-24 shrink-0">
            <MobileNav lang={lang} dict={nav} categories={categories} />
          </div>

          <Link
            href={`/${lang}`}
            aria-label="Crave"
            className="absolute left-1/2 -translate-x-1/2 text-center"
          >
            <span className="block font-eb text-4xl leading-none font-bold tracking-[0.08em] text-black md:text-5xl">
              CRAVE
            </span>
            <span className="mt-0.5 block text-[10px] font-bold tracking-[0.45em] text-black/70 uppercase">
              Maison de Parfum
            </span>
          </Link>

          <div className="flex w-24 shrink-0 items-center justify-end gap-2">
            <HeaderActions />
            <LanguageSwitcher lang={lang} />
          </div>
        </div>

        {/* Desktop nav row */}
        <nav
          aria-label="Primary"
          className="mx-auto hidden max-w-7xl items-center justify-center gap-10 px-6 pb-4 md:flex"
        >
          {links.map((l) => (
            <Link
              key={l.label}
              href={l.href}
              className="font-eb text-lg font-bold whitespace-nowrap text-black transition-colors hover:text-black/60"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
