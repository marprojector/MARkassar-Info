import { getMakassarNews } from "./news";
import type { EventItem } from "./osm";

const EVENT_KEYWORDS = [
  "festival", "pameran", "seminar", "lomba", "workshop", "pelatihan", "konferensi",
  "roadshow", "launching", "peluncuran", "konser", "pertunjukan", "bazaar", "pasar",
  "expo", "gathering", "meetup", "talkshow", "webinar", "pawai", "peringatan", "haul",
  "event", "agenda", "jadwal", "fest", "expo", "fair",
];

function hash(input: string): string {
  let h = 5381;
  for (let i = 0; i < input.length; i++) h = (h * 33) ^ input.charCodeAt(i);
  return (h >>> 0).toString(36);
}

function looksLikeEvent(text: string): boolean {
  const lower = text.toLowerCase();
  return EVENT_KEYWORDS.some((k) => {
    const re = new RegExp(`(^|[^a-z])${k}([^a-z]|$)`, "i");
    return re.test(lower);
  });
}

export async function getEventNews(limit = 8): Promise<EventItem[]> {
  const news = await getMakassarNews(20);
  const events: EventItem[] = [];
  for (const item of news.items) {
    const haystack = `${item.title} ${item.description}`;
    if (!looksLikeEvent(haystack)) continue;
    events.push({
      id: `news:${hash(item.link)}`,
      title: item.title,
      summary: item.description || "Kegiatan terkait Makassar dari berita terkini.",
      description: item.description || "",
      category: "Dari berita",
      locationName: "",
      address: "",
      image: item.image || "",
      startAt: item.publishedAt,
      sourceUrl: item.link,
      source: item.source,
      kind: "news",
    });
    if (events.length >= limit) break;
  }
  return events;
}
