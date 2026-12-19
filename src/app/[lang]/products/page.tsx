import { Container } from "@/components/ui/Container";
import { ProductCard } from "@/components/site/ProductCard";
import { getDictionary, hasLocale, type Locale } from "../dictionaries";
import { notFound } from "next/navigation";
import { getProducts, localizedProduct } from "@/lib/products";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

const CATEGORIES = ["HIM", "HER", "UNISEX"] as const;
type CategoryKey = (typeof CATEGORIES)[number];

export default async function ProductsPage({
  params,
  searchParams,
}: PageProps<"/[lang]/products"> & { searchParams: Promise<{ cat?: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary();
  const isAr = lang === "ar";

  const sp = await searchParams;
  const activeCat = CATEGORIES.includes(sp.cat as CategoryKey)
    ? (sp.cat as CategoryKey)
    : null;

  const all = (await getProducts()).map((p) =>
    localizedProduct(p, lang as Locale),
  );
  // Unisex products show under both Him and Her; the Unisex tab itself
  // lists only unisex products.
  const products = activeCat
    ? all.filter(
        (p) =>
          p.category === activeCat ||
          (activeCat !== "UNISEX" && p.category === "UNISEX"),
      )
    : all;

  const tabs = [
    { key: null, label: dict.products.all },
    { key: "HIM", label: dict.categories.him },
    { key: "HER", label: dict.categories.her },
    { key: "UNISEX", label: dict.categories.unisex },
  ] as const;

  const categoryLabel = (cat: CategoryKey) =>
    cat === "HIM"
      ? dict.categories.him
      : cat === "HER"
        ? dict.categories.her
        : dict.categories.unisex;
  const withExtras = (p: (typeof all)[number]) => ({
    ...p,
    categoryLabel: categoryLabel(p.category),
    intro: isAr ? (p.introAr ?? null) : (p.introEn ?? null),
  });

  const shownRatings = await prisma.review.groupBy({
    by: ["productId"],
    where: { productId: { in: products.map((p) => p.id) } },
    _avg: { rating: true },
    _count: { _all: true },
  });
  const ratingByProduct = new Map(
    shownRatings.map((r) => [
      r.productId,
      { avg: r._avg.rating ?? 0, count: r._count._all },
    ]),
  );

  return (
    <div className="bg-white text-black">
      <Container className="pt-12 pb-4 md:pt-16">
        <h1 className="font-eb text-5xl font-bold text-black md:text-6xl">
          {activeCat
            ? categoryLabel(activeCat)
            : dict.products.title}
        </h1>
        <p className="mt-3 max-w-xl font-eb text-lg text-black/60">
          {dict.products.subtitle}
        </p>

        {/* Category filter tabs — circular pills like the reference */}
        <div className="mt-8 flex flex-wrap gap-3">
          {tabs.map((tab) => {
            const href =
              tab.key === null
                ? `/${lang}/products`
                : `/${lang}/products?cat=${tab.key}`;
            const isActive = activeCat === tab.key;
            return (
              <Link
                key={tab.key ?? "all"}
                href={href}
                aria-pressed={isActive}
                className={
                  isActive
                    ? "rounded-full border border-black bg-black px-6 py-2.5 font-eb text-base font-bold text-white"
                    : "rounded-full border border-black/25 bg-white px-6 py-2.5 font-eb text-base font-bold text-black transition-colors hover:border-black"
                }
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </Container>

      <section className="pb-20">
        <Container>
          {products.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
              {products.map((p) => {
                const rating = ratingByProduct.get(p.id);
                return (
                  <ProductCard
                    key={p.id}
                    product={{
                      ...withExtras(p),
                      ratingAvg: rating?.avg,
                      ratingCount: rating?.count,
                    }}
                    lang={lang as Locale}
                    dict={{
                      inStock: dict.common.inStock,
                      lowStock: dict.common.lowStock,
                      outOfStock: dict.common.outOfStock,
                      currency: dict.common.currency,
                    }}
                  />
                );
              })}
            </div>
          ) : (
            <p className="py-20 text-center font-eb text-lg text-black/60">
              {dict.products.empty}
            </p>
          )}
        </Container>
      </section>
    </div>
  );
}
