"use server";

import { revalidatePath } from "next/cache";
import { queryDb } from "@/lib/db";
import { redirect } from "next/navigation";

export type ReviewActionState = {
  status: "idle" | "success" | "error";
  message: string | null;
};

export const initialReviewState: ReviewActionState = {
  status: "idle",
  message: null,
};

/**
 * Submit a review for a firm (trader/client)
 */
export async function submitReviewAction(
  formData: FormData
): Promise<ReviewActionState> {
  try {
    const firmId = formData.get("firm_id") as string;
    const rating = parseInt(formData.get("rating") as string);
    const reviewText = formData.get("review_text") as string;

    if (!firmId || !rating || !reviewText) {
      return { status: "error", message: "Missing required fields" };
    }

    await queryDb(
      `INSERT INTO reviews (firm_id, rating, review_text, status, created_at)
       VALUES ($1, $2, $3, 'pending', NOW())
       RETURNING id`,
      [firmId, rating, reviewText]
    );

    revalidatePath(`/firms/${firmId}`);
    return { status: "success", message: "Review submitted successfully" };
  } catch (error) {
    return { status: "error", message: "Failed to submit review" };
  }
}