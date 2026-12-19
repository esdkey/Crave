"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { saveUploadedImage, getFiles, deleteUploadedImage } from "@/lib/upload";
import {
  setPaymentSetting,
  PAYMENT_VODAFONE_KEY,
  PAYMENT_INSTAPAY_KEY,
} from "@/lib/payment";

const orderStatusSchema = z.enum([
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
]);

export async function updateOrderStatus(formData: FormData) {
  await requireRole(["ADMIN", "SHIPPING"]);
  const id = formData.get("id") as string;
  const status = orderStatusSchema.parse(formData.get("status"));
  if (!id) return;
  await prisma.order.update({ where: { id }, data: { status } });
  revalidatePath("/", "layout");
}

const productSchema = z.object({
  nameAr: z.string().min(1),
  nameEn: z.string().min(1),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/),
  descriptionAr: z.string().min(1),
  descriptionEn: z.string().min(1),
  introAr: z.string().optional().default(""),
  introEn: z.string().optional().default(""),
  storyAr: z.string().optional().default(""),
  storyEn: z.string().optional().default(""),
  topNotesAr: z.string().optional().default(""),
  topNotesEn: z.string().optional().default(""),
  heartNotesAr: z.string().optional().default(""),
  heartNotesEn: z.string().optional().default(""),
  baseNotesAr: z.string().optional().default(""),
  baseNotesEn: z.string().optional().default(""),
  season: z.string().optional().default(""),
  usageAr: z.string().optional().default(""),
  usageEn: z.string().optional().default(""),
  price: z.coerce.number().positive(),
  salePrice: z.coerce.number().nonnegative().optional().transform((v) =>
    v != null && v > 0 ? v : undefined,
  ),
  stock: z.coerce.number().int().min(0).default(0),
  category: z.enum(["HIM", "HER", "UNISEX"]).default("UNISEX"),
  isAvailable: z
    .string()
    .optional()
    .transform((v) => v === "on"),
  featured: z
    .string()
    .optional()
    .transform((v) => v === "on"),
  bestSeller: z
    .string()
    .optional()
    .transform((v) => v === "on"),
});

function langOf(formData: FormData) {
  return (formData.get("lang") as string) || "ar";
}

async function productIdOrThrow(formData: FormData) {
  const id = formData.get("id") as string;
  if (!id) throw new Error("missing id");
  return id;
}

/** Save newly uploaded product images under public/uploads/products. */
async function uploadNewImages(formData: FormData): Promise<{
  urls: string[];
  error?: string;
}> {
  const files = getFiles(formData, "images");
  const urls: string[] = [];
  for (const file of files) {
    try {
      const url = await saveUploadedImage(file, "products");
      if (url) urls.push(url);
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      const error =
        code === "IMAGE_TOO_LARGE"
          ? "formErrorImageTooLarge"
          : code === "UNSUPPORTED_IMAGE_TYPE"
            ? "formErrorUnsupported"
            : "formErrorUpload";
      return { urls, error };
    }
  }
  return { urls };
}

/** Delete existing product image rows (and their files) selected for removal. */
async function removeExistingImages(formData: FormData) {
  const removeIds = formData.getAll("existingRemove") as string[];
  if (removeIds.length === 0) return;
  const images = await prisma.productImage.findMany({
    where: { id: { in: removeIds } },
  });
  await prisma.productImage.deleteMany({ where: { id: { in: removeIds } } });
  for (const img of images) {
    await deleteUploadedImage(img.url);
  }
}

export type ProductFormState = { error?: string } | undefined;

/** True when a Prisma/DriverAdapter error is a unique-constraint violation (e.g. duplicate slug). */
function isUniqueViolation(err: unknown): boolean {
  const msg =
    (err instanceof Error ? err.message : String(err)) +
    " " +
    ((err as { driverAdapterError?: Error })?.driverAdapterError?.message ?? "");
  return (
    /unique/i.test(msg) &&
    (/constraint/i.test(msg) || /UniqueConstraint|already exists/i.test(msg))
  );
}

/** Best-effort delete of uploaded files when the product save failed. */
async function cleanupNewImages(urls: string[]) {
  for (const url of urls) {
    await deleteUploadedImage(url);
  }
}

/**
 * Parse the ordered image tokens submitted by ProductForm:
 * "e:<existingImageId>" / "n:<index among newly uploaded files>".
 * Returns null when the field is missing/invalid (caller falls back to
 * the previous append-at-end behavior).
 */
function parseImageOrderTokens(formData: FormData): string[] | null {
  try {
    const raw = formData.get("imageOrder");
    if (typeof raw !== "string" || !raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.some((t) => typeof t !== "string")) {
      return null;
    }
    return parsed as string[];
  } catch {
    return null;
  }
}

