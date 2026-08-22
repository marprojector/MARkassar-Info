import type { Metadata, Viewport } from "next";
import { DM_Mono, Newsreader, Space_Grotesk } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://markassar-info.vercel.app"),
  title: {
    default: "MARkassar Info | Berita & Gaya Hidup Makassar",
    template: "%s | MARkassar Info",
  },
  description:
    "Portal lokal Makassar dan Sulawesi Selatan: berita realtime, direktori wisata & kuliner, event kota, peta lokasi, dan review pengguna.",
  applicationName: "MARkassar Info",
  keywords: ["Makassar", "Sulawesi Selatan", "berita", "wisata", "kuliner", "event", "review"],
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "MARkassar Info",
    title: "MARkassar Info | Berita & Gaya Hidup Makassar",
    description:
      "Berita realtime, direktori wisata & kuliner, event kota, peta lokasi, dan review pengguna Makassar.",
  },
  twitter: {
    card: "summary_large_image",
    title: "MARkassar Info | Berita & Gaya Hidup Makassar",
    description:
      "Berita realtime, direktori wisata & kuliner, event kota, peta lokasi, dan review pengguna Makassar.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#f5f4ef",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id" className={`${spaceGrotesk.variable} ${newsreader.variable} ${dmMono.variable} h-full antialiased`}>
      <body>
        <header className="header">
          <nav className="site-nav" aria-label="Navigasi utama">
            <div className="logo">
              <Link href="/">MARkassar Info</Link>
            </div>
            <span className="nav-location">
              <span className="live-dot" aria-hidden="true" /> Makassar, Sulawesi Selatan
            </span>
            <div className="nav-links">
              <Link href="/">Beranda</Link>
              <Link href="/berita">Berita</Link>
              <Link href="/jelajah">Jelajah</Link>
              <Link href="/event">Event</Link>
              <Link href="/peta">Peta</Link>
            </div>
            <details className="mobile-menu">
              <summary aria-label="Buka menu navigasi">
                <span aria-hidden="true">☰</span>
              </summary>
              <div className="mobile-menu-panel">
                <Link href="/">Beranda</Link>
                <Link href="/berita">Berita</Link>
                <Link href="/jelajah">Jelajah</Link>
                <Link href="/event">Event</Link>
                <Link href="/peta">Peta</Link>
              </div>
            </details>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="footer" id="tentang">
          <div className="footer-brand">
            <strong>MARkassar Info</strong>
            <p>Berita lokal, perspektif yang dekat.</p>
          </div>
          <div className="footer-links">
            <Link href="/berita">Berita terbaru</Link>
            <Link href="/jelajah">Wisata & Kuliner</Link>
            <Link href="/event">Event kota</Link>
            <Link href="https://makassar.antaranews.com/" target="_blank" rel="noreferrer">
              Sumber ANTARA
            </Link>
          </div>
          <div className="footer-meta">
            <span>© {new Date().getFullYear()} MARkassar Info</span>
            <span>Data diperbarui realtime</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
