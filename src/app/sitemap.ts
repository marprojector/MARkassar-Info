import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://markassar-info.vercel.app";
  return ["", "/berita", "/jelajah", "/event", "/peta"].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
  }));
}
