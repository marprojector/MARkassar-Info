import type { Metadata } from "next";
import Link from "next/link";
import { getOSMMapData, type EventItem } from "@/src/lib/osm";
import { getEventNews } from "@/src/lib/events-from-news";
import Map, { type MapMarker } from "@/src/components/Map";
import BackToHome from "@/src/components/BackToHome";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Peta Lokasi Makassar",
  description: "Peta wisata, kuliner, dan event di Makassar dari OpenStreetMap.",
};

export default async function PetaPage() {
  let mapData: Awaited<ReturnType<typeof getOSMMapData>> = { places: [], events: [] };
  let newsEvents: EventItem[] = [];
  let error = false;
  try {
    [mapData, newsEvents] = await Promise.all([getOSMMapData(), getEventNews(10)]);
  } catch {
    error = true;
  }

  const places = mapData.places;
  const osmEvents = mapData.events;
  const allEvents = [...osmEvents, ...newsEvents];

  const markers: MapMarker[] = [
    ...places
      .filter((p) => p.lat != null && p.lng != null)
      .map<MapMarker>((p) => ({
        id: p.id,
        lat: p.lat,
        lng: p.lng,
        title: p.name,
        href: `/tempat/${encodeURIComponent(p.id)}`,
        kind: p.type,
      })),
    ...osmEvents
      .filter((e) => e.lat != null && e.lng != null)
      .map<MapMarker>((e) => ({
        id: e.id,
        lat: e.lat as number,
        lng: e.lng as number,
        title: e.title,
        href: `/event/${encodeURIComponent(e.id)}`,
        kind: "event",
      })),
  ];

  return (
    <div className="page-shell">
      <BackToHome />
      <section className="intro intro--page" aria-labelledby="peta-title">
        <div>
          <p className="eyebrow">Peta interaktif • OpenStreetMap</p>
          <h1 id="peta-title">Peta Makassar</h1>
        </div>
        <p className="intro-copy">Semua wisata, kuliner, dan event dalam satu peta. Klik penanda untuk detail.</p>
      </section>

      {error ? (
        <p className="empty-state">Peta belum tersedia. Periksa koneksi ke OpenStreetMap.</p>
      ) : (
        <div className="peta-layout">
          <div className="peta-canvas-wrap">
            <Map markers={markers} height={560} />
          </div>
          <aside className="peta-list" aria-label="Daftar lokasi">
            <p className="entity-cat">Wisata & Kuliner ({places.length})</p>
            <ul>
              {places.map((p) => (
                <li key={p.id}>
                  <Link href={`/tempat/${encodeURIComponent(p.id)}`}>
                    <span className={`dot dot--${p.type}`} aria-hidden="true" />
                    {p.name}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="entity-cat">Event ({allEvents.length})</p>
            <ul>
              {allEvents.map((e) => (
                <li key={e.id}>
                  {e.kind === "osm" ? (
                    <Link href={`/event/${encodeURIComponent(e.id)}`}>
                      <span className="dot dot--event" aria-hidden="true" /> {e.title}
                    </Link>
                  ) : (
                    <a href={e.sourceUrl} target="_blank" rel="noreferrer">
                      <span className="dot dot--event" aria-hidden="true" /> {e.title} ↗
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
}
