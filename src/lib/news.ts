import { XMLParser } from "fast-xml-parser";

export type NewsItem = {
  title: string;
  description: string;
  link: string;
  source: string;
  sourceUrl?: string;
  publishedAt?: string;
  image?: string;
};

export type NewsFeed = {
  items: NewsItem[];
  provider: "GNews" | "ANTARA Makassar" | "Google News RSS";
  live: boolean;
  updatedAt: string;
};

const GNEWS_URL = "https://gnews.io/api/v4/search";
const ANTARA_URL = "https://makassar.antaranews.com/rss/terkini.xml";
const RSS_URL = "https://news.google.com/rss/search";
const fallbackImage = "/fallback-news.svg";
const xmlParser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", isArray: (name) => name === "item" });

function asString(value: unknown) { return typeof value === "string" ? value.trim() : ""; }

function cleanText(value: unknown) {
  const text = typeof value === "object" && value !== null && "#text" in value ? (value as { "#text": unknown })["#text"] : value;
  return asString(text).replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").trim();
}

function validUrl(value: unknown) {
  const url = asString(value);
  if (!url) return undefined;
  try { const parsed = new URL(url); return parsed.protocol === "https:" ? parsed.toString() : undefined; } catch { return undefined; }
}

function validArticleImage(value: unknown) {
  const image = validUrl(value);
  if (!image) return undefined;

  const hostname = new URL(image).hostname;
  return hostname.endsWith("googleusercontent.com") || hostname === "google.com" || hostname.endsWith("gstatic.com")
    ? undefined
    : image;
}

function validDate(value: unknown) {
  const date = asString(value);
  return date && !Number.isNaN(Date.parse(date)) ? date : undefined;
}

function dedupe(items: NewsItem[]) { return items.filter((item, index, all) => all.findIndex((candidate) => candidate.link === item.link) === index); }

async function fetchWithTimeout(url: URL | string, init?: RequestInit, timeoutMs = 8000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try { return await fetch(url, { ...init, signal: controller.signal }); } finally { clearTimeout(timeout); }
}

function readMetaImage(html: string) {
  const match = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["'][^>]*>/i)
    ?? html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*>/i);
  return validArticleImage(match?.[1]?.replace(/&amp;/g, "&"));
}

function readRssImage(item: Record<string, unknown>) {
  const enclosure = item.enclosure as Record<string, unknown> | undefined;
  const enclosureImage = validArticleImage(enclosure?.["@_url"]);
  if (enclosureImage) return enclosureImage;

  const description = cleanText(item.description);
  const match = asString(item.description).match(/<img[^>]+src=["']([^"']+)["']/i);
  return validArticleImage(match?.[1]) || enclosureImage || (description ? undefined : undefined);
}

async function enrichWithPublisherImage(item: NewsItem): Promise<NewsItem> {
  try {
    const response = await fetchWithTimeout(item.link, {
      headers: { Accept: "text/html", "User-Agent": "MARkassar-Info/1.0" },
      redirect: "follow",
    }, 4500);
    if (!response.ok) return item;
    const html = (await response.text()).slice(0, 1_000_000);
    const image = readMetaImage(html);
    const canonicalLink = validUrl(response.url);
    return { ...item, image: image || item.image, link: canonicalLink && !response.url.includes("news.google.com") ? canonicalLink : item.link };
  } catch {
    return item;
  }
}

