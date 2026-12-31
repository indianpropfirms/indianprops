import { NextResponse } from "next/server";
import { queryDb } from "@/lib/db";
import { getReviewsSession } from "@/lib/reviews-auth";
import { stripMetadataAndValidate, uploadPrivateEvidence } from "@/lib/private-storage";
import { isUuid } from "@/lib/portal-validation";

const STRICT_MAX_BYTES = 499999; // Strictly less than 500 KB (512000 bytes)

const FILE_SIGNATURES: Record<string, Buffer> = {
  "image/jpeg": Buffer.from([0xff, 0xd8, 0xff]),
  "image/png": Buffer.from([0x89, 0x50, 0x4e, 0x47]),
  "image/webp": Buffer.from([0x52, 0x49, 0x46, 0x46]),
};

function getMimeTypeFromExtension(filename: string): string | null {
  const ext = filename.toLowerCase().split(".").pop();
  if (!ext) return null;
  switch (ext) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    default:
      return null;
  }
}

function validateMagicBytes(buffer: Buffer, expectedMime: string): boolean {
  const sig = FILE_SIGNATURES[expectedMime];
  if (!sig || buffer.length < sig.length) return false;
  for (let i = 0; i < sig.length; i++) {
    if (buffer[i] !== sig[i]) return false;
  }
  if (expectedMime === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return true;
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const session = await getReviewsSession();
    if (!session.authorized) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const reviewId = formData.get("review_id");
    const payoutReportId = formData.get("payout_report_id");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    if (file.size === 0 || file.size > STRICT_MAX_BYTES) {
      return NextResponse.json(
        { error: "File size must be less than 500 KB." },
        { status: 400 }
      );
    }

    const mimeFromExt = getMimeTypeFromExtension(file.name);
    if (!mimeFromExt) {
      return NextResponse.json(
        { error: "Only JPEG, JPG, PNG and WebP images are allowed." },
        { status: 400 }
      );
    }

    const raw = Buffer.from(await file.arrayBuffer());
    if (!validateMagicBytes(raw, mimeFromExt)) {
      return NextResponse.json(
        { error: "File contents do not match the declared image type." },
        { status: 400 }
      );
    }

    const cleaned = await stripMetadataAndValidate(raw, mimeFromExt);

    const extension =
      mimeFromExt === "image/jpeg" ? "jpg" : mimeFromExt.split("/")[1];
    const randomSuffix = Buffer.from(crypto.getRandomValues(new Uint8Array(16)))
      .toString("hex");
    const safeFileName = `${randomSuffix}.${extension}`;

    if (typeof reviewId === "string" && isUuid(reviewId)) {
      const owned = await queryDb<{ id: string }>(
        `select id from public.firm_reviews where id = $1 and user_id = $2`,
        [reviewId, session.profileId]
      );
      if (owned.length === 0) {
        return NextResponse.json({ error: "Review not found." }, { status: 404 });
      }
      const key = `reviews/${reviewId}/${safeFileName}`;
      await uploadPrivateEvidence({
        key,
        buffer: cleaned,
        mimeType: mimeFromExt,
      });
      await queryDb(
        `insert into public.review_images
           (review_id, storage_reference, file_name, mime_type, size_bytes)
         values ($1, $2, $3, $4, $5)`,
        [reviewId, key, safeFileName, mimeFromExt, cleaned.length]
      );
    } else if (typeof payoutReportId === "string" && isUuid(payoutReportId)) {
      const owned = await queryDb<{ id: string }>(
        `select id from public.payout_proof_reports where id = $1 and user_id = $2`,
        [payoutReportId, session.profileId]
      );
      if (owned.length === 0) {
        return NextResponse.json({ error: "Report not found." }, { status: 404 });
      }
      const key = `payout-proofs/${payoutReportId}/${safeFileName}`;
      await uploadPrivateEvidence({
        key,
        buffer: cleaned,
        mimeType: mimeFromExt,
      });
      await queryDb(
        `insert into public.payout_proof_evidence
           (payout_report_id, storage_reference, file_name, mime_type, size_bytes)
         values ($1, $2, $3, $4, $5)`,
        [payoutReportId, key, safeFileName, mimeFromExt, cleaned.length]
      );
    } else {
      return NextResponse.json(
        { error: "Missing review or payout report reference." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      fileName: safeFileName,
      mimeType: mimeFromExt,
      sizeBytes: cleaned.length,
    });
  } catch (err) {
    const message =
      err instanceof Error && err.message.includes("too large")
        ? err.message
        : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
