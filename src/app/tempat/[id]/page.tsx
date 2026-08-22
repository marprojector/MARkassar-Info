import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import { getReviewsByEntity } from "@/src/lib/data";
import { getOSMPlaceById } from "@/src/lib/osm";
import Map from "@/src/components/Map";
import ReviewList from "@/src/components/ReviewList";
import ReviewForm from "@/src/components/ReviewForm";
import BackToHome from "@/src/components/BackToHome";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const place = await getOSMPlaceById(decodeURIComponent(id));
  if (!place) return { title: "Tempat tidak ditemukan" };
  return { title: place.name, description: place.summary || place.description.slice(0, 150) };
}

export default async function PlaceDetailPage({ params }: { params: Params }) {
  const { id } = await params;
  const placeId = decodeURIComponent(id);
  const place = await getOSMPlaceById(placeId);
  if (!place) notFound();

  const reviews = await getReviewsByEntity("place", placeId).catch(() => []);

  return (
    <div className="page-shell">
      <BackToHome />
      <article className="detail">
        <header className="detail-head">
          <p className="eyebrow">{place.type === "kuliner" ? "Kuliner" : "Wisata"}{place.category ? ` • ${place.category}` : ""}</p>
          <h1>{place.name}</h1>
        </header>

        {place.image ? (
          <div className="detail-media">
            <Image src={place.image} alt={place.name} fill sizes="(max-width: 900px) 100vw, 900px" className="detail-img" priority />
          </div>
        ) : (
          <div className="detail-media detail-media--fallback">
            <span>{place.type === "kuliner" ? "Kuliner" : "Wisata"} Makassar</span>
          </div>
        )}

        <div className="detail-grid">
          <div className="detail-main">
            <p className="detail-summary">{place.summary}</p>
            <p className="detail-desc">{place.description}</p>

            <section className="detail-reviews" aria-labelledby="review-heading">
              <h2 id="review-heading">Review pengunjung</h2>
              <ReviewList reviews={reviews} />
              <ReviewForm entityType="place" entityId={placeId} entityName={place.name} />
            </section>
          </div>

          <aside className="detail-side">
            {place.address && (
              <div className="detail-fact">
                <p className="entity-cat">Alamat</p>
                <p>{place.address}</p>
              </div>
            )}
            {place.lat != null && place.lng != null && (
              <div className="detail-map">
                <p className="entity-cat">Lokasi</p>
                <Map
                  height={300}
                  markers={[{ id: place.id, lat: place.lat, lng: place.lng, title: place.name, href: `/tempat/${encodeURIComponent(place.id)}`, kind: place.type }]}
                />
              </div>
            )}
            <p className="detail-updated">Sumber: OpenStreetMap</p>
          </aside>
        </div>
      </article>
    </div>
  );
}
