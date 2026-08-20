import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "MARkassar Info | Berita Makassar Hari Ini",
  description: "Berita terbaru Makassar dan Sulawesi Selatan dengan sumber artikel yang jelas.",
  metadataBase: new URL("https://markassar-info.vercel.app"),
  openGraph: {
    title: "MARkassar Info | Berita Makassar Hari Ini",
    description: "Berita terbaru Makassar dan Sulawesi Selatan dengan sumber artikel yang jelas.",
    locale: "id_ID",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id" className="h-full antialiased">
      <body>
        <header className="header">
          <nav className="site-nav">
            <div className="logo">
              <Link href="/">MARkassar Info</Link>
            </div>
            <span className="nav-location"><span className="live-dot" aria-hidden="true" /> Makassar, Sulawesi Selatan</span>
            <div className="nav-links">
              <Link href="/">Beranda</Link>
              <Link href="#terbaru">Berita terbaru</Link>
              <Link href="#terpopuler">Paling dibaca</Link>
              <Link href="#tentang">Tentang</Link>
            </div>
            <details className="mobile-menu">
              <summary aria-label="Buka menu navigasi"><span aria-hidden="true">☰</span></summary>
              <div className="mobile-menu-panel">
                <Link href="/">Beranda</Link>
                <Link href="#terbaru">Berita terbaru</Link>
                <Link href="#terpopuler">Paling dibaca</Link>
                <Link href="#tentang">Tentang</Link>
              </div>
            </details>
            <Link className="nav-cta" href="#newsletter">Ikuti kami <span aria-hidden="true">↗</span></Link>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
