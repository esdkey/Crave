import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/app/[lang]/dictionaries";

type CardProduct = {
  slug: string;
  name: string;
  isAvailable: boolean;
  stock: number;
  price: number;
  salePrice: number | null;
  primaryImage: string | null;
  // Ordered gallery images (first is the cover); the second one is shown
  // on hover/focus when present.
  images?: Array<{ url: string }>;
  // Optional display extras for the reference-style card.
  categoryLabel?: string;
  intro?: string | null;
  ratingAvg?: number;
  ratingCount?: number;
};

export type CardDict = {
  inStock: string;
  outOfStock: string;
  lowStock: string;
  currency: string;
};

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden>
      {[1, 2, 3, 4, 5].map((s) => (
        <svg
          key={s}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          className={s <= Math.round(value) ? "fill-[#f7c948]" : "fill-black/25"}
        >
          <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.8 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8L12 2z" />
        </svg>
      ))}
    </span>
  );
}

/**
 * Reference-style product card: category badge top-left, image (hover swaps
 * to the second gallery image), name + subtitle line, rating stars + count,
 * and price line. The whole card links to the product page.
 */
export function ProductCard({
  product,
  lang,
  dict,
  variant = "grid",
}: {
  product: CardProduct;
  lang: Locale;
  dict: CardDict;
  variant?: "grid" | "rail";
}) {
  const onSale =
    product.salePrice != null && product.salePrice < product.price;
  const secondImage = product.images?.[1]?.url ?? null;
  const hasSecondImage =
    !!secondImage && secondImage !== product.primaryImage;
  const out = !product.isAvailable || product.stock === 0;
  const displayPrice = onSale ? product.salePrice : product.price;

  return (
    <article
      className={
        variant === "rail"
          ? "group w-[240px] shrink-0 snap-start sm:w-[280px]"
          : "group w-full"
      }
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-neutral-50">
        {product.primaryImage ? (
          <Link
            href={`/${lang}/products/${product.slug}`}
            className="absolute inset-0"
            aria-label={product.name}
          >
            <Image
              src={product.primaryImage}
              alt={product.name}
              fill
              className={
                hasSecondImage
                  ? "object-contain p-2 transition duration-500 group-hover:opacity-0 group-focus-within:opacity-0"
                  : "object-contain p-2 transition duration-500 group-hover:scale-105"
              }
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            />
            {hasSecondImage && (
              <Image
                src={secondImage!}
                alt={product.name}
                fill
                className="object-contain p-2 opacity-0 transition duration-500 group-hover:opacity-100 group-focus-within:opacity-100"
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
              />
            )}
          </Link>
        ) : (
          <Link
            href={`/${lang}/products/${product.slug}`}
            className="absolute inset-0 flex items-center justify-center"
            aria-label={product.name}
          >
            <span className="font-eb text-3xl tracking-[0.3em] text-black/25">
              CRAVE
            </span>
          </Link>
        )}

        {product.categoryLabel && (
          <span className="absolute top-3 left-3 z-10 bg-black px-2.5 py-1 font-eb text-xs font-bold tracking-wide text-white">
            {product.categoryLabel}
          </span>
        )}

        {out ? (
          <span className="absolute right-3 bottom-3 z-10 bg-black/75 px-2.5 py-1 font-eb text-xs font-bold text-white">
            {dict.outOfStock}
          </span>
        ) : product.stock < 5 ? (
          <span className="absolute right-3 bottom-3 z-10 bg-[#f59e0b] px-2.5 py-1 font-eb text-xs font-bold text-black">
            {dict.lowStock}
          </span>
        ) : null}
      </div>

      <div className="pt-4 text-center">
        <Link href={`/${lang}/products/${product.slug}`}>
          <h3 className="font-eb text-xl leading-snug font-bold text-black">
            {product.name}
          </h3>
        </Link>
        {product.intro && (
          <p className="mt-0.5 truncate font-eb text-base text-black/60">
            {product.intro}
          </p>
        )}
        {product.ratingCount != null && product.ratingCount > 0 && (
          <p className="mt-1.5 flex items-center justify-center gap-1.5">
            <Stars value={product.ratingAvg ?? 0} />
            <span className="font-eb text-sm text-black/60">
              {product.ratingCount}
            </span>
          </p>
        )}
        <div className="mt-2 flex items-baseline justify-center gap-2 font-eb">
          {onSale && (
            <span className="text-base text-black/45 line-through">
              {product.price} {dict.currency}
            </span>
          )}
          <p className="text-lg font-bold text-black">
            <span className="font-normal text-black/55">From </span>
            {displayPrice} {dict.currency}
          </p>
        </div>
      </div>
    </article>
  );
}
