import type { Metadata } from "next";
import { getOSMEvents, type EventItem } from "@/src/lib/osm";
import { getEventNews } from "@/src/lib/events-from-news";
import EventCard from "@/src/components/EventCard";
import BackToHome from "@/src/components/BackToHome";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Event Kota Makassar",
  description: "Agenda dan event terkini di Makassar dari OpenStreetMap dan berita lokal.",
};

export default async function EventPage() {
  let osmEvents: EventItem[] = [];
  let newsEvents: EventItem[] = [];
  let error = false;
  try {
    [osmEvents, newsEvents] = await Promise.all([getOSMEvents(), getEventNews(10)]);
  } catch {
    error = true;
  }

  const sortedNews = [...newsEvents].sort((a, b) => (a.startAt && b.startAt ? b.startAt.localeCompare(a.startAt) : 0));
  const events = [...sortedNews, ...osmEvents];

  return (
    <div className="page-shell">
      <BackToHome />
      <section className="intro intro--page" aria-labelledby="event-title">
        <div>
          <p className="eyebrow">Agenda kota • OSM + Berita</p>
          <h1 id="event-title">Event Makassar</h1>
        </div>
        <p className="intro-copy">Festival, pameran, dan kegiatan yang happening — diambil otomatis dari peta & berita.</p>
      </section>

      {error ? (
        <p className="empty-state">Gagal memuat event. Periksa koneksi lalu segarkan halaman.</p>
      ) : events.length === 0 ? (
        <p className="empty-state">Belum ada event yang terdeteksi untuk Makassar.</p>
      ) : (
        <div className="entity-grid">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
