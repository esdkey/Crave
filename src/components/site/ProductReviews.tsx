"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import { submitReview, type ReviewFormState } from "@/lib/actions/review";

export type ReviewItem = {
  id: string;
  author: string;
  rating: number;
  comment: string;
  imageUrl: string | null;
  createdAt: Date;
};

export type ReviewDict = {
  reviewsTitle: string;
  reviewsCount: string;
  writeReview: string;
  reviewName: string;
  reviewRating: string;
  reviewComment: string;
  reviewPhoto: string;
  reviewPhotoHint: string;
  reviewSubmit: string;
  reviewThanks: string;
  reviewError: string;
  noReviews: string;
};

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value}/5`}>
      {[1, 2, 3, 4, 5].map((s) => (
        <svg
          key={s}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          aria-hidden
          className={s <= value ? "fill-[#f7c948]" : "fill-neutral-300"}
        >
          <path d="M12 2l2.9 6.26 6.6.57-5 4.36 1.5 6.45L12 16.9l-6 2.74 1.5-6.45-5-4.36 6.6-.57L12 2z" />
        </svg>
      ))}
    </span>
  );
}

export function averageRating(reviews: ReviewItem[]): number {
  if (!reviews.length) return 0;
  return reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
}

/** Compact star row + count shown under the title (like the reference site). */
export function RatingSummary({
  reviews,
  dict,
  lang,
}: {
  reviews: ReviewItem[];
  dict: Pick<ReviewDict, "reviewsCount">;
  lang: string;
}) {
  if (!reviews.length) return null;
  void lang;
  return (
    <a
      href="#reviews"
      className="inline-flex items-center gap-2 font-eb text-base text-black"
    >
      <Stars value={Math.round(averageRating(reviews))} />
      <span>
        {reviews.length} {dict.reviewsCount}
      </span>
    </a>
  );
}

export function ProductReviews({
  productId,
  reviews,
  dict,
  lang,
}: {
  productId: string;
  reviews: ReviewItem[];
  dict: ReviewDict;
  lang: string;
}) {
  const [state, formAction, pending] = useActionState(
    submitReview,
    undefined as ReviewFormState,
  );
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [photoName, setPhotoName] = useState("");

  const avg = averageRating(reviews);

  return (
    <section id="reviews" className="mx-auto max-w-3xl py-14">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-eb text-3xl font-bold text-black">
            {dict.reviewsTitle}
          </h2>
          {reviews.length > 0 && (
            <p className="mt-2 flex items-center gap-2 font-eb text-base text-black">
              <span className="font-bold">{avg.toFixed(1)}</span>
              <Stars value={Math.round(avg)} />
              <span className="text-black/60">
                {reviews.length} {dict.reviewsCount}
              </span>
            </p>
          )}
        </div>
        <a
          href="#write-review"
          className="rounded-none bg-black px-6 py-2.5 font-eb text-sm font-bold tracking-wider text-white uppercase transition-colors hover:bg-neutral-800"
        >
          {dict.writeReview}
        </a>
      </div>

      <div className="mt-8 divide-y divide-neutral-200 border-t border-neutral-200">
        {reviews.length === 0 ? (
          <p className="py-8 text-center font-eb text-base text-black/60">
            {dict.noReviews}
          </p>
        ) : (
          reviews.map((r) => (
            <article key={r.id} className="py-6">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fdf3d7] font-eb text-base font-bold text-black">
                  {(r.author.trim().charAt(0) || "؟").toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-eb text-base font-bold text-black">
                    {r.author}
                  </p>
                  <p className="text-xs text-black/50">
                    {new Date(r.createdAt).toLocaleDateString(
                      lang === "ar" ? "ar-EG" : "en-US",
                    )}
                  </p>
                  <div className="mt-1">
                    <Stars value={r.rating} size={18} />
                  </div>
                  <p className="mt-2 font-eb text-base leading-relaxed text-black/80">
                    {r.comment}
                  </p>
                  {r.imageUrl && (
                    <div className="mt-3">
                      <Image
                        src={r.imageUrl}
                        alt={r.author}
                        width={220}
                        height={220}
                        className="h-44 w-44 rounded-lg object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))
        )}
      </div>

      {/* Write-review form */}
      <form
        id="write-review"
        action={formAction}
        className="mt-10 border border-neutral-200 bg-white p-6"
      >
        <h3 className="font-eb text-2xl font-bold text-black">
          {dict.writeReview}
        </h3>
        <input type="hidden" name="productId" value={productId} />

        {state?.success ? (
          <p className="mt-4 rounded-md bg-[#159e21]/10 px-4 py-3 font-eb text-base text-[#12871c]">
            ✓ {dict.reviewThanks}
          </p>
        ) : (
          <>
            {state?.message && (
              <p className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
                {dict.reviewError}
              </p>
            )}

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="review-author"
                  className="mb-1 block text-sm font-bold text-black"
                >
                  {dict.reviewName}
                </label>
                <input
                  id="review-author"
                  name="author"
                  required
                  minLength={2}
                  className="w-full border border-neutral-300 px-3 py-2 font-eb text-base text-black focus:border-black focus:outline-none"
                />
                {state?.errors?.author && (
                  <p className="mt-1 text-sm text-red-600">
                    {state.errors.author[0]}
                  </p>
                )}
              </div>

              <div>
                <span className="mb-1 block text-sm font-bold text-black">
                  {dict.reviewRating}
                </span>
                <div className="flex items-center gap-1" role="radiogroup" aria-label={dict.reviewRating}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={rating === s}
                      aria-label={`${s}`}
                      onClick={() => setRating(s)}
                      onMouseEnter={() => setHover(s)}
                      onMouseLeave={() => setHover(0)}
                      className="p-0.5"
                    >
                      <svg
                        width="26"
                        height="26"
                        viewBox="0 0 24 24"
                        aria-hidden
                        className={
                          s <= (hover || rating)
                            ? "fill-[#f7c948]"
                            : "fill-neutral-300"
                        }
                      >
                        <path d="M12 2l2.9 6.26 6.6.57-5 4.36 1.5 6.45L12 16.9l-6 2.74 1.5-6.45-5-4.36 6.6-.57L12 2z" />
                      </svg>
                    </button>
                  ))}
                  <input type="hidden" name="rating" value={rating || ""} required />
                  {rating === 0 && state?.errors?.rating && (
                    <span className="ml-2 text-sm text-red-600">
                      {state.errors.rating[0]}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="review-comment"
                  className="mb-1 block text-sm font-bold text-black"
                >
                  {dict.reviewComment}
                </label>
                <textarea
                  id="review-comment"
                  name="comment"
                  required
                  minLength={3}
                  rows={4}
                  className="w-full border border-neutral-300 px-3 py-2 font-eb text-base text-black focus:border-black focus:outline-none"
                />
                {state?.errors?.comment && (
                  <p className="mt-1 text-sm text-red-600">
                    {state.errors.comment[0]}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="review-photo"
                  className="mb-1 block text-sm font-bold text-black"
                >
                  {dict.reviewPhoto}
                </label>
                <input
                  id="review-photo"
                  name="photo"
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setPhotoName(e.target.files?.[0]?.name ?? "")
                  }
                  className="w-full font-eb text-sm text-black/80 file:mr-3 file:border-0 file:bg-black file:px-4 file:py-2 file:font-bold file:text-white"
                />
                <p className="mt-1 text-xs text-black/50">
                  {dict.reviewPhotoHint}
                  {photoName ? ` — ${photoName}` : ""}
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={pending || rating === 0}
              className="mt-6 flex h-[52px] w-full items-center justify-center rounded-full bg-black px-6 font-eb text-sm font-bold tracking-wider text-white uppercase transition-colors hover:bg-neutral-800 disabled:opacity-50"
            >
              {pending ? "..." : dict.reviewSubmit}
            </button>
          </>
        )}
      </form>
    </section>
  );
}
