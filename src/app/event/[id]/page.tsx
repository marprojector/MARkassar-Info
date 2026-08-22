import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import { getReviewsByEntity } from "@/src/lib/data";
import { getOSMEventById } from "@/src/lib/osm";
import Map from "@/src/components/Map";
import ReviewList from "@/src/components/ReviewList";
import ReviewForm from "@/src/components/ReviewForm";
import BackToHome from "@/src/components/BackToHome";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const event = await getOSMEventById(decodeURIComponent(id));
  if (!event) return { title: "Event tidak ditemukan" };
  return { title: event.title, description: event.summary || event.description.slice(0, 150) };
}

export default async function EventDetailPage({ params }: { params: Params }) {
  const { id } = await params;
  const eventId = decodeURIComponent(id);
  const event = await getOSMEventById(eventId);
  if (!event) notFound();

  const reviews = await getReviewsByEntity("event", eventId).catch(() => []);

  return (
    <div className="page-shell">
      <BackToHome />
      <article className="detail">
        <header className="detail-head">
          <p className="eyebrow">{event.category ? `Event • ${event.category}` : "Event"}</p>
          <h1>{event.title}</h1>
        </header>

        {event.image && (
          <div className="detail-media">
            <Image src={event.image} alt={event.title} fill sizes="(max-width: 900px) 100vw, 900px" className="detail-img" priority />
          </div>
        )}

        <div className="detail-grid">
          <div className="detail-main">
            <p className="detail-summary">{event.summary}</p>
            <p className="detail-desc">{event.description}</p>

            <section className="detail-reviews" aria-labelledby="review-heading">
              <h2 id="review-heading">Review pengunjung</h2>
              <ReviewList reviews={reviews} />
              <ReviewForm entityType="event" entityId={eventId} entityName={event.title} />
            </section>
          </div>

          <aside className="detail-side">
            {event.locationName && (
              <div className="detail-fact">
                <p className="entity-cat">Lokasi</p>
                <p>{event.locationName}{event.address ? ` — ${event.address}` : ""}</p>
              </div>
            )}
            {event.lat != null && event.lng != null && (
              <div className="detail-map">
                <p className="entity-cat">Lokasi</p>
                <Map
                  height={300}
                  markers={[{ id: event.id, lat: event.lat, lng: event.lng, title: event.title, href: `/event/${encodeURIComponent(event.id)}`, kind: "event" }]}
                />
              </div>
            )}
          </aside>
        </div>
      </article>
    </div>
  );
}
