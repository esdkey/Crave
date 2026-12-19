import { notFound } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { ProductCard } from "@/components/site/ProductCard";
import { ProductGallery } from "@/components/site/ProductGallery";
import {
  Accordions,
  StockBadge,
} from "@/components/site/ProductHero";
import { ProductPurchasePanel } from "@/components/site/ProductPurchasePanel";
import {
  ProductReviews,
  RatingSummary,
} from "@/components/site/ProductReviews";
import { prisma } from "@/lib/prisma";
import { getPaymentConfig } from "@/lib/payment";
import { getDictionary, hasLocale, type Locale } from "../../dictionaries";
import {
  getProductBySlug,
  getOtherProducts,
  localizedProduct,
} from "@/lib/products";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: PageProps<"/[lang]/products/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary();
  const payment = await getPaymentConfig();

  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const productLocalized = localizedProduct(product, lang as Locale);
  const gallery = productLocalized.images
    .map((i) => i.url)
    .filter((u): u is string => !!u);
  const reviews = await prisma.review.findMany({
    where: { productId: product.id },
    orderBy: { createdAt: "desc" },
  });
  const others = (await getOtherProducts(product.id)).map((p) =>
    localizedProduct(p, lang as Locale),
  );

  const onSale =
    product.salePrice != null && product.salePrice < product.price;
  const displayPrice = onSale ? (product.salePrice as number) : product.price;
  const canBuy = product.isAvailable && product.stock > 0;

  const categoryLabel =
    product.category === "HIM"
      ? dict.categories.him
      : product.category === "HER"
        ? dict.categories.her
        : dict.categories.unisex;

  return (
    <div className="bg-white">
      <Container>
        {/* Classic two-column hero: gallery left, info right (mirrored in RTL) */}
        <div className="grid items-start gap-10 py-10 md:py-16 lg:grid-cols-2 lg:gap-16">
          <ProductGallery images={gallery} name={productLocalized.name} />

          <div>
            <h1 className="font-eb text-4xl font-bold leading-[1.1] text-black md:text-[46px]">
              {productLocalized.name}
            </h1>

            <div className="mt-3 flex items-baseline gap-3 font-eb text-black">
              {onSale && (
                <span className="text-lg text-black/50 line-through">
                  {product.price} {dict.common.currency}
                </span>
              )}
              <p className="text-xl font-bold">
                {displayPrice} {dict.common.currency}
              </p>
            </div>

            <p className="mt-4 font-eb text-base font-medium text-black">
              {categoryLabel}
            </p>

            <div className="mt-3">
              <StockBadge
                product={product}
                lang={lang as Locale}
                dict={{
                  inStockBadge: dict.product.inStockBadge,
                  outOfStockBadge: dict.product.outOfStockBadge,
                  lowStock: dict.common.lowStock,
                  leftSuffix: dict.product.leftSuffix,
                  quantityLabel: dict.product.quantityLabel,
                }}
              />
            </div>

            <div className="mt-2">
              <RatingSummary
                reviews={reviews}
                lang={lang as Locale}
                dict={{ reviewsCount: dict.product.reviewsCount }}
              />
            </div>

            {(lang === "ar" ? product.introAr : product.introEn) && (
              <p className="mt-6 max-w-md font-eb text-base leading-relaxed text-black/80">
                {lang === "ar" ? product.introAr : product.introEn}
              </p>
            )}

            {canBuy && (
              <div className="mt-8">
                <ProductPurchasePanel
                  product={{
                    id: product.id,
                    slug: product.slug,
                    name: productLocalized.name,
                    price: product.price,
                    salePrice: product.salePrice,
                    image: productLocalized.primaryImage,
                    stock: product.stock,
                    isAvailable: product.isAvailable,
                    category: product.category,
                  }}
                  addLabel={dict.product.addToCart}
                  buyNowLabel={dict.product.buyNow}
                  quantityLabel={dict.product.quantityLabel}
                  orderDict={dict.orderForm}
                  orderTitle={dict.product.orderTitle}
                  lang={lang as Locale}
                  payment={{
                    vodafone: payment.vodafoneNumber || null,
                    instapay: payment.instapayNumber || null,
                  }}
                  unitPrice={displayPrice}
                  currency={dict.common.currency}
                />
              </div>
            )}
          </div>
        </div>

        {/* Details accordions */}
        <div className="mx-auto max-w-3xl py-6">
          <Accordions
            items={[
              ...((() => {
                const top = lang === "ar" ? product.topNotesAr : product.topNotesEn;
                const heart = lang === "ar" ? product.heartNotesAr : product.heartNotesEn;
                const base = lang === "ar" ? product.baseNotesAr : product.baseNotesEn;
                const rows = [
                  { label: dict.product.topNotes, value: top },
                  { label: dict.product.heartNotes, value: heart },
                  { label: dict.product.baseNotes, value: base },
                ].filter((r) => r.value && r.value.trim());
                if (rows.length > 0) {
                  return [
                    {
                      title: dict.product.productNotes,
                      body: (
                        <dl className="space-y-2">
                          {rows.map((r) => (
                            <div key={r.label} className="flex gap-2">
                              <dt className="font-bold text-black">
                                {r.label}:
                              </dt>
                              <dd>{r.value}</dd>
                            </div>
                          ))}
                        </dl>
                      ),
                    },
                  ];
                }
                if (productLocalized.story) {
                  return [
                    {
                      title: dict.product.storyTitle,
                      body: productLocalized.story,
                    },
                  ];
                }
                return [];
              })()),
              {
                title: dict.product.description,
                body: productLocalized.description,
              },
              ...(product.season || product.usageAr || product.usageEn
                ? [
                    {
                      title: dict.product.whenToUse,
                      body: (
                        <dl className="space-y-2">
                          {product.season && (
                            <div className="flex gap-2">
                              <dt className="font-bold text-black">
                                {dict.product.season}:
                              </dt>
                              <dd>{product.season}</dd>
                            </div>
                          )}
                          <div className="flex gap-2">
                            <dt className="font-bold text-black">
                              {dict.product.gender}:
                            </dt>
                            <dd>{categoryLabel}</dd>
                          </div>
                          {(lang === "ar" ? product.usageAr : product.usageEn) && (
                            <p>
                              {lang === "ar" ? product.usageAr : product.usageEn}
                            </p>
                          )}
                        </dl>
                      ),
                    },
                  ]
                : []),
            ]}
          />
        </div>

        <ProductReviews
          productId={product.id}
          reviews={reviews}
          lang={lang as Locale}
          dict={dict.product}
        />

        {/* Other products */}
        {others.length > 0 && (
          <div className="py-16">
            <h2 className="mb-8 text-center font-eb text-3xl font-bold text-black">
              {dict.product.otherProducts}
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  lang={lang as Locale}
                  dict={{
                    inStock: dict.common.inStock,
                    lowStock: dict.common.lowStock,
                    outOfStock: dict.common.outOfStock,
                    currency: dict.common.currency,
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </Container>
    </div>
  );
}
