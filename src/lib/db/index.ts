import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  __markassarClient?: ReturnType<typeof postgres>;
};

function getClient() {
  if (!globalForDb.__markassarClient) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error(
        "DATABASE_URL belum disetel. Salin .env.example ke .env.local dan isi dengan URL Postgres (Vercel Postgres / Neon / docker).",
      );
    }
    globalForDb.__markassarClient = postgres(url, { max: 10 });
  }
  return globalForDb.__markassarClient;
}

export function getDb() {
  return drizzle(getClient(), { schema });
}

export { schema };
