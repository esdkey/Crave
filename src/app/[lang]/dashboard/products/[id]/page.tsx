import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/dashboard/ProductForm";
import { ConfirmDelete } from "@/components/dashboard/ConfirmDelete";
import { updateProduct } from "@/lib/actions/dashboard";
import { prisma } from "@/lib/prisma";
import { deleteReview } from "@/lib/actions/dashboard";
import { getDictionary, hasLocale } from "../../../dictionaries";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: PageProps<"/[lang]/dashboard/products/[id]">) {
  const { lang, id } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary();
  const d = dict.dashboard;

  const product = await prisma.product.findUnique({
    where: { id },
    include: { images: { orderBy: { position: "asc" } } },
  });
  if (!product) notFound();

  const reviews = await prisma.review.findMany({
    where: { productId: product.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl text-ink">{d.formTitleEdit}</h1>
        <div className="flex items-center gap-2">
          <ConfirmDelete
            productId={product.id}
            lang={lang}
            label={dict.common.delete}
            confirmLabel={d.deleteConfirm}
            cancelLabel={dict.common.cancel}
            deleteLabel={dict.common.delete}
          />
          <Link
            href={`/${lang}/dashboard/products`}
            className="text-sm text-burgundy hover:underline"
          >
            {dict.common.back}
          </Link>
        </div>
      </div>
      <ProductForm
        action={updateProduct}
        lang={lang}
        dict={d}
        submitLabel={d.updateProduct}
        product={{
          id: product.id,
          nameAr: product.nameAr,
          nameEn: product.nameEn,
          slug: product.slug,
          price: product.price,
          salePrice: product.salePrice,
          stock: product.stock,
          isAvailable: product.isAvailable,
          featured: product.featured,
          bestSeller: product.bestSeller,
          category: product.category,
          descriptionAr: product.descriptionAr,
          descriptionEn: product.descriptionEn,
          introAr: product.introAr,
          introEn: product.introEn,
          storyAr: product.storyAr,
          storyEn: product.storyEn,
          topNotesAr: product.topNotesAr,
          topNotesEn: product.topNotesEn,
          heartNotesAr: product.heartNotesAr,
          heartNotesEn: product.heartNotesEn,
          baseNotesAr: product.baseNotesAr,
          baseNotesEn: product.baseNotesEn,
          season: product.season,
          usageAr: product.usageAr,
          usageEn: product.usageEn,
          images: product.images.map((i) => ({ id: i.id, url: i.url })),
        }}
      />

      {/* Customer reviews (moderation) */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <h2 className="text-lg font-bold text-slate-800">
          {dict.product.reviewsTitle} ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            {dict.product.noReviews}
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {reviews.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {r.author} · {"★".repeat(r.rating)}
                    {"☆".repeat(5 - r.rating)}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-600">{r.comment}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {new Date(r.createdAt).toLocaleDateString(
                      lang === "ar" ? "ar-EG" : "en-US",
                    )}
                    {r.imageUrl ? " · 📷" : ""}
                  </p>
                </div>
                <form action={deleteReview} className="shrink-0">
                  <input type="hidden" name="id" value={r.id} />
                  <button
                    type="submit"
                    className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
                  >
                    {dict.common.delete}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
