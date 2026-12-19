"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "./cart-context";
import type { Locale } from "@/app/[lang]/dictionaries";
import type { OrderDict } from "./OrderForm";
import { submitCartOrder } from "@/lib/actions/order";
import { GOVERNORATES } from "@/lib/governorates";

type CartDict = {
  title: string;
  empty: string;
  emptyMessage: string;
  continueShopping: string;
  total: string;
  items: string;
  item: string;
  remove: string;
  orderNow: string;
  subtotal: string;
  checkout: string;
  backToCart: string;
  lowStock: string;
};

export function CartDrawer({
  lang,
  dict,
  orderDict,
  payment,
}: {
  lang: Locale;
  dict: CartDict;
  orderDict: OrderDict;
  payment: { vodafone: string | null; instapay: string | null };
}) {
  const { items, subtotal, open, setOpen, updateQty, count, clear } = useCart();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [method, setMethod] = useState("COD");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);

  // Closing the drawer always resets the checkout/success views, so a stale
  // success panel never greets the next cart session.
  function closeDrawer() {
    setOpen(false);
    setCheckoutOpen(false);
    setShowSuccess(false);
    setSubmitError(false);
  }

  async function handleCheckout(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(false);
    try {
      const result = await submitCartOrder(
        undefined,
        new FormData(e.currentTarget),
      );
      if (result?.success) {
        setShowSuccess(true);
        clear();
      } else {
        setSubmitError(true);
      }
    } catch {
      setSubmitError(true);
    } finally {
      setIsSubmitting(false);
    }
  }

  const showVodafone = method === "VODAFONE_CASH" && !!payment.vodafone;
  const showInstapay = method === "INSTAPAY" && !!payment.instapay;
  const showTransfer = showVodafone || showInstapay;
  const transferLabel =
    method === "VODAFONE_CASH"
      ? orderDict.paymentVodafone
      : orderDict.paymentInstapay;
  const transferValue =
    method === "VODAFONE_CASH" ? payment.vodafone : payment.instapay;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={closeDrawer}
        className={`fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden="true"
      />

      {/* Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={dict.title}
        className="fixed top-0 z-50 flex h-full w-full max-w-sm flex-col bg-cream shadow-card transition-[transform] duration-300 ease-out"
        style={{
          [lang === "ar" ? "left" : "right"]: 0,
          transform: open
            ? "translateX(0)"
            : lang === "ar"
              ? "translateX(-100%)"
              : "translateX(100%)",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-burgundy/10 px-5 py-4">
          <h2 className="font-serif text-xl text-ink">{dict.title}</h2>
          <button
            onClick={closeDrawer}
            aria-label={dict.title}
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-burgundy/10"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {showSuccess ? (
          /* Success state (cart already cleared) */
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <div className="grid h-16 w-16 place-items-center rounded-full bg-burgundy/10 text-3xl text-burgundy">
              ✓
            </div>
            <p className="text-ink">{orderDict.success}</p>
            <button
              onClick={closeDrawer}
              className="rounded-full bg-burgundy px-6 py-3 text-sm font-medium text-cream transition-colors hover:bg-burgundy-dark"
            >
              {dict.continueShopping}
            </button>
          </div>
        ) : items.length === 0 ? (
          /* Empty state */
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-cream-dark text-burgundy/40">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
            </div>
            <p className="font-serif text-2xl text-ink">{dict.empty}</p>
            <p className="text-sm text-ink/60">{dict.emptyMessage}</p>
            <Link
              href={`/${lang}/products`}
              onClick={closeDrawer}
              className="rounded-full bg-burgundy px-6 py-3 text-sm font-medium text-cream transition-colors hover:bg-burgundy-dark"
            >
              {dict.continueShopping}
            </Link>
          </div>
        ) : checkoutOpen ? (
          /* Checkout form (scrollable middle) */
          <form
            onSubmit={handleCheckout}
            className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
          >
            <input
              type="hidden"
              name="items"
              value={JSON.stringify(
                items.map((i) => ({ productId: i.id, quantity: i.qty })),
              )}
            />

            <button
              type="button"
              onClick={() => setCheckoutOpen(false)}
              className="text-sm font-medium text-burgundy underline-offset-4 hover:underline"
            >
              ← {dict.backToCart}
            </button>
            <h3 className="font-serif text-2xl text-ink">{dict.checkout}</h3>

            {submitError && (
              <p className="rounded-md bg-burgundy/10 px-3 py-2 text-sm text-burgundy">
                {orderDict.error}
              </p>
            )}

            <CartField id="cart-customerName" label={orderDict.name} name="customerName" />
            <CartField
              id="cart-phone"
              label={orderDict.phone}
              name="phone"
              type="tel"
              pattern="01[012][0-9]{8}"
              inputMode="numeric"
              hint={orderDict.phoneHint}
            />
            <CartField
              id="cart-secondPhone"
              label={orderDict.secondPhone}
              name="secondPhone"
              type="tel"
              pattern="01[012][0-9]{8}"
              inputMode="numeric"
              required={false}
            />

            <div>
              <label
                htmlFor="cart-governorate"
                className="mb-1 block text-sm font-medium text-ink"
              >
                {orderDict.governorate}
              </label>
              <select
                id="cart-governorate"
                name="governorate"
                required
                defaultValue=""
                className="w-full rounded-md border border-ink/20 bg-white px-3 py-2 text-ink focus:border-burgundy focus:outline-none"
              >
                <option value="" disabled>
                  {orderDict.governorate}
                </option>
                {GOVERNORATES.map((g) => (
                  <option key={g.en} value={lang === "en" ? g.en : g.ar}>
                    {lang === "en" ? g.en : g.ar}
                  </option>
                ))}
              </select>
            </div>

            <CartField id="cart-city" label={orderDict.city} name="city" />
            <CartField id="cart-address" label={orderDict.address} name="address" />

            <div>
              <label
                htmlFor="cart-paymentMethod"
                className="mb-1 block text-sm font-medium text-ink"
              >
                {orderDict.paymentMethod}
              </label>
              <select
                id="cart-paymentMethod"
                name="paymentMethod"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full rounded-md border border-ink/20 bg-white px-3 py-2 text-ink focus:border-burgundy focus:outline-none"
              >
                <option value="COD">{orderDict.paymentCod}</option>
                {payment.vodafone && (
                  <option value="VODAFONE_CASH">{orderDict.paymentVodafone}</option>
                )}
                {payment.instapay && (
                  <option value="INSTAPAY">{orderDict.paymentInstapay}</option>
                )}
              </select>
            </div>

            {showTransfer && (
              <div className="rounded-lg border border-burgundy/20 bg-white px-4 py-3">
                <p className="text-xs text-ink/70">{orderDict.transferInfo}</p>
                <p className="mt-1 text-sm text-ink">
                  {orderDict.transferMethod}{" "}
                  <span className="font-semibold text-burgundy">{transferLabel}</span>
                </p>
                <p className="mt-0.5 font-mono text-lg font-bold tracking-wide text-ink">
                  {transferValue}
                </p>
                <p className="mt-1 text-xs text-ink/70">{orderDict.transferMethodValue}</p>
              </div>
            )}

            {showTransfer && (
              <div>
                <label
                  htmlFor="cart-screenshot"
                  className="mb-1 block text-sm font-medium text-ink"
                >
                  {orderDict.screenshot}
                </label>
                <input
                  id="cart-screenshot"
                  name="screenshot"
                  type="file"
                  accept="image/*"
                  className="w-full rounded-md border border-ink/20 bg-white px-3 py-2 text-sm text-ink file:mr-3 file:rounded file:border-0 file:bg-burgundy file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-cream"
                />
                <p className="mt-1 text-xs text-ink/60">{orderDict.screenshotOptional}</p>
              </div>
            )}

            <div>
              <label
                htmlFor="cart-notes"
                className="mb-1 block text-sm font-medium text-ink"
              >
                {orderDict.notes}
              </label>
              <textarea
                id="cart-notes"
                name="notes"
                rows={2}
                className="w-full rounded-md border border-ink/20 bg-white px-3 py-2 text-ink focus:border-burgundy focus:outline-none"
              />
            </div>

            <p className="rounded-md bg-cream-dark px-3 py-2 text-xs text-ink/70">
              {orderDict.shippingNotice}
            </p>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-full bg-burgundy px-6 py-3 text-sm font-medium text-cream transition-colors hover:bg-burgundy-dark disabled:opacity-60"
            >
              {isSubmitting ? "..." : orderDict.submit}
            </button>
          </form>
        ) : (
          /* Items list */
          <div className="flex-1 overflow-y-auto px-5 py-4">
            <div className="mb-3 text-xs text-ink/50">
              {count} {count === 1 ? dict.item : dict.items}
            </div>
            <ul className="space-y-4">
              {items.map((item) => {
                const price =
                  item.salePrice != null && item.salePrice < item.price
                    ? item.salePrice
                    : item.price;
                return (
                  <li
                    key={item.id}
                    className="flex gap-3 rounded-2xl border border-burgundy/10 bg-white p-3"
                  >
                    <Link
                      href={`/${lang}/products/${item.slug}`}
                      onClick={closeDrawer}
                      className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-cream-dark"
                    >
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          className="object-cover"
                          sizes="64px"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center font-serif text-xs text-burgundy/40">
                          CRAVE
                        </span>
                      )}
                    </Link>
                    <div className="flex flex-1 flex-col">
                      <Link
                        href={`/${lang}/products/${item.slug}`}
                        onClick={closeDrawer}
                        className="font-serif text-base leading-snug text-ink hover:text-burgundy"
                      >
                        {item.name}
                      </Link>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-sm font-semibold text-burgundy">
                          {price} {lang === "ar" ? "ج.م" : "EGP"}
                        </span>
                        {item.salePrice != null && item.salePrice < item.price && (
                          <span className="text-xs text-ink/40 line-through">
                            {item.price}
                          </span>
                        )}
                      </div>
                      {item.stock != null && item.stock > 0 && item.stock < 5 && (
                        <p className="mt-0.5 text-xs font-semibold text-amber-700">
                          ⚠️ {dict.lowStock}
                        </p>
                      )}
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center border border-burgundy/15 rounded-full px-2 py-0.5">
                          <button
                            onClick={() => updateQty(item.id, item.qty - 1)}
                            className="text-xs text-ink/50 hover:text-burgundy"
                            aria-label={dict.remove}
                          >
                            −
                          </button>
                          <span className="min-w-7 text-center text-sm text-ink">
                            {item.qty}
                          </span>
                          <button
                            onClick={() => updateQty(item.id, item.qty + 1)}
                            className="text-xs text-ink/50 hover:text-burgundy"
                            aria-label="+"
                          >
                            +
                          </button>
                        </div>
                        <Link
                          href={`/${lang}/products/${item.slug}`}
                          onClick={closeDrawer}
                          className="rounded-full bg-burgundy px-3 py-1 text-xs font-medium text-cream transition-colors hover:bg-burgundy-dark"
                        >
                          {dict.orderNow}
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Footer: total + checkout + continue shopping */}
        {items.length > 0 && !checkoutOpen && !showSuccess && (
          <div className="space-y-3 border-t border-burgundy/10 px-5 py-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-ink/60">{dict.total}</span>
              <span className="font-arabic text-2xl font-bold tabular-nums text-burgundy">
                {subtotal} {lang === "ar" ? "ج.م" : "EGP"}
              </span>
            </div>
            <button
              onClick={() => setCheckoutOpen(true)}
              className="block w-full rounded-full bg-burgundy px-6 py-3 text-center text-sm font-medium text-cream transition-colors hover:bg-burgundy-dark"
            >
              {dict.checkout}
            </button>
            <Link
              href={`/${lang}/products`}
              onClick={closeDrawer}
              className="block w-full rounded-full border border-burgundy/30 px-6 py-3 text-center text-sm font-medium text-burgundy transition-colors hover:bg-burgundy hover:text-cream"
            >
              {dict.continueShopping}
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}

function CartField({
  id,
  label,
  name,
  type = "text",
  required = true,
  pattern,
  inputMode,
  hint,
}: {
  id: string;
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  pattern?: string;
  inputMode?: "numeric" | "tel" | "text";
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        pattern={pattern}
        inputMode={inputMode}
        className="w-full rounded-md border border-ink/20 bg-white px-3 py-2 text-ink focus:border-burgundy focus:outline-none"
      />
      {hint && <p className="mt-1 text-xs text-ink/50">{hint}</p>}
    </div>
  );
}
