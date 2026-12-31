import { NextResponse } from "next/server";
import { queryDb } from "@/lib/db";
import { getAdminSession } from "@/lib/admin-auth";
import { getReviewsSession } from "@/lib/reviews-auth";
import { getPrivateEvidence } from "@/lib/private-storage";
import { isUuid } from "@/lib/portal-validation";

/**
 * Private evidence retrieval. Requires either super-admin moderation access or
 * the trader who submitted the evidence. Never exposes raw storage paths or
 * public URLs; images are streamed from private object storage.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const [admin, session] = await Promise.all([
    getAdminSession(),
    getReviewsSession(),
  ]);

  if (!admin.authorized && !session.authorized) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const payoutRows = await queryDb<{ storage_reference: string }>(
    `select e.storage_reference
     from public.payout_proof_evidence e
     join public.payout_proof_reports p on p.id = e.payout_report_id
     where e.id = $1`,
    [id]
  );

  let storageReference = payoutRows[0]?.storage_reference;
  let allowed = admin.authorized;

  if (payoutRows.length > 0) {
    if (!allowed && session.authorized) {
      const owner = await queryDb<{ id: string }>(
        `select id from public.payout_proof_reports
         where id = (select payout_report_id from public.payout_proof_evidence where id = $1)
           and user_id = $2`,
        [id, session.profileId]
      );
      allowed = owner.length > 0;
    }
  } else {
    const reviewRows = await queryDb<{ storage_reference: string }>(
      `select storage_reference from public.review_images where id = $1`,
      [id]
    );
    storageReference = reviewRows[0]?.storage_reference;
    if (!allowed && session.authorized && storageReference) {
      const owner = await queryDb<{ id: string }>(
        `select id from public.review_images
         where id = $1
           and review_id = (select id from public.firm_reviews where id = review_images.review_id and user_id = $2)`,
        [id, session.profileId]
      );
      allowed = owner.length > 0;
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
      "Cache-Control": "private, no-store",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
