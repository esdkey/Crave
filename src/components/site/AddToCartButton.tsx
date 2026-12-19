"use client";

import { useCart } from "./cart-context";

export function AddToCartButton({
  product,
  label,
  quantity = 1,
  variant = "light",
}: {
  product: {
    id: string;
    slug: string;
    name: string;
    price: number;
    salePrice: number | null;
    image: string | null;
    stock?: number;
  };
  label: string;
  quantity?: number;
  variant?: "light" | "dark";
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
      className={
        variant === "dark"
          ? "flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-black px-6 font-eb text-sm font-semibold tracking-wider text-white uppercase transition-colors hover:bg-neutral-800"
          : "w-full rounded-full border border-burgundy/30 px-6 py-3 text-sm font-medium text-burgundy transition-colors hover:bg-burgundy hover:text-cream"
      }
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