/** Resolve tokens to the final URL order for a brand-new product. */
function orderNewUrls(tokens: string[] | null, urls: string[]): string[] {
  if (!tokens) return urls;
  const used = new Set<number>();
  const ordered: string[] = [];
  for (const token of tokens) {
    if (!token.startsWith("n:")) continue;
    const idx = Number(token.slice(2));
    if (Number.isInteger(idx) && urls[idx] && !used.has(idx)) {
      used.add(idx);
      ordered.push(urls[idx]);
    }
  }
  urls.forEach((url, idx) => {
    if (!used.has(idx)) ordered.push(url);
  });
  return ordered;
}

export async function createProduct(
  _state: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  await requireRole(["ADMIN"]);
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    console.error("createProduct validation", parsed.error.flatten());
    return { error: "formInvalidFields" };
  }
  const data = parsed.data;

  const { urls: imageUrls, error: uploadError } = await uploadNewImages(formData);
  if (uploadError) return { error: uploadError };

  try {
    const product = await prisma.product.create({
      data: {
        nameAr: data.nameAr,
        nameEn: data.nameEn,
        slug: data.slug,
        descriptionAr: data.descriptionAr,
        descriptionEn: data.descriptionEn,
        introAr: data.introAr || undefined,
        introEn: data.introEn || undefined,
        storyAr: data.storyAr || undefined,
        storyEn: data.storyEn || undefined,
        topNotesAr: data.topNotesAr || undefined,
        topNotesEn: data.topNotesEn || undefined,
        heartNotesAr: data.heartNotesAr || undefined,
        heartNotesEn: data.heartNotesEn || undefined,
        baseNotesAr: data.baseNotesAr || undefined,
        baseNotesEn: data.baseNotesEn || undefined,
        season: data.season || undefined,
        usageAr: data.usageAr || undefined,
        usageEn: data.usageEn || undefined,
        price: data.price,
        salePrice: data.salePrice,
        stock: data.stock,
        isAvailable: data.isAvailable,
        featured: data.featured,
        bestSeller: data.bestSeller,
        category: data.category,
      },
    });

    if (imageUrls.length > 0) {
      const orderedUrls = orderNewUrls(
        parseImageOrderTokens(formData),
        imageUrls,
      );
      await prisma.productImage.createMany({
        data: orderedUrls.map((url, i) => ({
          productId: product.id,
          url,
          position: i,
        })),
      });
    }
  } catch (err) {
    await cleanupNewImages(imageUrls);
    console.error("createProduct", err);
    if (isUniqueViolation(err)) return { error: "formErrorSlugExists" };
    return { error: "formErrorSave" };
  }

  revalidatePath("/", "layout");
  return {};
}

