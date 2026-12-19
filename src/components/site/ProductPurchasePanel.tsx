"use client";

import { useState } from "react";
import { OrderForm, type OrderDict } from "./OrderForm";
import {
  HeroAddToCart,
  QuantityStepper,
  effectivePrice,
  type HeroProduct,
} from "./ProductHero";
import type { Locale } from "@/app/[lang]/dictionaries";

/**
 * Unified purchase block: quantity stepper + black "Add to cart" pill
 * (adds the chosen quantity) + green "Buy it now" pill that expands the
 * order form inline. Prices are always recomputed on the server from the
 * product row (order snapshots), this panel only carries the quantity.
 */
export function ProductPurchasePanel({
  product,
  addLabel,
  buyNowLabel,
  quantityLabel,
  orderDict,
  orderTitle,
  lang,
  payment,
  unitPrice,
  currency,
}: {
  product: HeroProduct;
  addLabel: string;
  buyNowLabel: string;
  quantityLabel: string;
  orderDict: OrderDict;
  orderTitle: string;
  lang: Locale;
  payment: { vodafone: string | null; instapay: string | null };
  unitPrice: number;
  currency: string;
}) {
  const [quantity, setQuantity] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  void effectivePrice(product);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <QuantityStepper
          quantity={quantity}
          onChange={setQuantity}
          label={quantityLabel}
          max={product.stock}
        />
        <HeroAddToCart product={product} label={addLabel} quantity={quantity} />
      </div>

      <button
        type="button"
        onClick={() => setFormOpen((v) => !v)}
        aria-expanded={formOpen}
        className="flex h-[52px] w-full items-center justify-center rounded-full bg-[#159e21] px-6 font-eb text-sm font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#12871c]"
      >
        {buyNowLabel}
      </button>

      {formOpen && (
        <div className="border border-neutral-200 bg-white p-6">
          <h2 className="mb-4 font-eb text-2xl font-bold text-black">
            {orderTitle}
          </h2>
          <OrderForm
            productId={product.id}
            dict={orderDict}
            lang={lang}
            payment={payment}
            unitPrice={unitPrice}
            currency={currency}
          />
        </div>
      )}
    </div>
  );
}
