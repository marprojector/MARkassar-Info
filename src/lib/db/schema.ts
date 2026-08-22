import { sql } from "drizzle-orm";
import { integer, pgEnum, pgTable, serial, text, timestamp, varchar } from "drizzle-orm/pg-core";

export const entityType = pgEnum("entity_type", ["place", "event"]);

export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  entityType: entityType("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  entityName: text("entity_name").notNull().default(""),
  author: varchar("author", { length: 80 }).notNull(),
  rating: integer("rating").notNull(),
  body: text("body").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Review = typeof reviews.$inferSelect;
export type NewReview = typeof reviews.$inferInsert;

export const now = sql`now()`;
