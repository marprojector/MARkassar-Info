import { getRecentReviews } from "@/src/lib/data";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sinceParam = searchParams.get("since");
  let lastSent = sinceParam && !Number.isNaN(Date.parse(sinceParam)) ? new Date(sinceParam) : new Date(Date.now() - 60_000);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      send("ready", { ok: true });

      const poll = setInterval(async () => {
        try {
          const feed = await getRecentReviews(20, lastSent);
          for (const review of feed) {
            send("review", review);
            const created = new Date(review.createdAt).getTime();
            if (created >= lastSent.getTime()) lastSent = new Date(created + 1);
          }
        } catch {
          // DB belum tersedia; diam sampai poll berikutnya.
        }
      }, 3000);

      const ping = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": ping\n\n"));
        } catch {
          /* noop */
        }
      }, 15_000);

      request.signal.addEventListener("abort", () => {
        clearInterval(poll);
        clearInterval(ping);
        try {
          controller.close();
        } catch {
          /* noop */
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
