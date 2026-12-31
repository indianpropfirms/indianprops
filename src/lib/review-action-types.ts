export type ReviewActionState = {
  status: "idle" | "success" | "error";
  message: string | null;
  payoutId?: string;
};

export const initialReviewState: ReviewActionState = {
  status: "idle",
  message: null,
};
