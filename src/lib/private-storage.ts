import "server-only";
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import sharp from "sharp";

const MAX_FILE_SIZE = 499 * 1024; // Strictly less than 500 KB (512000 bytes)

let cachedClient: S3Client | null = null;

function getClient(): S3Client {
  if (cachedClient) return cachedClient;
  const region = process.env.BUCKET_REGION || "eu-north-1";
  cachedClient = new S3Client({ region });
  return cachedClient;
}

function getBucket(): string {
  const bucket = process.env.BUCKET_NAME;
  if (!bucket) {
    throw new Error("Private evidence storage is not configured.");
  }
  return bucket;
}

/**
 * Re-encode the image to strip EXIF/GPS and all embedded metadata, then verify
 * the resulting bytes are still strictly below 500 KB.
 */
export async function stripMetadataAndValidate(
  buffer: Buffer,
  mimeType: string
): Promise<Buffer> {
  let pipeline = sharp(buffer, { failOn: "error" }).rotate();
  if (mimeType === "image/png") {
    pipeline = pipeline.png({ compressionLevel: 9 });
  } else if (mimeType === "image/webp") {
    pipeline = pipeline.webp({ quality: 82 });
  } else {
    pipeline = pipeline.jpeg({ quality: 82, mozjpeg: true });
  }

  const cleaned = await pipeline.toBuffer();
  if (cleaned.length === 0 || cleaned.length > MAX_FILE_SIZE) {
    throw new Error("Image is too large after processing.");
  }
  return cleaned;
}

export async function uploadPrivateEvidence(input: {
  key: string;
  buffer: Buffer;
  mimeType: string;
}): Promise<void> {
  await getClient().send(
    new PutObjectCommand({
      Bucket: getBucket(),
      Key: input.key,
      Body: input.buffer,
      ContentType: input.mimeType,
      ServerSideEncryption: "AES256",
      CacheControl: "private, no-store",
    })
  );
}

export async function getPrivateEvidence(
  key: string
): Promise<{ buffer: Buffer; contentType: string } | null> {
  if (!key.startsWith("reviews/") && !key.startsWith("payout-proofs/")) {
    return null;
  }
  try {
    const result = await getClient().send(
      new GetObjectCommand({
        Bucket: getBucket(),
        Key: key,
      })
    );
    if (!result.Body) return null;
    const bytes = await result.Body.transformToByteArray();
    return {
      buffer: Buffer.from(bytes),
      contentType: result.ContentType ?? "application/octet-stream",
    };
  } catch {
    return null;
  }
}
