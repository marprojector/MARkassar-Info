import { z } from "zod";

export const reviewSchema = z.object({
  entityType: z.enum(["place", "event"]),
  entityId: z.string().min(1).max(200),
  entityName: z.string().min(1).max(160),
  author: z.string().min(2).max(80),
  rating: z.number().int().min(1).max(5),
  body: z.string().max(5000).default(""),
});

export type ReviewInput = z.infer<typeof reviewSchema>;
