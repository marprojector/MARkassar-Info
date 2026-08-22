import { formatDate } from "@/src/lib/format";
import type { Review } from "@/src/lib/db/schema";

function Stars({ rating }: { rating: number }) {
  return (
    <span className="review-stars" aria-label={`Rating ${rating} dari 5`}>
      {"★★★★★".slice(0, rating)}
      {"☆☆☆☆☆".slice(0, 5 - rating)}
    </span>
  );
}

export default function ReviewList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) {
    return <p className="empty-state empty-state--sm">Belum ada review. Jadilah yang pertama memberi ulasan.</p>;
  }
  return (
    <ul className="review-list">
      {reviews.map((review) => (
        <li className="review-item" key={review.id}>
          <div className="review-head">
            <strong>{review.author}</strong>
            <Stars rating={review.rating} />
          </div>
          {review.body && <p className="review-body">{review.body}</p>}
          <p className="review-date">{formatDate(review.createdAt)}</p>
        </li>
      ))}
    </ul>
  );
}
