import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/src/lib/format";
import type { EventItem } from "@/src/lib/osm";

export default function EventCard({ event }: { event: EventItem }) {
  const internal = event.kind === "osm";
  const href = internal ? `/event/${encodeURIComponent(event.id)}` : event.sourceUrl ?? "#";
  const summary = event.summary || event.description.slice(0, 120);
  const when = event.startAt ? formatDate(event.startAt) : "";

  const media = event.image ? (
    <Image src={event.image} alt={event.title} fill sizes="(max-width: 600px) 100vw, 360px" className="entity-img" />
  ) : (
    <span className="entity-media-fallback">Event</span>
  );

  return (
    <article className="entity-card">
      {internal ? (
        <Link href={href} className="entity-media" aria-label={event.title}>
          {media}
          <span className="entity-tag">Event</span>
        </Link>
      ) : (
        <a href={href} target="_blank" rel="noreferrer" className="entity-media" aria-label={event.title}>
          {media}
          <span className="entity-tag">Event</span>
        </a>
      )}
      <div className="entity-body">
        {event.category && <p className="entity-cat">{event.category}</p>}
        <h3>
          {internal ? (
            <Link href={href}>{event.title}</Link>
          ) : (
            <a href={href} target="_blank" rel="noreferrer">{event.title}</a>
          )}
        </h3>
        <p className="entity-summary">{summary}</p>
        {when && <p className="entity-when">{when}</p>}
      </div>
    </article>
  );
}
