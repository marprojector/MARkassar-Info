import type { Metadata } from "next";
import { getMakassarNews } from "@/src/lib/news";
import BackToHome from "@/src/components/BackToHome";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Berita Makassar",
  description: "Berita terbaru Makassar dan Sulawesi Selatan dari berbagai sumber terpercaya.",
};

export default async function BeritaPage() {
  const news = await getMakassarNews(12);

  return (
    <div className="page-shell">
      <BackToHome />
      <section className="intro intro--page" aria-labelledby="berita-title">
        <div>
          <p className="eyebrow">Makassar • {news.provider}</p>
          <h1 id="berita-title">Berita terbaru</h1>
        </div>
        <p className="intro-copy">
          Diperbarui otomatis setiap lima menit dari GNews, ANTARA Makassar, dan Google News.
        </p>
      </section>

      {news.items.length === 0 ? (
        <p className="empty-state">Berita sedang tidak dapat diambil. Coba segarkan halaman kembali.</p>
      ) : (
        <div className="news-grid">
          {news.items.map((item) => (
            <article className="news-tile" key={item.link}>
              <a
                className="news-tile-media"
                href={item.link}
                target="_blank"
                rel="noreferrer"
                style={{ backgroundImage: `url(${item.image || "/fallback-news.svg"})` }}
                role="img"
                aria-label={item.title}
              >
                <span className="image-badge">{item.image ? "Foto sumber" : "Ilustrasi"}</span>
              </a>
              <div className="news-tile-body">
                <p className="entity-cat">{item.source}</p>
                <h2>
                  <a href={item.link} target="_blank" rel="noreferrer">
                    {item.title}
                  </a>
                </h2>
                <p className="story-summary">{item.description}</p>
                <p className="story-time">{item.publishedAt ? new Date(item.publishedAt).toLocaleString("id-ID") : ""}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
