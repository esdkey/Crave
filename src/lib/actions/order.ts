"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { Prisma, Product } from "@/generated/prisma/client";
import { sendOrderNotification } from "@/lib/telegram";
import {
  saveUploadedImage,
  getFiles,
  deleteUploadedImage,
} from "@/lib/upload";

/** Effective selling price: salePrice when it is a real discount, else price. */
// Not exported: every export of a "use server" file must be an async action.
function effectivePrice(product: Pick<Product, "price" | "salePrice">) {
  return product.salePrice != null && product.salePrice < product.price
    ? product.salePrice
    : product.price;
}

const quantitySchema = z.coerce.number().int().min(1).max(99).default(1);

const PHONE_REGEX = /^01[012]\d{8}$/;
const PHONE_MESSAGE = "Phone must be 11 digits starting with 010, 011 or 012";

const customerSchema = {
  customerName: z.string().min(2),
  phone: z.string().regex(PHONE_REGEX, PHONE_MESSAGE),
  // Optional second number: empty form value means "not provided".
  secondPhone: z
    .union([z.literal(""), z.string().regex(PHONE_REGEX, PHONE_MESSAGE)])
    .optional()
    .transform((v) => v || undefined),
  governorate: z.string().min(2),
  city: z.string().min(2),
  address: z.string().min(3),
  paymentMethod: z.enum(["COD", "VODAFONE_CASH", "INSTAPAY"]),
  notes: z.string().optional().default(""),
};

const orderSchema = z.object({
  productId: z.string().min(1),
  quantity: quantitySchema,
  ...customerSchema,
});

const cartItemSchema = z.object({
  productId: z.string().min(1),
  quantity: quantitySchema,
});

const cartOrderSchema = z.object({
  ...customerSchema,
  items: z.array(cartItemSchema).min(1),
});

export type OrderFormState = {
  success?: boolean;
  message?: string;
  errors?: {
    customerName?: string[];
    phone?: string[];
    secondPhone?: string[];
    governorate?: string[];
    city?: string[];
    address?: string[];
    paymentMethod?: string[];
    productId?: string[];
    quantity?: string[];
  };
} | undefined;

export type CartOrderFormState = {
  success?: boolean;
  message?: string;
} | undefined;

/**
 * Order snapshot fields frozen onto the Order row at purchase time, so later
 * product edits (price/name) or deletion never rewrite order history.
 * Prices are always computed server-side from the current product row.
 */
function snapshotFor(
  product: Product,
  quantity: number,
): {
  productId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  productNameAr: string;
  productNameEn: string;
} {
  const unitPrice = effectivePrice(product);
  return {
    productId: product.id,
    quantity,
    unitPrice,
    totalPrice: unitPrice * quantity,
    productNameAr: product.nameAr,
    productNameEn: product.nameEn,
  };
}

/**
 * Decrement stock atomically inside a transaction. The conditional
 * `stock >= quantity` guard makes the update fail (count 0) instead of
 * going negative when two orders race for the last units — the caller
 * throws and the whole transaction (orders included) rolls back.
 */
async function decrementStock(
  tx: Prisma.TransactionClient,
  productId: string,
  quantity: number,
) {
  const result = await tx.product.updateMany({
    where: { id: productId, stock: { gte: quantity } },
    data: { stock: { decrement: quantity } },
  });
  if (result.count !== 1) {
    throw new Error("INSUFFICIENT_STOCK");
  }
}

/** Save the optional payment screenshot (single file field). Returns its URL. */
async function saveScreenshot(formData: FormData): Promise<string | null> {
  const files = getFiles(formData, "screenshot");
  if (files.length === 0) return null;
  return saveUploadedImage(files[0], "orders");
}

