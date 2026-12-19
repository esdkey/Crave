import Link from "next/link";
import type { Locale } from "@/app/[lang]/dictionaries";

type FooterDict = {
  tagline: string;
  rights: string;
  follow: string;
  support: string;
  shipping: string;
  returns: string;
  faq: string;
};

type FooterNav = {
  home: string;
  products: string;
  about: string;
  story: string;
  contact: string;
  shopAll?: string;
  bestSellers?: string;
  refundPolicy?: string;
};

export function Footer({
  dict,
  lang,
  nav,
}: {
  dict: FooterDict;
  lang: Locale;
  nav?: FooterNav;
}) {
  const now = new Date().getFullYear();
  const isAr = lang === "ar";

  const columns = [
    {
      title: "MAIN MENU",
      links: [
        { href: `/${lang}/products`, label: nav?.shopAll ?? nav?.products ?? "Shop All" },
        { href: `/${lang}/products`, label: nav?.bestSellers ?? nav?.products ?? "Best Sellers" },
        { href: `/${lang}/products?cat=HIM`, label: isAr ? "للرجال" : "For Him" },
        { href: `/${lang}/products?cat=HER`, label: isAr ? "للنساء" : "For Her" },
        { href: `/${lang}/products?cat=UNISEX`, label: isAr ? "للجنسين" : "Unisex" },
      ],
    },
    {
      title: isAr ? "الشركة" : "COMPANY",
      links: [
        { href: `/${lang}/about`, label: nav?.about ?? "About" },
        { href: `/${lang}/story`, label: nav?.story ?? "Our Story" },
        { href: `/${lang}/contact`, label: nav?.contact ?? "Contact" },
      ],
    },
    {
      title: dict.support,
      links: [
        { href: `/${lang}`, label: nav?.home ?? "Home" },
        { href: `/${lang}/products`, label: dict.shipping },
        { href: `/${lang}/products`, label: dict.returns },
        { href: `/${lang}/products`, label: dict.faq },
      ],
    },
  ];

  return (
    <footer className="bg-black text-white">
      {/* Big centered wordmark */}
      <div className="px-4 pt-14 pb-4 text-center">
        <p className="font-eb text-5xl leading-none font-bold tracking-[0.08em] md:text-7xl">
          CRAVE
        </p>
        <p className="mt-2 text-[11px] font-bold tracking-[0.5em] text-white/60 uppercase">
          Maison de Parfum
        </p>
        <p className="mx-auto mt-4 max-w-md text-sm text-white/60">
          {dict.tagline}
        </p>
        <div
          className="mt-5 flex items-center justify-center gap-4"
          aria-label={dict.follow}
        >
          <a
            href="https://www.instagram.com/crav.eeg?cnvx=eDhocnFyMHV2eGJ0&utm_source=qr"
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40 text-white transition-colors hover:bg-white hover:text-black"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
          </a>
          <a
            href="https://wa.me"
            target="_blank"
            rel="noreferrer"
            aria-label="WhatsApp"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40 text-white transition-colors hover:bg-white hover:text-black"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M22 11.08a8.5 8.5 0 0 1-4.35 8.36 8.36 8.36 0 0 1-5.66.64c-.5-.13-1.02.09-1.25-.38-2.35-4.62-1.84-9.38 1.42-13.38.26-.32.15-.81-.21-1.01C7.7 2.76 4.94 3.44 3.1 5.74 1.1 8.24.87 11.77 2.04 14.35 3.27 17.07 5.79 19.1 8.5 19.73c2.4.56 4.95.1 7.05-1.1a8.36 8.36 0 0 1-1.48-1.05c-.24-.18-.25-.54-.06-.8l.57-.68c.24-.29.66-.36 1-.16l1.36.8c.32.19.46.6.32.94-1.02 2.47-3.03 4.46-5.62 5.3a10.52 10.52 0 0 1-10.63-3.18C-.97 16.9.42 11.3 3.82 7.99 6.64 5.25 10.62 4.24 14.23 5c3.87.81 7.1 3.64 8.34 7.42.5 1.52.54 3.15-.07 4.62-.5 1.2-1.63 1.71-2.43 1.71-.72 0-1.13-.36-1.34-.9l-.92-2.35c-.12-.3-.4-.5-.73-.5H2.8c-.38 0-.71.25-.8.6-.82 3.16.97 6.1 4.14 6.57 2.58.38 5.13-.72 6.48-2.88.22-.36.6-.5 1-.42l2.29.47c.5.1.78.62.66 1.12-.68 2.78-2.64 5.07-5.27 6.24a10.5 10.5 0 0 1-11.1-5.33C-.8 15.58 1.46 9.51 6.2 6.57 10.48 3.91 16.26 4.48 19.94 8.19c2.98 3 3.84 7.56 2.21 11.53-.63 1.53-1.83 2.53-3.42 2.53-.98 0-1.78-.41-2.36-1.11l-1.83-2.2c-.18-.22-.47-.31-.74-.24-.55.14-.98.54-1.19 1.07-.21.53-.16 1.12.14 1.6 1.62 2.62 4.92 3.56 7.73 2.18 2.7-1.32 4.2-4.23 3.85-7.2-.32-2.72-2.09-5.05-4.62-6.16-2.7-1.2-5.91-.89-8.37 1C8.43 6.5 7.18 9.35 7.6 12.23c.32 2.2 1.9 4.05 4.05 4.75 2.35.76 4.93.1 6.6-1.72.33-.36.32-.92-.03-1.26l-1.1-1.1c-.3-.3-.77-.34-1.12-.1-1.1.75-2.6.65-3.57-.27-.97-.92-1.13-2.35-.38-3.44C13.57 6.9 16.4 6.48 18.8 8c1.96 1.25 3.06 3.6 2.8 6-.25 2.3-1.8 4.28-4 4.97-2.05.64-4.3-.02-5.8-1.55a10.7 10.7 0 0 1-1.63-2.14c-.13-.2-.24-.4-.34-.61-.18-.39-.35-.78-.51-1.18" />
            </svg>
          </a>
        </div>
      </div>

      {/* Link columns */}
      <div className="border-t border-white/15">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-3 md:px-6">
          {columns.map((col) => (
            <div key={col.title} className="text-center sm:text-start">
              <h4 className="mb-4 text-sm font-bold tracking-[0.2em] text-white uppercase">
                {col.title}
              </h4>
              <ul className="space-y-2.5 text-sm text-white/70">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="transition-colors hover:text-white"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/15">
        <div className="mx-auto max-w-6xl px-4 py-6 text-center text-xs text-white/50 md:px-6">
          © {now} {dict.rights}
        </div>
      </div>
    </footer>
  );
}
