import { and, desc, eq, gte } from "drizzle-orm";
import { getDb } from "./db";
import { reviews, type Review } from "./db/schema";

export type ReviewInput = {
  entityType: "place" | "event";
  entityId: string;
  entityName: string;
  author: string;
  rating: number;
  body: string;
};

export async function createReview(input: ReviewInput): Promise<Review> {
  const db = getDb();
  const [row] = await db.insert(reviews).values(input).returning();
  return row;
}

export async function getReviewsByEntity(
  entityType: "place" | "event",
  entityId: string,
): Promise<Review[]> {
  try {
    const db = getDb();
    return await db
      .select()
      .from(reviews)
      .where(and(eq(reviews.entityType, entityType), eq(reviews.entityId, entityId)))
      .orderBy(desc(reviews.createdAt));
  } catch {
    return [];
  }
}

export type FeedReview = Review;

export async function getRecentReviews(limit = 10, since?: Date): Promise<Review[]> {
  try {
    const db = getDb();
    const base = db.select().from(reviews).orderBy(desc(reviews.createdAt)).limit(limit);
    const rows = since ? await base.where(gte(reviews.createdAt, since)) : await base;
    return rows;
  } catch {
    return [];
  }
}
