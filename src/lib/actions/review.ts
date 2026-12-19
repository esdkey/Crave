"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  saveUploadedImage,
  getFiles,
  deleteUploadedImage,
} from "@/lib/upload";

const reviewSchema = z.object({
  productId: z.string().min(1),
  author: z.string().trim().min(2),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3),
});

export type ReviewFormState =
  | {
      success?: boolean;
      message?: string;
      errors?: {
        author?: string[];
        rating?: string[];
        comment?: string[];
      };
    }
  | undefined;

/** Publish a customer review (optional photo). No auth: open to shoppers. */
export async function submitReview(
  _state: ReviewFormState,
  formData: FormData,
): Promise<ReviewFormState> {
  const photoFiles = getFiles(formData, "photo");
  let photoUrl: string | null = null;

  try {
    const parsed = reviewSchema.safeParse({
      productId: formData.get("productId"),
      author: formData.get("author"),
      rating: formData.get("rating"),
      comment: formData.get("comment"),
    });
    if (!parsed.success) {
      return { errors: parsed.error.flatten().fieldErrors };
    }
    const { productId, author, rating, comment } = parsed.data;

    if (photoFiles.length > 0) {
      photoUrl = await saveUploadedImage(photoFiles[0], "reviews");
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
    if (!product) {
      if (photoUrl) await deleteUploadedImage(photoUrl);
      return { message: "reviewError" };
    }

    await prisma.review.create({
      data: { productId, author, rating, comment, imageUrl: photoUrl },
    });
    revalidatePath("/", "layout");
    return { success: true };
  } catch (err) {
    if (photoUrl) await deleteUploadedImage(photoUrl);
    console.error("submitReview", err);
    return { message: "reviewError" };
  }
}
