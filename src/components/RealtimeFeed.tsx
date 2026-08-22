"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

type FeedReview = {
  id: number;
  entityType: "place" | "event";
  entityId: string;
  entityName: string;
  author: string;
  rating: number;
  body: string;
  createdAt: string;
};

function entityHref(review: FeedReview) {
  return review.entityType === "place" ? `/tempat/${encodeURIComponent(review.entityId)}` : "/event";
}

export default function RealtimeFeed({ limit = 8 }: { limit?: number }) {
  const [reviews, setReviews] = useState<FeedReview[]>([]);
  const [live, setLive] = useState(false);
  const seen = useRef<Set<number>>(new Set());
  const newestRef = useRef<string>("");

  useEffect(() => {
    let cancelled = false;
    let pollTimer: number | undefined;

    async function seed() {
      try {
        const res = await fetch(`/api/reviews?recent=1&limit=${limit}`);
        if (!res.ok) return;
        const data = (await res.json()) as { reviews: FeedReview[] };
        if (cancelled) return;
        setReviews(data.reviews);
        newestRef.current = data.reviews[0]?.createdAt ?? "";
        data.reviews.forEach((r) => seen.current.add(r.id));
      } catch {
        /* noop */
      }
    }

    async function poll() {
      try {
        const since = newestRef.current;
        const res = await fetch(`/api/reviews?recent=1&limit=${limit}${since ? `&since=${encodeURIComponent(since)}` : ""}`);
        if (!res.ok) return;
        const data = (await res.json()) as { reviews: FeedReview[] };
        const fresh = data.reviews.filter((r) => !seen.current.has(r.id));
        if (fresh.length) {
          fresh.forEach((r) => seen.current.add(r.id));
          newestRef.current = fresh[0]?.createdAt ?? newestRef.current;
          setReviews((prev) => [...fresh, ...prev].slice(0, limit));
        }
      } catch {
        /* noop */
      }
    }

    seed();

    let source: EventSource | null = null;
    try {
      source = new EventSource("/api/stream");
      source.addEventListener("ready", () => setLive(true));
      source.addEventListener("review", (e) => {
        try {
          const review = JSON.parse((e as MessageEvent).data) as FeedReview;
          if (seen.current.has(review.id)) return;
          seen.current.add(review.id);
          newestRef.current = review.createdAt;
          setReviews((prev) => [review, ...prev].slice(0, limit));
          setLive(true);
        } catch {
          /* noop */
        }
      });
      source.onerror = () => {
        setLive(false);
        source?.close();
        source = null;
        pollTimer = window.setInterval(poll, 15_000);
      };
    } catch {
      pollTimer = window.setInterval(poll, 15_000);
    }

    return () => {
      cancelled = true;
      source?.close();
      if (pollTimer) window.clearInterval(pollTimer);
    };
  }, [limit]);

  return (
    <section className="realtime" aria-labelledby="realtime-heading">
      <div className="section-heading section-heading-wide">
        <div>
          <p className="eyebrow">Review warga</p>
          <h2 id="realtime-heading">Apa kata mereka</h2>
        </div>
        <span className={live ? "live-pill live-pill--on" : "live-pill"}>{live ? "● Live" : "Memuat…"}</span>
      </div>
      {reviews.length === 0 ? (
        <p className="empty-state empty-state--sm">Belum ada review. Tulis ulasan di halaman tempat atau event.</p>
      ) : (
        <ul className="realtime-list">
          {reviews.map((review) => (
            <li key={review.id} className="realtime-item">
              <div className="realtime-top">
                <strong>{review.author}</strong>
                <span className="review-stars">{"★★★★★".slice(0, review.rating)}</span>
              </div>
              {review.body && <p>{review.body}</p>}
              <Link className="realtime-link" href={entityHref(review)}>
                {review.entityType === "place" ? "Tempat" : "Event"}: {review.entityName} <span aria-hidden="true">↗</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