async function getGNews(limit: number): Promise<NewsItem[]> {
  const apiKey = process.env.GNEWS_API_KEY;
  if (!apiKey) return [];
  const url = new URL(GNEWS_URL);
  url.searchParams.set("q", "Makassar OR Sulawesi Selatan");
  url.searchParams.set("lang", "id");
  url.searchParams.set("country", "id");
  url.searchParams.set("max", String(limit));
  url.searchParams.set("apikey", apiKey);
  const response = await fetchWithTimeout(url, { next: { revalidate: 300 } });
  if (!response.ok) throw new Error(`GNews returned ${response.status}`);
  const payload = await response.json() as { articles?: Array<{ title?: string; description?: string; url?: string; image?: string; publishedAt?: string; source?: { name?: string; url?: string } }> };
  return (payload.articles ?? []).flatMap((article) => {
    const link = validUrl(article.url);
    if (!link || !asString(article.title)) return [];
    return [{ title: asString(article.title), description: asString(article.description) || "Berita terbaru dari Makassar dan Sulawesi Selatan.", link, source: asString(article.source?.name) || "GNews", sourceUrl: validUrl(article.source?.url), publishedAt: validDate(article.publishedAt), image: validArticleImage(article.image) || fallbackImage }];
  });
}

async function getRssNews(limit: number): Promise<NewsItem[]> {
  const url = new URL(RSS_URL);
  url.searchParams.set("q", "Makassar OR Sulawesi Selatan");
  url.searchParams.set("hl", "id");
  url.searchParams.set("gl", "ID");
  url.searchParams.set("ceid", "ID:id");
  const response = await fetchWithTimeout(url, { next: { revalidate: 300 } });
  if (!response.ok) throw new Error(`Google News RSS returned ${response.status}`);
  const parsed = xmlParser.parse(await response.text()) as { rss?: { channel?: { item?: Record<string, unknown>[] } } };
  const items = parsed.rss?.channel?.item ?? [];
  const parsedItems = items.slice(0, limit).flatMap((item) => {
    const link = validUrl(item.link);
    const title = cleanText(item.title);
    if (!link || !title) return [];
    const source = item.source as Record<string, unknown> | undefined;
    return [{ title, description: cleanText(item.description) || "Berita terbaru dari Makassar dan Sulawesi Selatan.", link, source: cleanText(source) || "Google News", sourceUrl: validUrl(source?.["@_url"]), publishedAt: validDate(item.pubDate), image: fallbackImage }];
  });
  return Promise.all(parsedItems.map(enrichWithPublisherImage));
}

async function getAntaraNews(limit: number): Promise<NewsItem[]> {
  const response = await fetchWithTimeout(ANTARA_URL, { next: { revalidate: 300 } });
  if (!response.ok) throw new Error(`ANTARA RSS returned ${response.status}`);
  const parsed = xmlParser.parse(await response.text()) as { rss?: { channel?: { item?: Record<string, unknown>[] } } };
  const items = parsed.rss?.channel?.item ?? [];

  return items.slice(0, limit).flatMap((item) => {
    const link = validUrl(item.link);
    const title = cleanText(item.title);
    if (!link || !title) return [];
    return [{
      title,
      description: cleanText(item.description) || "Berita terbaru dari Makassar dan Sulawesi Selatan.",
      link,
      source: "ANTARA News Makassar",
      sourceUrl: "https://makassar.antaranews.com/",
      publishedAt: validDate(item.pubDate),
      image: readRssImage(item) || fallbackImage,
    }];
  });
}

export async function getMakassarNews(limit = 6): Promise<NewsFeed> {
  const safeLimit = Math.min(Math.max(Math.floor(limit), 1), 20);
  try {
    const items = dedupe(await getGNews(safeLimit));
    if (items.length > 0) return { items, provider: "GNews", live: true, updatedAt: new Date().toISOString() };
  } catch (error) { console.error("GNews fetch failed", error); }
  try {
    const items = dedupe(await getAntaraNews(safeLimit));
    if (items.length > 0) return { items, provider: "ANTARA Makassar", live: true, updatedAt: new Date().toISOString() };
  } catch (error) { console.error("ANTARA RSS fetch failed", error); }
  try {
    const items = dedupe(await getRssNews(safeLimit));
    return { items, provider: "Google News RSS", live: items.length > 0, updatedAt: new Date().toISOString() };
  } catch (error) { console.error("Google News RSS fetch failed", error); return { items: [], provider: "Google News RSS", live: false, updatedAt: new Date().toISOString() }; }
}
