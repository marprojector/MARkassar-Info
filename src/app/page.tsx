import Link from "next/link";
import { getMakassarNews, type NewsItem } from "@/src/lib/news";
import { getOSMPlaces } from "@/src/lib/osm";
import LiveRefresh from "./live-refresh";
import PlaceCard from "@/src/components/PlaceCard";
import RealtimeFeed from "@/src/components/RealtimeFeed";

export const dynamic = "force-dynamic";

const latestStories = [
  { category: "Teknologi", title: "Era baru kecerdasan buatan dimulai dari ruang kerja kita", excerpt: "Bagaimana AI mengubah cara tim kecil membangun produk yang berdampak besar.", time: "12 menit lalu", image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=85" },
  { category: "Bisnis", title: "Startup lokal menemukan celah baru di ekonomi kreatif", excerpt: "Mereka memilih tumbuh lebih pelan, tetapi dekat dengan kebutuhan penggunanya.", time: "45 menit lalu", image: "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=900&q=85" },
  { category: "Gaya Hidup", title: "Ritual pagi yang membuat hari terasa lebih lapang", excerpt: "Lima kebiasaan sederhana untuk memulai hari tanpa terburu-buru.", time: "1 jam lalu", image: "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=900&q=85" },
];

type DisplayStory = {
  category: string;
  title: string;
  excerpt: string;
  time: string;
  image: string;
  link?: string;
  sourceUrl?: string;
};

const trendingStories = [
  { title: "Wisata & kuliner terbaik di Makassar", href: "/jelajah" },
  { title: "Event yang happening bulan ini", href: "/event" },
  { title: "Telusuri kota lewat peta lokasi", href: "/peta" },
  { title: "Berita terbaru dari ANTARA Makassar", href: "/berita" },
];

function formatPublishedAt(value?: string) {
  if (!value) return "Waktu publikasi tidak tersedia";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Waktu publikasi tidak tersedia";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default async function Home() {
  let liveStories: DisplayStory[] = latestStories;
  let isLive = false;
  let provider = "Dari meja redaksi";

  try {
    const news = await getMakassarNews(3);
    provider = news.provider;
    if (news.items.length > 0) {
      liveStories = news.items.map((story: NewsItem) => ({
        category: story.source,
        title: story.title,
        excerpt: story.description || "Berita terbaru dari Makassar dan Sulawesi Selatan.",
        time: formatPublishedAt(story.publishedAt),
        image: story.image || "/fallback-news.svg",
        link: story.link,
        sourceUrl: story.sourceUrl,
      }));
      isLive = news.live;
    }
  } catch {
    // Keep the editorial fallback visible when the RSS provider is unavailable.
  }

  let featuredPlaces: Awaited<ReturnType<typeof getOSMPlaces>> = [];
  try {
    featuredPlaces = (await getOSMPlaces()).slice(0, 3);
  } catch {
    featuredPlaces = [];
  }

  return (
    <div className="page-shell">
      <LiveRefresh />
      <section className="intro" aria-labelledby="page-title">
        <div>
          <p className="eyebrow">Makassar • {provider}</p>
          <h1 id="page-title">Cerita penting, <em>tanpa</em> kebisingan.</h1>
        </div>
        <p className="intro-copy">Berita lokal terbaru dengan sumber dan tautan artikel yang jelas.</p>
      </section>
      <section className="featured-grid" aria-label="Berita utama">
        <a className="featured-story" href={liveStories[0].link ?? "#cerita-utama"} target={liveStories[0].link ? "_blank" : undefined} rel={liveStories[0].link ? "noreferrer" : undefined}>
          <div className="story-image featured-image" style={{ backgroundImage: `url(${liveStories[0].image})` }} role="img" aria-label={liveStories[0].title}>
            <span className="image-badge">{liveStories[0].image === "/fallback-news.svg" ? "Ilustrasi" : "Foto sumber"}</span>
          </div>
          <div className="featured-content">
            <p className="story-category">{isLive ? "Makassar hari ini" : "Sorotan redaksi"} <span>•</span> {isLive ? "Live" : "Fallback"}</p>
            <h2>{liveStories[0].title}</h2>
            <p className="story-summary">{liveStories[0].excerpt}</p>
            <p className="story-source">Sumber: {liveStories[0].sourceUrl ? <span>{liveStories[0].category}</span> : "redaksi"}</p>
            <span className="read-story">Baca berita <span aria-hidden="true">→</span></span>
          </div>
        </a>
        <aside className="briefing" id="cerita-utama">
          <div className="section-heading">
            <p className="eyebrow">Ringkasan hari ini</p>
            <span className="live-dot">Live</span>
          </div>
          <p className="briefing-lead">Tiga hal yang perlu kamu tahu dari Makassar.</p>
          <ol>
            <li><span>01</span><p>Berita lokal terbaru dikurasi langsung dari sumber media terpercaya.</p></li>
            <li><span>02</span><p>Setiap judul terhubung ke artikel asli agar informasi mudah diverifikasi.</p></li>
            <li><span>03</span><p>Foto dan waktu publikasi mengikuti data dari sumber berita.</p></li>
          </ol>
          <Link className="text-link" href="/berita">Lihat berita terbaru <span aria-hidden="true">↗</span></Link>
        </aside>
      </section>

      {featuredPlaces.length > 0 && (
        <section className="content-section" id="jelajah" aria-labelledby="jelajah-heading">
          <div className="section-heading section-heading-wide">
            <div>
              <p className="eyebrow">Direktori lokal</p>
              <h2 id="jelajah-heading">Jelajah Makassar</h2>
            </div>
            <Link className="text-link" href="/jelajah">Lihat semua <span aria-hidden="true">↗</span></Link>
          </div>
          <div className="entity-grid" style={{ marginTop: 26 }}>
            {featuredPlaces.map((place) => (
              <PlaceCard key={place.id} place={place} />
            ))}
          </div>
        </section>
      )}

      <RealtimeFeed />

      <section className="content-section" id="terbaru" aria-labelledby="latest-heading">
        <div className="section-heading section-heading-wide">
          <div>
            <p className="eyebrow">{isLive ? "Live dari Makassar" : "Berita tersedia"}</p>
            <h2 id="latest-heading">Berita terbaru</h2>
          </div>
          <Link className="text-link" href="/api/news?limit=6" target="_blank">Lihat data <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="news-layout">
          <div className="story-list">
            {liveStories.map((story) => (
              <article className="story-card" key={story.title}>
                <div className="story-image" style={{ backgroundImage: `url(${story.image})` }} role="img" aria-label={story.title}>
                  <span className="image-badge">{story.image === "/fallback-news.svg" ? "Ilustrasi" : "Foto sumber"}</span>
                </div>
                <div className="story-card-content">
                  <p className="story-category">{story.category}</p>
                  <h3>{story.link ? <a href={story.link} target="_blank" rel="noreferrer">{story.title}</a> : <Link href="/berita">{story.title}</Link>}</h3>
                  <p className="story-summary">{story.excerpt}</p>
                  <p className="story-time">{story.time}</p>
                  <p className="story-source">Sumber: {story.sourceUrl ? <a href={story.sourceUrl} target="_blank" rel="noreferrer">{story.category}</a> : story.category}</p>
                </div>
              </article>
            ))}
          </div>
          <aside className="trending" id="terpopuler" aria-labelledby="trending-heading">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Paling dibaca</p>
                <h2 id="trending-heading">Paling populer</h2>
              </div>
              <span className="trending-mark">✳</span>
            </div>
            <ol>
              {trendingStories.map((story, index) => (
                <li key={story.href}>
                  <span>0{index + 1}</span>
                  <Link href={story.href}>{story.title}</Link>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </section>

      <section className="newsletter" id="newsletter">
        <div>
          <p className="eyebrow">Surat pagi</p>
          <h2>Mulai hari dengan<br /><em>perspektif yang lebih jernih.</em></h2>
        </div>
        <div className="newsletter-action">
          <p>Ringkasan terbaik kami, langsung ke inbox setiap pagi.</p>
          <Link className="button" href="mailto:halo@markassar.news">Daftar newsletter <span aria-hidden="true">↗</span></Link>
        </div>
      </section>
    </div>
  );
}
