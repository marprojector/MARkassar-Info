import type { Metadata } from "next";
import Link from "next/link";
import { getOSMPlaces } from "@/src/lib/osm";
import PlaceCard from "@/src/components/PlaceCard";
import BackToHome from "@/src/components/BackToHome";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Jelajah Wisata & Kuliner",
  description: "Direktori wisata dan kuliner khas Makassar dari OpenStreetMap, diperbarui otomatis.",
};

type SearchParams = Promise<{ t?: string }>;

export default async function JelajahPage({ searchParams }: { searchParams: SearchParams }) {
  const { t } = await searchParams;
  const filter = t === "wisata" || t === "kuliner" ? t : undefined;

  let places: Awaited<ReturnType<typeof getOSMPlaces>> = [];
  let error = false;
  try {
    places = await getOSMPlaces(filter);
  } catch {
    error = true;
  }

  const tabs = [
    { key: "semua", label: "Semua", href: "/jelajah" },
    { key: "wisata", label: "Wisata", href: "/jelajah?t=wisata" },
    { key: "kuliner", label: "Kuliner", href: "/jelajah?t=kuliner" },
  ];

  return (
    <div className="page-shell">
      <BackToHome />
      <section className="intro intro--page" aria-labelledby="jelajah-title">
        <div>
          <p className="eyebrow">Direktori lokal • OpenStreetMap</p>
          <h1 id="jelajah-title">Jelajah Makassar</h1>
        </div>
        <p className="intro-copy">Tempat nongkrong, wisata, dan rasa khas yang layak dikunjungi — diambil otomatis dari peta.</p>
      </section>

      <nav className="filter-tabs" aria-label="Filter kategori">
        {tabs.map((tab) => {
          const active = (tab.key === "semua" && !filter) || tab.key === filter;
          return (
            <Link key={tab.key} href={tab.href} className={active ? "filter-tab filter-tab--active" : "filter-tab"}>
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {error ? (
        <p className="empty-state">Gagal memuat peta. Periksa koneksi ke OpenStreetMap lalu segarkan halaman.</p>
      ) : places.length === 0 ? (
        <p className="empty-state">Belum ada tempat di kategori ini untuk area Makassar.</p>
      ) : (
        <div className="entity-grid">
          {places.map((place) => (
            <PlaceCard key={place.id} place={place} />
          ))}
        </div>
      )}
    </div>
  );
}