export async function submitOrder(
  state: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  const parsed = orderSchema.safeParse({
    productId: formData.get("productId"),
    quantity: formData.get("quantity"),
    customerName: formData.get("customerName"),
    phone: formData.get("phone"),
    secondPhone: formData.get("secondPhone"),
    governorate: formData.get("governorate"),
    city: formData.get("city"),
    address: formData.get("address"),
    paymentMethod: formData.get("paymentMethod"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return {
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const {
    productId,
    quantity,
    customerName,
    phone,
    secondPhone,
    governorate,
    city,
    address,
    paymentMethod,
    notes,
  } = parsed.data;

  let screenshotUrl: string | null = null;
  try {
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product || !product.isAvailable) {
      return { message: "orderForm.error" };
    }
    // Fast-fail before uploading anything when stock can't cover the order;
    // the conditional decrement in the transaction below is the race-safe
    // final guard.
    if (quantity > product.stock) {
      return { message: "orderForm.error" };
    }

    screenshotUrl = await saveScreenshot(formData);
    const snapshot = snapshotFor(product, quantity);

    const order = await prisma.$transaction(async (tx) => {
      await decrementStock(tx, product.id, quantity);
      const created = await tx.order.create({
        data: {
          ...snapshot,
          customerName,
          phone,
          secondPhone,
          governorate,
          city,
          address,
          paymentMethod,
          notes: notes || undefined,
          paymentScreenshot: screenshotUrl,
        },
      });
      await tx.notification.create({
        data: {
          message: `طلب جديد #${created.id.slice(0, 6)} — ${customerName} — ${quantity}× ${product.nameAr} — ${snapshot.totalPrice} ج.م`,
        },
      });
      return created;
    });

    await sendOrderNotification({
      orderId: order.id.slice(0, 8),
      customerName,
      phone,
      secondPhone,
      productName: `${product.nameAr} / ${product.nameEn}`,
      quantity: snapshot.quantity,
      unitPrice: snapshot.unitPrice,
      totalPrice: snapshot.totalPrice,
      paymentMethod,
      address,
    });

    return { success: true };
  } catch (err) {
    // Transaction rolled back (e.g. insufficient stock): remove the
    // screenshot uploaded above so it doesn't become an orphan file.
    if (screenshotUrl) await deleteUploadedImage(screenshotUrl);
    console.error("submitOrder", err);
    return { message: "orderForm.error" };
  }
}

/**
 * Checkout for the cart: the client sends only productIds + quantities
 * (from its localStorage cart); every price/name is re-read and recomputed
 * server-side here. Creates one Order row per item (with snapshots) in a
 * single transaction, plus one dashboard notification and one Telegram alert.
 */
export async function submitCartOrder(
  _state: CartOrderFormState,
  formData: FormData,
): Promise<CartOrderFormState> {
  let itemsJson: unknown;
  try {
    itemsJson = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return { message: "orderForm.error" };
  }

  const parsed = cartOrderSchema.safeParse({
    customerName: formData.get("customerName"),
    phone: formData.get("phone"),
    secondPhone: formData.get("secondPhone"),
    governorate: formData.get("governorate"),
    city: formData.get("city"),
    address: formData.get("address"),
    paymentMethod: formData.get("paymentMethod"),
    notes: formData.get("notes"),
    items: itemsJson,
  });

  if (!parsed.success) {
    return { message: "orderForm.error" };
  }

  const {
    customerName,
    phone,
    secondPhone,
    governorate,
    city,
    address,
    paymentMethod,
    notes,
    items,
  } = parsed.data;

  // Merge duplicate product lines defensively (cart keeps items unique).
  const merged = new Map<string, number>();
  for (const item of items) {
    merged.set(
      item.productId,
      Math.min(99, (merged.get(item.productId) ?? 0) + item.quantity),
    );
  }

  let screenshotUrl: string | null = null;
  try {
    const products = await prisma.product.findMany({
      where: { id: { in: [...merged.keys()] }, isAvailable: true },
    });
    // Every cart line must still exist and be available; otherwise reject
    // the whole checkout instead of silently dropping items.
    if (products.length !== merged.size) {
      return { message: "orderForm.error" };
    }
    // Fast-fail when any line exceeds current stock; the conditional
    // decrement inside the transaction remains the final race-safe guard.
    if (
      products.some((p) => (merged.get(p.id) ?? 0) > p.stock)
    ) {
      return { message: "orderForm.error" };
    }

    screenshotUrl = await saveScreenshot(formData);
    const byId = new Map(products.map((p) => [p.id, p]));
    const snapshots = [...merged.entries()].map(([productId, quantity]) =>
      snapshotFor(byId.get(productId)!, quantity),
    );
    const totalItems = snapshots.reduce((s, i) => s + i.quantity, 0);
    const grandTotal = snapshots.reduce((s, i) => s + i.totalPrice, 0);

    const created = await prisma.$transaction(async (tx) => {
      const orders = [];
      for (const snapshot of snapshots) {
        await decrementStock(tx, snapshot.productId, snapshot.quantity);
        orders.push(
          await tx.order.create({
            data: {
              ...snapshot,
              customerName,
              phone,
              secondPhone,
              governorate,
              city,
              address,
              paymentMethod,
              notes: notes || undefined,
              paymentScreenshot: screenshotUrl,
            },
          }),
        );
      }
      await tx.notification.create({
        data: {
          message: `طلب جديد (سلة #${orders[0].id.slice(0, 6)} — ${totalItems} منتج) — ${customerName} — ${grandTotal} ج.م`,
        },
      });
      return orders;
    });

    await sendOrderNotification({
      orderId: created[0].id.slice(0, 8),
      customerName,
      phone,
      secondPhone,
      productName: snapshots
        .map((s) => `${s.productNameAr} / ${s.productNameEn} ×${s.quantity}`)
        .join("، "),
      quantity: totalItems,
      totalPrice: grandTotal,
      paymentMethod,
      address,
    });

    return { success: true };
  } catch (err) {
    // Transaction rolled back (e.g. insufficient stock on a racing order):
    // remove the uploaded screenshot so it doesn't become an orphan file.
    if (screenshotUrl) await deleteUploadedImage(screenshotUrl);
    console.error("submitCartOrder", err);
    return { message: "orderForm.error" };
  }
}
