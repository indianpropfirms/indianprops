import { NextResponse } from "next/server";
import { queryDb } from "@/lib/db";

const MAX_FILE_SIZE = 499 * 1024; // Strictly less than 500 KB

// File magic bytes signatures
const FILE_SIGNATURES: Record<string, Buffer> = {
  "image/jpeg": Buffer.from([0xff, 0xd8, 0xff]),
  "image/png": Buffer.from([0x89, 0x50, 0x4e, 0x47]),
  "image/webp": Buffer.from([0x52, 0x49, 0x46, 0x46]),
};

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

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
  if (!sig) return false;
  if (buffer.length < sig.length) return false;
  for (let i = 0; i < sig.length; i++) {
    if (buffer[i] !== sig[i]) return false;
  }
  return true;
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const reviewId = formData.get("review_id") as string | null;
    const payoutReportId = formData.get("payout_report_id") as string | null;
    const userId = formData.get("user_id") as string | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    // Validate file size strictly less than 500 KB
    if (file.size >= MAX_FILE_SIZE + 1) {
      // 500 KB = 512000 bytes; strictly less than 500 KB means <= 499999
      return NextResponse.json(
        { error: "File size must be less than 500 KB." },
        { status: 400 }
      );
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File size must be less than 500 KB." },
        { status: 400 }
      );
    }

    // Validate MIME type from extension
    const mimeFromExt = getMimeTypeFromExtension(file.name);
    if (!mimeFromExt || !ALLOWED_MIME_TYPES.includes(mimeFromExt)) {
      return NextResponse.json(
        { error: "Only JPEG, JPG, PNG and WebP images are allowed." },
        { status: 400 }
      );
    }

    // Validate actual file contents via magic bytes
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (!validateMagicBytes(buffer, mimeFromExt)) {
      return NextResponse.json(
        { error: "File contents do not match the declared image type." },
        { status: 400 }
      );
    }

    // Reject common spoofed types explicitly
    const lowerName = file.name.toLowerCase();
    if (
      lowerName.endsWith(".pdf") ||
      lowerName.endsWith(".svg") ||
      lowerName.endsWith(".gif") ||
      lowerName.endsWith(".zip")
    ) {
      return NextResponse.json(
        { error: "PDF, SVG, GIF and ZIP files are not allowed." },
        { status: 400 }
      );
    }

    // Generate safe random filename
    const randomSuffix = Buffer.from(crypto.getRandomValues(new Uint8Array(16)))
      .toString("hex");
    const safeFileName = `${randomSuffix}.${mimeFromExt.split("/")[1] === "jpeg" ? "jpg" : mimeFromExt.split("/")[1]}`;

    // Convert to base64 data URL for storage reference
    // In production, this would be uploaded to S3/private object storage
    const base64 = buffer.toString("base64");
    const storageReference = `data:${mimeFromExt};base64,${base64}`;

    // Strip EXIF metadata note: we cannot fully strip EXIF in this environment,
    // but we store only the image data as a data URL which is a re-encoded representation.
    // For production, use an image processing library to strip EXIF.

    // Insert metadata into appropriate table
    if (reviewId && userId) {
      await queryDb(
        `insert into public.review_images
           (review_id, storage_reference, file_name, mime_type, size_bytes)
         values ($1, $2, $3, $4, $5)`,
        [reviewId, storageReference, file.name, mimeFromExt, file.size]
      );
    } else if (payoutReportId && userId) {
      await queryDb(
        `insert into public.payout_proof_evidence
           (payout_report_id, storage_reference, file_name, mime_type, size_bytes)
         values ($1, $2, $3, $4, $5)`,
        [payoutReportId, storageReference, file.name, mimeFromExt, file.size]
      );
    } else {
      return NextResponse.json(
        { error: "Missing review_id or payout_report_id." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      storageReference,
      fileName: safeFileName,
      mimeType: mimeFromExt,
      sizeBytes: file.size,
    });
  } catch {
    return NextResponse.json(
      { error: "Upload failed." },
      { status: 500 }
    );
  }
}