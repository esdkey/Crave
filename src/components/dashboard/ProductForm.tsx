"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { ProductFormState } from "@/lib/actions/dashboard";

type ProductFormDict = {
  formNameAr: string;
  formNameEn: string;
  formSlug: string;
  formPrice: string;
  formSalePrice: string;
  formDiscountPercent: string;
  formStock: string;
  lowStock: string;
  noStock: string;
  formAvailable: string;
  formFeatured: string;
  formBestSeller: string;
  formCategory: string;
  categoryHim: string;
  categoryHer: string;
  categoryUnisex: string;
  formImages: string;
  formStay: string;
  formCover: string;
  formHover: string;
  formMoveUp: string;
  formMoveDown: string;
  formImagesOrderHint: string;
  formIntroAr: string;
  formIntroEn: string;
  formDescAr: string;
  formDescEn: string;
  formStoryAr: string;
  formStoryEn: string;
  formTopNotesAr: string;
  formTopNotesEn: string;
  formHeartNotesAr: string;
  formHeartNotesEn: string;
  formBaseNotesAr: string;
  formBaseNotesEn: string;
  formSeason: string;
  formUsageAr: string;
  formUsageEn: string;
  removeImage: string;
  imagesNote: string;
  formErrorImageTooLarge: string;
  formErrorUnsupported: string;
  formErrorUpload: string;
  formErrorSave: string;
  formErrorSlugExists: string;
  formInvalidFields: string;
};

type FormAction = (
  state: ProductFormState,
  formData: FormData,
) => Promise<ProductFormState>;

type ExistingImage = { id: string; url: string };

// Unified ordered gallery: existing DB images and newly picked files are
// interleaved in one list — index 0 is the storefront cover, index 1 is
// the hover image. The server reads the submitted `imageOrder` tokens.
type ImageItem =
  | { kind: "existing"; id: string; url: string }
  | { kind: "new"; key: string; file: File; url: string };

