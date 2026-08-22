import { NextResponse } from "next/server";
import { createReview, getRecentReviews, getReviewsByEntity } from "@/src/lib/data";
import { reviewSchema } from "@/src/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const entityType = searchParams.get("entityType");
  const entityId = searchParams.get("entityId");
  const since = searchParams.get("since");
  const recent = searchParams.get("recent");

  try {
    if (recent) {
      const sinceDate = since ? new Date(since) : undefined;
      const limit = Math.min(Number(searchParams.get("limit") ?? 10) || 10, 30);
      const reviews = await getRecentReviews(limit, sinceDate);
      return NextResponse.json({ reviews });
    }

    if (entityType === "place" || entityType === "event") {
      if (!entityId) return NextResponse.json({ error: "entityId wajib" }, { status: 400 });
      const reviews = await getReviewsByEntity(entityType, entityId);
      return NextResponse.json({ reviews });
    }

    return NextResponse.json({ error: "Parameter tidak lengkap" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Gagal mengambil review" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body tidak valid" }, { status: 400 });
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data review tidak valid", issues: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const { entityType, entityId, entityName, author, rating, body: text } = parsed.data;
    const review = await createReview({ entityType, entityId, entityName, author, rating, body: text });
    return NextResponse.json({ ok: true, id: review.id }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Layanan review belum tersedia (periksa DATABASE_URL / Postgres)" },
      { status: 503 },
    );
  }
}