export async function updateProduct(
  _state: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  await requireRole(["ADMIN"]);
  const id = await productIdOrThrow(formData);
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    console.error("updateProduct validation", parsed.error.flatten());
    return { error: "formInvalidFields" };
  }
  const data = parsed.data;

  const existingBefore = await prisma.productImage.findMany({
    where: { productId: id },
    orderBy: { position: "asc" },
  });
  await removeExistingImages(formData);
  const { urls: imageUrls, error: uploadError } = await uploadNewImages(formData);
  if (uploadError) return { error: uploadError };

  try {
    await prisma.product.update({
      where: { id },
      data: {
        nameAr: data.nameAr,
        nameEn: data.nameEn,
        slug: data.slug,
        descriptionAr: data.descriptionAr,
        descriptionEn: data.descriptionEn,
        introAr: data.introAr || undefined,
        introEn: data.introEn || undefined,
        storyAr: data.storyAr || undefined,
        storyEn: data.storyEn || undefined,
        topNotesAr: data.topNotesAr || undefined,
        topNotesEn: data.topNotesEn || undefined,
        heartNotesAr: data.heartNotesAr || undefined,
        heartNotesEn: data.heartNotesEn || undefined,
        baseNotesAr: data.baseNotesAr || undefined,
        baseNotesEn: data.baseNotesEn || undefined,
        season: data.season || undefined,
        usageAr: data.usageAr || undefined,
        usageEn: data.usageEn || undefined,
        price: data.price,
        salePrice: data.salePrice,
        stock: data.stock,
        isAvailable: data.isAvailable,
        featured: data.featured,
        bestSeller: data.bestSeller,
        category: data.category,
      },
    });

    const imageOrderTokens = parseImageOrderTokens(formData);
    if (imageOrderTokens) {
      // Apply the admin-chosen order across existing + new images:
      // position 0 is the storefront cover, 1 is the hover image.
      const removedIds = new Set(
        formData.getAll("existingRemove") as string[],
      );
      const validExisting = new Set(
        existingBefore
          .filter((img) => !removedIds.has(img.id))
          .map((img) => img.id),
      );
      type Entry = { existingId: string } | { newIndex: number };
      const sequence: Entry[] = [];
      const seenExisting = new Set<string>();
      const seenNew = new Set<number>();
      for (const token of imageOrderTokens) {
        if (token.startsWith("e:")) {
          const eid = token.slice(2);
          if (validExisting.has(eid) && !seenExisting.has(eid)) {
            seenExisting.add(eid);
            sequence.push({ existingId: eid });
          }
        } else if (token.startsWith("n:")) {
          const idx = Number(token.slice(2));
          if (Number.isInteger(idx) && imageUrls[idx] && !seenNew.has(idx)) {
            seenNew.add(idx);
            sequence.push({ newIndex: idx });
          }
        }
      }
      for (const img of existingBefore) {
        if (validExisting.has(img.id) && !seenExisting.has(img.id)) {
          sequence.push({ existingId: img.id });
        }
      }
      imageUrls.forEach((_, idx) => {
        if (!seenNew.has(idx)) sequence.push({ newIndex: idx });
      });
      const creates = sequence.flatMap((entry, pos) =>
        "newIndex" in entry
          ? [
              {
                productId: id,
                url: imageUrls[entry.newIndex],
                position: pos,
              },
            ]
          : [],
      );
      await prisma.$transaction(async (tx) => {
        for (const [pos, entry] of sequence.entries()) {
          if ("existingId" in entry) {
            await tx.productImage.update({
              where: { id: entry.existingId },
              data: { position: pos },
            });
          }
        }
        if (creates.length > 0) {
          await tx.productImage.createMany({ data: creates });
        }
      });
    } else if (imageUrls.length > 0) {
      const maxPos = await prisma.productImage.aggregate({
        where: { productId: id },
        _max: { position: true },
      });
      const start = (maxPos._max.position ?? -1) + 1;
      await prisma.productImage.createMany({
        data: imageUrls.map((url, i) => ({
          productId: id,
          url,
          position: start + i,
        })),
      });
    }
  } catch (err) {
    await cleanupNewImages(imageUrls);
    console.error("updateProduct", err);
    if (isUniqueViolation(err)) return { error: "formErrorSlugExists" };
    return { error: "formErrorSave" };
  }

  revalidatePath("/", "layout");
  return {};
}

/** Delete a customer review (dashboard, ADMIN only). */
export async function deleteReview(formData: FormData) {
  await requireRole(["ADMIN"]);
  const id = formData.get("id") as string;
  if (!id) return;
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) return;
  await prisma.review.delete({ where: { id } });
  if (review.imageUrl) await deleteUploadedImage(review.imageUrl);
  revalidatePath("/", "layout");
}

export async function deleteProduct(formData: FormData) {
  await requireRole(["ADMIN"]);
  const id = await productIdOrThrow(formData);
  const images = await prisma.productImage.findMany({ where: { productId: id } });
  // Orders referencing this product are kept (FK is ON DELETE SET NULL);
  // they retain their snapshot name/quantity/prices. Only images cascade.
  await prisma.product.delete({ where: { id } });
  for (const img of images) {
    await deleteUploadedImage(img.url);
  }
  revalidatePath("/", "layout");
  redirect(`/${langOf(formData)}/dashboard/products`);
}

export async function markNotificationRead(formData: FormData) {
  await requireRole(["ADMIN", "SHIPPING"]);
  const id = formData.get("id") as string;
  if (!id) return;
  await prisma.notification.update({ where: { id }, data: { read: true } });
  revalidatePath("/", "layout");
}

export async function markAllNotificationsRead() {
  await requireRole(["ADMIN", "SHIPPING"]);
  await prisma.notification.updateMany({ data: { read: true } });
  revalidatePath("/", "layout");
}

export async function deleteNotification(formData: FormData) {
  await requireRole(["ADMIN"]);
  const id = formData.get("id") as string;
  if (!id) return;
  await prisma.notification.delete({ where: { id } });
  revalidatePath("/", "layout");
}

export type SettingsState = { saved?: boolean } | undefined;

export async function saveSettings(
  _state: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  await requireRole(["ADMIN"]);
  const vodafone = (formData.get("vodafoneNumber") as string) ?? "";
  const instapay = (formData.get("instapayNumber") as string) ?? "";
  await setPaymentSetting(PAYMENT_VODAFONE_KEY, vodafone);
  await setPaymentSetting(PAYMENT_INSTAPAY_KEY, instapay);
  revalidatePath("/", "layout");
  return { saved: true };
}
