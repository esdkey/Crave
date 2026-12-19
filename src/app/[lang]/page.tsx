import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/site/ProductCard";
import { ProductRail } from "@/components/site/ProductRail";
import { getDictionary, hasLocale, type Locale } from "./dictionaries";
import { notFound } from "next/navigation";
import {
  getBestSellerProducts,
  getProducts,
  getProductsByCategory,
  localizedProduct,
} from "@/lib/products";
import { prisma } from "@/lib/prisma";

function StarsRow({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden>
      {[1, 2, 3, 4, 5].map((s) => (
        <svg
          key={s}
          width="18"
          height="18"
          viewBox="0 0 24 24"
          className={s <= Math.round(value) ? "fill-black" : "fill-black/25"}
        >
          <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.8 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8L12 2z" />
        </svg>
      ))}
    </span>
  );
}

export default async function HomePage({
  params,
}: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary();
  const isAr = lang === "ar";

  const featured = (await getBestSellerProducts()).map((p) =>
    localizedProduct(p, lang as Locale),
  );
  const allProducts = (await getProducts()).map((p) =>
    localizedProduct(p, lang as Locale),
  );
  const newest = [...allProducts].reverse().slice(0, 8);

  const categoryCards = [
    {
      key: "HIM",
      title: dict.categories.him,
      subtitle: dict.categories.himSubtitle,
      image: (await getProductsByCategory("HIM"))[0]?.images[0]?.url ?? null,
    },
    {
      key: "HER",
      title: dict.categories.her,
      subtitle: dict.categories.herSubtitle,
      image: (await getProductsByCategory("HER"))[0]?.images[0]?.url ?? null,
    },
    {
      key: "UNISEX",
      title: dict.categories.unisex,
      subtitle: dict.categories.unisexSubtitle,
      image: (await getProductsByCategory("UNISEX"))[0]?.images[0]?.url ?? null,
    },
  ];

  const cardDict = {
    inStock: dict.common.inStock,
    lowStock: dict.common.lowStock,
    outOfStock: dict.common.outOfStock,
    currency: dict.common.currency,
  };

  const categoryLabel = (cat: "HIM" | "HER" | "UNISEX") =>
    cat === "HIM"
      ? dict.categories.him
      : cat === "HER"
        ? dict.categories.her
        : dict.categories.unisex;

  // Per-product rating aggregates for the card star rows.
  const ratingGroups = await prisma.review.groupBy({
    by: ["productId"],
    _avg: { rating: true },
    _count: { _all: true },
  });
  const ratingByProduct = new Map(
    ratingGroups.map((r) => [
      r.productId,
      { avg: r._avg.rating ?? 0, count: r._count._all },
    ]),
  );

  const withCardExtras = <
    T extends {
      id: string;
      category: "HIM" | "HER" | "UNISEX";
      introAr?: string | null;
      introEn?: string | null;
    },
  >(
    p: T,
  ) => {
    const rating = ratingByProduct.get(p.id);
    return {
      ...p,
      categoryLabel: categoryLabel(p.category),
      intro: isAr ? (p.introAr ?? null) : (p.introEn ?? null),
      ratingAvg: rating?.avg,
      ratingCount: rating?.count,
    };
  };

  // Latest customer reviews across products (rating header + cards).
  const latestReviews = await prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    take: 6,
    include: { product: { select: { nameAr: true, nameEn: true } } },
  });
  const avgAll =
    latestReviews.length > 0
      ? latestReviews.reduce((s, r) => s + r.rating, 0) / latestReviews.length
      : 0;

  const faqs = [
    {
      q: isAr ? "ما هي سياسة الاسترجاع والاستبدال؟" : "What is the return & exchange policy?",
      a: isAr
        ? "يمكنك استرجاع أو استبدال العطر خلال 14 يومًا من الاستلام بحالته الأصلية. تواصل معنا عبر صفحة التواصل وسنرتب كل شيء معك."
        : "You can return or exchange your fragrance within 14 days of delivery in its original condition. Contact us and we'll take care of everything.",
    },
    {
      q: isAr ? "متى يصلني الطلب؟" : "When will I get my order?",
      a: isAr
        ? "داخل القاهرة والجيزة خلال 2-4 أيام عمل، وباقي المحافظات من 3 إلى 5 أيام. بنأكد معك مصاريف الشحن قبل الشحن دائماً."
        : "2-4 business days in Cairo & Giza, 3-5 days for other governorates. We always confirm shipping fees with you before dispatch.",
    },
    {
      q: isAr ? "أين تُصنّع عطوركم؟" : "Where are your products manufactured?",
      a: isAr
        ? "عطور Crave تُركّب وتُعبّأ في مصر بمكونات مستوردة عالية الجودة، وكل زجاجة تمر بفحص جودة قبل الشحن."
        : "Crave fragrances are blended and bottled in Egypt with high-quality imported ingredients, and every bottle passes quality checks before shipping.",
    },
    {
      q: isAr ? "هل الشحن مجاني؟" : "Do you offer free shipping?",
      a: isAr
        ? "الشحن مجاني للطلبات فوق 2000 ج.م داخل القاهرة والإسكندرية."
        : "Free shipping on orders above 2,000 EGP in Cairo & Alexandria.",
    },
    {
      q: isAr ? "ما طرق الدفع المتاحة؟" : "What payment methods do you accept?",
      a: isAr
        ? "الدفع عند الاستلام، فودافون كاش، أو إنستاباي. اختر طريقتك المفضلة في فورم الطلب."
        : "Cash on delivery, Vodafone Cash or InstaPay. Choose your preferred method in the order form.",
    },
  ];

  return (
    <div className="bg-white text-black">
      {/* Hero — desktop: plain white for now; mobile: background video */}
      <section className="relative overflow-hidden bg-white">
        <div className="relative hidden h-[62vh] min-h-[420px] w-full bg-white md:block md:h-[78vh]">
          <Link
            href={`/${lang}/products`}
            className="absolute bottom-10 left-1/2 flex h-[52px] -translate-x-1/2 items-center justify-center rounded-full bg-black px-10 font-eb text-sm font-bold tracking-wider text-white uppercase transition-colors hover:bg-neutral-800"
          >
            {dict.home.shopNow}
          </Link>
        </div>
        {/* Mobile hero video (autoplay, muted, loop) — only below md */}
        <div className="relative h-[62vh] min-h-[420px] w-full md:hidden">
          <video
            className="absolute inset-0 h-full w-full object-cover"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            poster="/backgroundMob.jpg"
            aria-hidden="true"
          >
            <source src="/backgroundForMobile.mp4" type="video/mp4" />
          </video>
          <Link
            href={`/${lang}/products`}
            className="absolute bottom-8 left-1/2 z-10 flex h-[52px] -translate-x-1/2 items-center justify-center rounded-full bg-black px-10 font-eb text-sm font-bold tracking-wider text-white uppercase transition-colors hover:bg-neutral-800"
          >
            {dict.home.shopNow}
          </Link>
        </div>
      </section>

      {/* Best Sellers rail */}
      <section className="mx-auto max-w-7xl px-4 pt-14 md:px-6">
        <h2 className="font-eb text-4xl font-bold text-black md:text-[40px]">
          {dict.nav.bestSellers}
        </h2>
        <div className="mt-8">
          <ProductRail>
            {featured.map((p) => (
              <ProductCard
                key={p.id}
                product={withCardExtras(p)}
                lang={lang as Locale}
                dict={cardDict}
                variant="rail"
              />
            ))}
          </ProductRail>
        </div>
      </section>

      {/* New Arrivals rail */}
      <section className="mx-auto max-w-7xl px-4 pt-16 md:px-6">
        <h2 className="font-eb text-4xl font-bold text-black md:text-[40px]">
          {dict.home.newArrivalsTitle}
        </h2>
        <div className="mt-8">
          <ProductRail>
            {newest.map((p) => (
              <ProductCard
                key={p.id}
                product={withCardExtras(p)}
                lang={lang as Locale}
                dict={cardDict}
                variant="rail"
              />
            ))}
          </ProductRail>
        </div>
      </section>

      {/* Shop by collection */}
      <section className="mx-auto max-w-7xl px-4 pt-16 md:px-6">
        <h2 className="font-eb text-4xl font-bold text-black md:text-[40px]">
          {dict.home.shopByTitle}
        </h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-3">
          {categoryCards.map((card) => (
            <Link
              key={card.key}
              href={`/${lang}/products?cat=${card.key}`}
              className="group relative block aspect-[4/5] overflow-hidden bg-neutral-100"
            >
              {card.image ? (
                <Image
                  src={card.image}
                  alt={card.title}
                  fill
                  className="object-contain p-6 transition-transform duration-500 group-hover:scale-105"
                  sizes="(min-width: 1024px) 33vw, 100vw"
                />
              ) : (
                <span className="flex h-full items-center justify-center font-eb text-3xl font-bold tracking-[0.2em] text-black/25">
                  CRAVE
                </span>
              )}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-5 pt-14">
                <span className="block font-eb text-2xl font-bold text-white">
                  {card.title}
                </span>
                <span className="mt-0.5 block text-sm text-white/75">
                  {card.subtitle}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Customers are saying */}
      <section className="mx-auto max-w-7xl px-4 pt-20 md:px-6">
        <div className="text-center">
          <h2 className="font-eb text-4xl font-bold text-black md:text-[40px]">
            {dict.home.testimonialsTitle}
          </h2>
          {latestReviews.length > 0 && (
            <p className="mt-3 flex items-center justify-center gap-2 font-eb text-xl text-black">
              <StarsRow value={avgAll} />
              <span className="font-bold">{avgAll.toFixed(2)}</span>
              <span className="text-black/60">★ ({latestReviews.length})</span>
            </p>
          )}
        </div>

        {latestReviews.length > 0 ? (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {latestReviews.map((r) => (
              <figure
                key={r.id}
                className="border border-neutral-200 bg-white p-6"
              >
                <StarsRow value={r.rating} />
                <blockquote className="mt-3 font-eb text-base leading-relaxed text-black/80">
                  {r.comment}
                </blockquote>
                {r.imageUrl && (
                  <Image
                    src={r.imageUrl}
                    alt={r.author}
                    width={400}
                    height={300}
                    className="mt-4 h-40 w-full rounded object-cover"
                  />
                )}
                <figcaption className="mt-4 flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#fdf3d7] font-eb text-sm font-bold text-black">
                    {(r.author.trim().charAt(0) || "؟").toUpperCase()}
                  </span>
                  <span>
                    <span className="block font-eb text-base font-bold text-black">
                      {r.author}
                    </span>
                    <span className="block text-xs text-black/50">
                      {isAr ? r.product.nameAr : r.product.nameEn}
                    </span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="mt-10 grid gap-5 sm:grid-cols-3">
            {[
              { quote: dict.home.t1Quote, name: dict.home.t1Name },
              { quote: dict.home.t2Quote, name: dict.home.t2Name },
              { quote: dict.home.t3Quote, name: dict.home.t3Name },
            ].map((t) => (
              <figure
                key={t.name}
                className="border border-neutral-200 bg-white p-6 text-center"
              >
                <div className="flex justify-center">
                  <StarsRow value={5} />
                </div>
                <blockquote className="mt-3 font-eb text-base leading-relaxed text-black/80">
                  {t.quote}
                </blockquote>
                <figcaption className="mt-4 font-eb text-base font-bold text-black">
                  {t.name}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 pt-20 pb-20 md:px-6">
        <h2 className="font-eb text-4xl font-bold text-black md:text-[40px]">
          {isAr ? "الأسئلة الشائعة" : "Frequently asked questions"}
        </h2>
        <div className="mt-8 border-t border-black">
          {faqs.map((f) => (
            <details key={f.q} className="group border-b border-black">
              <summary className="flex cursor-pointer list-none items-center justify-between py-4 font-eb text-lg font-bold text-black marker:hidden [&::-webkit-details-marker]:hidden">
                <span>{f.q}</span>
                <span aria-hidden className="text-xl leading-none transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="pb-5 font-eb text-base leading-relaxed text-black/75">
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