export function ProductForm({
  action,
  lang,
  dict,
  submitLabel,
  product,
}: {
  action: FormAction;
  lang: string;
  dict: ProductFormDict;
  submitLabel: string;
  product?: {
    id: string;
    nameAr: string;
    nameEn: string;
    slug: string;
    price: number;
    salePrice: number | null;
    stock: number;
    isAvailable: boolean;
    featured: boolean;
    bestSeller?: boolean;
    category: "HIM" | "HER" | "UNISEX";
    descriptionAr: string;
    descriptionEn: string;
    introAr?: string | null;
    introEn?: string | null;
    storyAr: string | null;
    storyEn: string | null;
    topNotesAr?: string | null;
    topNotesEn?: string | null;
    heartNotesAr?: string | null;
    heartNotesEn?: string | null;
    baseNotesAr?: string | null;
    baseNotesEn?: string | null;
    season?: string | null;
    usageAr?: string | null;
    usageEn?: string | null;
    images: ExistingImage[];
  };
}) {
  const [imageItems, setImageItems] = useState<ImageItem[]>(() =>
    (product?.images ?? []).map((img) => ({
      kind: "existing" as const,
      id: img.id,
      url: img.url,
    })),
  );
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // Live stock value so the "almost out" warning follows what the admin types.
  const [stockValue, setStockValue] = useState(product?.stock ?? 0);

  // Price / discount % / sale price are kept in sync whichever field the
  // admin edits: percent -> sale price, or sale price -> percent.
  const formatNum = (n: number) => String(Math.round(n * 100) / 100);
  const deriveDiscount = (price: number, sale: number) =>
    price > 0 && sale > 0 && sale < price
      ? formatNum((1 - sale / price) * 100)
      : "";
  const [priceValue, setPriceValue] = useState(product?.price?.toString() ?? "");
  const [salePriceValue, setSalePriceValue] = useState(
    product?.salePrice?.toString() ?? "",
  );
  const [discountValue, setDiscountValue] = useState(() =>
    product?.salePrice != null && product.price > 0
      ? deriveDiscount(product.price, product.salePrice)
      : "",
  );

  function handlePriceChange(value: string) {
    setPriceValue(value);
    const p = Number.parseFloat(value);
    if (Number.isNaN(p)) return;
    const d = Number.parseFloat(discountValue);
    const s = Number.parseFloat(salePriceValue);
    if (!Number.isNaN(d) && d > 0) {
      setSalePriceValue(formatNum(p * (1 - d / 100)));
    } else if (!Number.isNaN(s) && s > 0) {
      setDiscountValue(deriveDiscount(p, s) || "0");
    }
  }

  function handleDiscountChange(value: string) {
    setDiscountValue(value);
    const p = Number.parseFloat(priceValue);
    const d = Number.parseFloat(value);
    if (value === "" || Number.isNaN(d) || d <= 0) {
      setSalePriceValue("");
      return;
    }
    if (!Number.isNaN(p) && d <= 100) {
      setSalePriceValue(formatNum(p * (1 - d / 100)));
    }
  }

  function handleSalePriceChange(value: string) {
    setSalePriceValue(value);
    const p = Number.parseFloat(priceValue);
    const s = Number.parseFloat(value);
    if (value === "") {
      setDiscountValue("");
    } else if (!Number.isNaN(p) && !Number.isNaN(s)) {
      setDiscountValue(s < p ? deriveDiscount(p, s) : "0");
    }
  }
  const [state, formAction, pending] = useActionState(action, undefined);
  const router = useRouter();

  const errorKey = state?.error ?? null;
  const errorMap: Record<string, string> = {
    formErrorImageTooLarge: dict.formErrorImageTooLarge,
    formErrorUnsupported: dict.formErrorUnsupported,
    formErrorUpload: dict.formErrorUpload,
    formErrorSave: dict.formErrorSave,
    formErrorSlugExists: dict.formErrorSlugExists,
    formInvalidFields: dict.formInvalidFields,
  };
  const errorMessage = errorKey ? errorMap[errorKey] : null;

  useEffect(() => {
    if (state && !state.error && !pending) {
      router.push(`/${lang}/dashboard/products`);
      router.refresh();
    }
  }, [state, pending, router, lang]);

  // Keep the hidden file input's files in the same order as the new items
  // in the unified list, so a plain form submit uploads them correctly.
  function syncFileInput(items: ImageItem[]) {
    const input = fileInputRef.current;
    if (!input) return;
    const dt = new DataTransfer();
    for (const item of items) {
      if (item.kind === "new") dt.items.add(item.file);
    }
    input.files = dt.files;
  }

  function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    if (!selected.length) return;
    const added: ImageItem[] = selected.map((file) => ({
      kind: "new",
      key: crypto.randomUUID(),
      file,
      url: URL.createObjectURL(file),
    }));
    const next = [...imageItems, ...added];
    setImageItems(next);
    syncFileInput(next);
  }

  function moveImage(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= imageItems.length) return;
    const next = [...imageItems];
    [next[index], next[target]] = [next[target], next[index]];
    setImageItems(next);
    syncFileInput(next);
  }

  function removeImage(index: number) {
    const item = imageItems[index];
    if (item.kind === "existing") {
      setRemovedIds((prev) => [...prev, item.id]);
    } else {
      URL.revokeObjectURL(item.url);
    }
    const next = imageItems.filter((_, i) => i !== index);
    setImageItems(next);
    syncFileInput(next);
  }

  // Order tokens sent with the form: "e:<id>" for existing images and
  // "n:<k>" for the k-th newly picked file (in final list order).
  let newCounter = 0;
  const imageOrderTokens = imageItems.map((item) =>
    item.kind === "existing" ? `e:${item.id}` : `n:${newCounter++}`,
  );

  return (
    <form
      action={formAction}
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"
    >
      <input type="hidden" name="lang" value={lang} />
      {product && <input type="hidden" name="id" value={product.id} />}
      <input type="hidden" name="imageOrder" value={JSON.stringify(imageOrderTokens)} />
      {removedIds.map((id) => (
        <input key={id} type="hidden" name="existingRemove" value={id} />
      ))}

      {errorMessage && (
        <p className="rounded-xl bg-burgundy/10 px-4 py-3 text-sm font-semibold text-burgundy">
          {errorMessage}
        </p>
      )}

      {/* Names */}
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldInput
          label={dict.formNameAr}
          name="nameAr"
          defaultValue={product?.nameAr}
          required
          dir="rtl"
        />
        <FieldInput
          label={dict.formNameEn}
          name="nameEn"
          defaultValue={product?.nameEn}
          required
        />
      </div>

      {/* Slug + price */}
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldInput
          label={dict.formSlug}
          name="slug"
          defaultValue={product?.slug}
          required
          placeholder="my-perfume"
        />
        <FieldInput
          label={dict.formPrice}
          name="price"
          type="number"
          step="0.01"
          value={priceValue}
          onChange={(e) => handlePriceChange(e.target.value)}
          required
        />
        <FieldInput
          label={dict.formDiscountPercent}
          name="discountPercent"
          type="number"
          step="0.1"
          min="0"
          max="100"
          value={discountValue}
          onChange={(e) => handleDiscountChange(e.target.value)}
          placeholder="0"
        />
        <FieldInput
          label={dict.formSalePrice}
          name="salePrice"
          type="number"
          step="0.01"
          value={salePriceValue}
          onChange={(e) => handleSalePriceChange(e.target.value)}
          placeholder=""
        />
      </div>

      {/* Stock + availability/featured */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-4">
          <FieldInput
            label={dict.formStock}
            name="stock"
            type="number"
            defaultValue={product?.stock ?? 0}
            onChange={(e) =>
              setStockValue(Number.parseInt(e.target.value, 10) || 0)
            }
          />
          {product && stockValue < 5 && (
            <p
              className={
                stockValue === 0
                  ? "text-sm font-semibold text-rose-600"
                  : "text-sm font-semibold text-amber-600"
              }
            >
              {stockValue === 0 ? dict.noStock : dict.lowStock}
            </p>
          )}
          <FieldSelect
            label={dict.formCategory}
            name="category"
            defaultValue={product?.category ?? "UNISEX"}
            options={[
              { value: "HIM", label: dict.categoryHim },
              { value: "HER", label: dict.categoryHer },
              { value: "UNISEX", label: dict.categoryUnisex },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-end gap-6">
          <CheckField
            label={dict.formAvailable}
            name="isAvailable"
            defaultChecked={product?.isAvailable ?? true}
          />
          <CheckField
            label={dict.formFeatured}
            name="featured"
            defaultChecked={product?.featured ?? false}
          />
          <CheckField
            label={dict.formBestSeller}
            name="bestSeller"
            defaultChecked={product?.bestSeller ?? false}
          />
        </div>
      </div>

      {/* Images — unified ordered list (existing + newly picked files) */}
      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          {dict.formImages}
        </label>
        <p className="mb-3 text-xs text-slate-500">
          {dict.formImagesOrderHint}
        </p>

        {imageItems.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-3">
            {imageItems.map((item, i) => (
              <div
                key={item.kind === "existing" ? item.id : item.key}
                className="relative h-28 w-24 overflow-hidden rounded-xl border border-slate-200"
              >
                <Image
                  src={item.url}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="96px"
                />
                {i === 0 && (
                  <span className="absolute left-0 top-0 rounded-br-lg bg-burgundy px-1.5 py-0.5 text-[10px] font-bold text-cream">
                    {dict.formCover}
                  </span>
                )}
                {i === 1 && (
                  <span className="absolute left-0 top-0 rounded-br-lg bg-gold px-1.5 py-0.5 text-[10px] font-bold text-cream">
                    {dict.formHover}
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/55 px-1 py-0.5 text-white">
                  <button
                    type="button"
                    onClick={() => moveImage(i, -1)}
                    disabled={i === 0}
                    aria-label={dict.formMoveUp}
                    title={dict.formMoveUp}
                    className="px-1.5 text-sm leading-none disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    aria-label={dict.removeImage}
                    title={dict.removeImage}
                    className="px-1.5 text-sm leading-none"
                  >
                    ✕
                  </button>
                  <button
                    type="button"
                    onClick={() => moveImage(i, 1)}
                    disabled={i === imageItems.length - 1}
                    aria-label={dict.formMoveDown}
                    title={dict.formMoveDown}
                    className="px-1.5 text-sm leading-none disabled:opacity-30"
                  >
                    ↓
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Upload new (appended to the ordered list above) */}
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition-colors hover:border-burgundy hover:bg-burgundy/5">
          <span className="text-2xl">🖼️</span>
          <span className="text-sm font-semibold text-slate-600">
            {dict.formImages}
          </span>
          <span className="text-xs text-slate-400">{dict.imagesNote}</span>
          <input
            ref={fileInputRef}
            type="file"
            name="images"
            accept="image/*"
            multiple
            onChange={handleFiles}
            className="sr-only"
          />
        </label>
      </div>

      {/* Short intro (under stock badge) + full descriptions & stories */}
      <FieldArea
        label={dict.formIntroAr}
        name="introAr"
        defaultValue={product?.introAr ?? ""}
        dir="rtl"
        span
      />
      <FieldArea
        label={dict.formIntroEn}
        name="introEn"
        defaultValue={product?.introEn ?? ""}
        span
      />
      <FieldArea
        label={dict.formDescAr}
        name="descriptionAr"
        defaultValue={product?.descriptionAr}
        required
        dir="rtl"
        span
      />
      <FieldArea
        label={dict.formDescEn}
        name="descriptionEn"
        defaultValue={product?.descriptionEn}
        required
        span
      />
      <FieldArea
        label={dict.formStoryAr}
        name="storyAr"
        defaultValue={product?.storyAr ?? ""}
        dir="rtl"
        span
      />
      <FieldArea
        label={dict.formStoryEn}
        name="storyEn"
        defaultValue={product?.storyEn ?? ""}
        span
      />

      {/* Fragrance notes + usage (shown in product page accordions) */}
      <FieldInput
        label={dict.formTopNotesAr}
        name="topNotesAr"
        defaultValue={product?.topNotesAr ?? ""}
        dir="rtl"
      />
      <FieldInput
        label={dict.formTopNotesEn}
        name="topNotesEn"
        defaultValue={product?.topNotesEn ?? ""}
      />
      <FieldInput
        label={dict.formHeartNotesAr}
        name="heartNotesAr"
        defaultValue={product?.heartNotesAr ?? ""}
        dir="rtl"
      />
      <FieldInput
        label={dict.formHeartNotesEn}
        name="heartNotesEn"
        defaultValue={product?.heartNotesEn ?? ""}
      />
      <FieldInput
        label={dict.formBaseNotesAr}
        name="baseNotesAr"
        defaultValue={product?.baseNotesAr ?? ""}
        dir="rtl"
      />
      <FieldInput
        label={dict.formBaseNotesEn}
        name="baseNotesEn"
        defaultValue={product?.baseNotesEn ?? ""}
      />
      <FieldInput
        label={dict.formSeason}
        name="season"
        defaultValue={product?.season ?? ""}
        placeholder="Autumn / Winter"
      />
      <FieldArea
        label={dict.formUsageAr}
        name="usageAr"
        defaultValue={product?.usageAr ?? ""}
        dir="rtl"
        span
      />
      <FieldArea
        label={dict.formUsageEn}
        name="usageEn"
        defaultValue={product?.usageEn ?? ""}
        span
      />

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-burgundy px-6 py-3.5 text-base font-semibold text-cream shadow-sm transition-colors hover:bg-burgundy-dark disabled:opacity-60"
      >
        {pending ? "..." : submitLabel}
      </button>
    </form>
  );
}

function FieldInput({
  label,
  name,
  defaultValue,
  value,
  required,
  type = "text",
  placeholder,
  step,
  min,
  max,
  dir,
  onChange,
}: {
  label: string;
  name: string;
  defaultValue?: string | number;
  value?: string | number;
  required?: boolean;
  type?: string;
  placeholder?: string;
  step?: string;
  min?: string;
  max?: string;
  dir?: "rtl" | "ltr";
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        step={step}
        min={min}
        max={max}
        required={required}
        defaultValue={defaultValue}
        value={value}
        placeholder={placeholder}
        dir={dir}
        onChange={onChange}
        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-800 placeholder:text-slate-400 focus:border-burgundy focus:outline-none focus:ring-2 focus:ring-burgundy/20"
      />
    </div>
  );
}

function FieldArea({
  label,
  name,
  defaultValue,
  required,
  dir,
  span,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  dir?: "rtl" | "ltr";
  span?: boolean;
}) {
  return (
    <div className={span ? "" : ""}>
      <label htmlFor={name} className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        required={required}
        defaultValue={defaultValue}
        dir={dir}
        rows={3}
        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-800 placeholder:text-slate-400 focus:border-burgundy focus:outline-none focus:ring-2 focus:ring-burgundy/20"
      />
    </div>
  );
}

function FieldSelect({
  label,
  name,
  defaultValue,
  options,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}
      </label>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-800 focus:border-burgundy focus:outline-none focus:ring-2 focus:ring-burgundy/20"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function CheckField({
  label,
  name,
  defaultChecked,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex items-center gap-2.5 text-base text-slate-700">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="h-4 w-4 accent-burgundy"
      />
      {label}
    </label>
  );
}
