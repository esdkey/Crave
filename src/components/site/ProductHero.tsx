"use client";

import { useState } from "react";
import { useCart } from "./cart-context";
import type { Locale } from "@/app/[lang]/dictionaries";

export type HeroProduct = {
  id: string;
  slug: string;
  name: string;
  price: number;
  salePrice: number | null;
  image: string | null;
  stock: number;
  isAvailable: boolean;
  category: "HIM" | "HER" | "UNISEX";
};

export type StockBadgeDict = {
  inStockBadge: string;
  outOfStockBadge: string;
  lowStock: string;
  leftSuffix: string;
  quantityLabel: string;
};

function effectivePrice(p: Pick<HeroProduct, "price" | "salePrice">) {
  return p.salePrice != null && p.salePrice < p.price ? p.salePrice : p.price;
}

/** Stock status line: orange dot + "N left" (low) / in-stock / out-of-stock. */
export function StockBadge({
  product,
  dict,
  lang,
}: {
  product: Pick<HeroProduct, "stock" | "isAvailable">;
  dict: StockBadgeDict;
  lang: Locale;
}) {
  const out = !product.isAvailable || product.stock === 0;
  const low = !out && product.stock < 5;

  return (
    <div className="flex items-center gap-2 font-eb text-base font-medium text-black">
      <span
        className={`relative flex h-4 w-4 items-center justify-center rounded-full ${
          out ? "bg-neutral-300" : "bg-[#f28c28]"
        }`}
        aria-hidden
      >
        <span className="absolute inset-[3px] rounded-full bg-white/80" />
      </span>
      <span>
        {out
          ? dict.outOfStockBadge
          : low
            ? `${product.stock} ${dict.leftSuffix}`
            : dict.inStockBadge}
      </span>
      {lang === "ar" && low && (
        <span className="sr-only">({dict.lowStock})</span>
      )}
    </div>
  );
}

/** Quantity stepper (− 1 +) like the reference product page. */
export function QuantityStepper({
  quantity,
  onChange,
  label,
  max,
}: {
  quantity: number;
  onChange: (q: number) => void;
  label: string;
  max?: number;
}) {
  const inc = () => onChange(max != null ? Math.min(max, quantity + 1) : quantity + 1);
  const dec = () => onChange(Math.max(1, quantity - 1));

  return (
    <div className="flex items-center gap-2" aria-label={label}>
      <button
        type="button"
        onClick={dec}
        disabled={quantity <= 1}
        aria-label="-"
        className="flex h-10 w-10 items-center justify-center text-xl text-black transition-opacity hover:opacity-60 disabled:opacity-30"
      >
        −
      </button>
      <span className="min-w-6 text-center font-eb text-lg font-semibold text-black tabular-nums">
        {quantity}
      </span>
      <button
        type="button"
        onClick={inc}
        disabled={max != null && quantity >= max}
        aria-label="+"
        className="flex h-10 w-10 items-center justify-center text-xl text-black transition-opacity hover:opacity-60 disabled:opacity-30"
      >
        +
      </button>
    </div>
  );
}

/** Black "Add to cart" pill button carrying the chosen quantity. */
export function HeroAddToCart({
  product,
  label,
  quantity,
}: {
  product: HeroProduct;
  label: string;
  quantity: number;
}) {
  const { add } = useCart();
  const qty = Math.max(1, quantity);

  return (
    <button
      type="button"
      onClick={() =>
        add(
          {
            id: product.id,
            slug: product.slug,
            name: product.name,
            price: product.price,
            salePrice: product.salePrice,
            image: product.image,
            stock: product.stock,
          },
          qty,
        )
      }
      className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-black px-6 font-eb text-sm font-semibold tracking-wider text-white uppercase transition-colors hover:bg-neutral-800"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
        <path d="M3 6h18" />
        <path d="M16 10a4 4 0 0 1-8 0" />
      </svg>
      {label}
    </button>
  );
}

type AccordionItem = { title: string; body: React.ReactNode };

/** Classic bordered accordion sections (Notes / Description / ...). */
export function Accordions({ items }: { items: AccordionItem[] }) {
  const [open, setOpen] = useState<number | null>(0);
  if (items.length === 0) return null;
  return (
    <div className="border-t border-black">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.title} className="border-b border-black">
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : i)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between py-4 text-left font-eb text-sm font-bold tracking-[0.15em] text-black uppercase"
            >
              <span>{item.title}</span>
              <span aria-hidden className="text-base leading-none">
                {isOpen ? "−" : "+"}
              </span>
            </button>
            {isOpen && (
              <div className="pb-5 font-eb text-base leading-relaxed text-black/80">
                {item.body}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export { effectivePrice };
