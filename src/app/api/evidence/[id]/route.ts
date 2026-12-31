import { NextResponse } from "next/server";
import { queryDb } from "@/lib/db";
import { getAdminSession } from "@/lib/admin-auth";
import { getReviewsSession } from "@/lib/reviews-auth";
import { getPrivateEvidence } from "@/lib/private-storage";
import { isUuid } from "@/lib/portal-validation";

/**
 * Serves private object storage through access-controlled routes.
 * Payout evidence is visible only to its submitter and platform moderators.
 * Images attached to published reviews are served only while the review is active.
 * Raw storage paths are never returned to clients.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const payoutRows = await queryDb<{ storage_reference: string }>(
    `select e.storage_reference
     from public.payout_proof_evidence e
     join public.payout_proof_reports p on p.id = e.payout_report_id
     where e.id = $1`,
    [id]
  );

  let storageReference: string | undefined = payoutRows[0]?.storage_reference;
  let isPublicReviewImage = false;
  let allowed = false;

  if (payoutRows.length === 0) {
    const reviewRows = await queryDb<{
      storage_reference: string;
      review_status: string;
      owner_id: string;
    }>(
      `select i.storage_reference, r.status as review_status, r.user_id as owner_id
       from public.review_images i
       join public.firm_reviews r on r.id = i.review_id
       where i.id = $1`,
      [id]
    );
    storageReference = reviewRows[0]?.storage_reference;
    isPublicReviewImage = reviewRows[0]?.review_status === "active";
    allowed = isPublicReviewImage;
  }

  if (!allowed) {
    const [admin, session] = await Promise.all([
      getAdminSession(),
      getReviewsSession(),
    ]);
    allowed = admin.authorized;
    if (!allowed && session.authorized) {
      if (payoutRows.length > 0) {
        const owner = await queryDb<{ id: string }>(
          `select id from public.payout_proof_reports
           where id = (select payout_report_id from public.payout_proof_evidence where id = $1)
             and user_id = $2`,
          [id, session.profileId]
        );
        allowed = owner.length > 0;
      } else if (storageReference) {
        const owner = await queryDb<{ id: string }>(
          `select id from public.review_images
           where id = $1
             and review_id = (select id from public.firm_reviews where id = review_images.review_id and user_id = $2)`,
          [id, session.profileId]
        );
        allowed = owner.length > 0;
      }
    }
  }

  if (!allowed || !storageReference) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const object = await getPrivateEvidence(storageReference);
  if (!object) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(object.buffer), {
    status: 200,
    headers: {
      "Content-Type": object.contentType,
      "Content-Length": String(object.buffer.length),
      "Cache-Control": isPublicReviewImage
        ? "public, max-age=300"
        : "private, no-store",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
