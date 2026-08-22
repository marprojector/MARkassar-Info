import { XMLParser } from "fast-xml-parser";
import { fallbackPlaces, fallbackEvents } from "./fallback-places";

const MAKASSAR_MAP_BBOX = "119.41,-5.145,119.43,-5.13";
const OSM_MAP_URL = "https://www.openstreetmap.org/api/0.6/map";
const OSM_ELEMENT_URL = "https://www.openstreetmap.org/api/0.6";

const MAKASSAR_BBOX = [-5.18, 119.38, -5.05, 119.46] as const;
const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

const CACHE_TTL = 30 * 60 * 1000;
let cache: { at: number; elements: OSMElement[] } | null = null;

function buildQuery(): string {
  const [s, w, n, e] = MAKASSAR_BBOX;
  const bbox = `(${s},${w},${n},${e})`;
  return `[out:json][timeout:25];
(
  node["tourism"]${bbox};
  way["tourism"~"^(attraction|museum|viewpoint|artwork|gallery|zoo|aquarium|theme_park)$"]${bbox};
  node["historic"]${bbox};
  way["historic"]${bbox};
  node["leisure"~"^(park|garden|nature_reserve|pitch|sports_centre|playground)$"]${bbox};
  node["natural"]${bbox};
  node["amenity"~"^(restaurant|cafe|fast_food|food_court|bar|pub|ice_cream)$"]${bbox};
  node["event"]${bbox};
  node["amenity"="events_venue"]${bbox};
  node["club"]${bbox};
);
out center 400;`;
}

async function queryOverpass(): Promise<OSMElement[]> {
  const body = `data=${encodeURIComponent(buildQuery())}`;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body,
        cache: "no-store",
      });
      if (!res.ok) continue;
      const json = (await res.json()) as { elements?: Array<Record<string, unknown>> };
      if (!Array.isArray(json.elements)) continue;
      const out: OSMElement[] = [];
      for (const el of json.elements) {
        const tags = (el.tags as Record<string, string>) ?? {};
        const center = el.center as { lat?: number; lon?: number } | undefined;
        const lat = (el.lat as number | undefined) ?? center?.lat;
        const lon = (el.lon as number | undefined) ?? center?.lon;
        if (lat == null || lon == null) continue;
        out.push({ type: el.type as OSMElement["type"], id: Number(el.id), lat, lon, tags });
      }
      return out;
    } catch {
      // coba endpoint berikutnya
    }
  }
  return [];
}

export type OSMPlace = {
  id: string;
  type: "wisata" | "kuliner";
  name: string;
  category: string;
  summary: string;
  description: string;
  address: string;
  lat: number;
  lng: number;
  image: string;
};

export type EventItem = {
  id: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  locationName: string;
  address: string;
  lat?: number;
  lng?: number;
  image: string;
  startAt?: string;
  sourceUrl?: string;
  source?: string;
  kind: "osm" | "news";
};

type OSMElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat: number;
  lon: number;
  tags: Record<string, string>;
  image?: string;
};

const wikidataImageCache = new Map<string, string | null>();

async function resolveWikidataImage(qid: string): Promise<string | null> {
  if (wikidataImageCache.has(qid)) return wikidataImageCache.get(qid) ?? null;
  let result: string | null = null;
  try {
    const res = await fetch(`https://www.wikidata.org/wiki/Special:EntityData/${qid}.json`, {
      cache: "no-store",
    });
    if (res.ok) {
      const json = (await res.json()) as {
        entities?: Record<string, { claims?: Record<string, Array<{ mainsnak?: { datavalue?: { value?: string } } }>> }>;
      };
      const p18 = json.entities?.[qid]?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
      if (p18) {
        result = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p18)}?width=800`;
      }
    }
  } catch {
    // abaikan
  }
  wikidataImageCache.set(qid, result);
  return result;
}

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });

function arr<T>(value: T | T[] | undefined): T[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function toTags(tag: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of arr(tag as Record<string, unknown>)) {
    const k = (t as Record<string, string>)["@_k"];
    const v = (t as Record<string, string>)["@_v"];
    if (k && v != null) out[k] = String(v);
  }
  return out;
}

function parseOSMXml(xml: string): OSMElement[] {
  const doc = parser.parse(xml) as { osm?: Record<string, unknown> };
  const osm = doc.osm;
  if (!osm) return [];

  const nodeCoords = new Map<string, { lat: number; lon: number }>();
  for (const n of arr(osm.node)) {
    const id = String((n as Record<string, string>)["@_id"]);
    nodeCoords.set(id, {
      lat: Number((n as Record<string, string>)["@_lat"]),
      lon: Number((n as Record<string, string>)["@_lon"]),
    });
  }

  const elements: OSMElement[] = [];
  for (const n of arr(osm.node)) {
    const tags = toTags((n as Record<string, unknown>).tag);
    if (!Object.keys(tags).length) continue;
    elements.push({
      type: "node",
      id: Number((n as Record<string, string>)["@_id"]),
      lat: Number((n as Record<string, string>)["@_lat"]),
      lon: Number((n as Record<string, string>)["@_lon"]),
      tags,
    });
  }

  for (const w of arr(osm.way)) {
    const tags = toTags((w as Record<string, unknown>).tag);
    if (!Object.keys(tags).length) continue;
    const refs = arr((w as Record<string, unknown>).nd).map(
      (nd) => String((nd as Record<string, string>)["@_ref"]),
    );
    const pts = refs
      .map((r) => nodeCoords.get(r))
      .filter((p): p is { lat: number; lon: number } => Boolean(p));
    if (!pts.length) continue;
    elements.push({
      type: "way",
      id: Number((w as Record<string, string>)["@_id"]),
      lat: pts.reduce((s, p) => s + p.lat, 0) / pts.length,
      lon: pts.reduce((s, p) => s + p.lon, 0) / pts.length,
      tags,
    });
  }

  return elements;
}

async function fetchText(url: string): Promise<string | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/xml" },
        cache: "no-store",
      });
      if (res.status === 429 || res.status >= 500) {
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
        continue;
      }
      if (!res.ok) return null;
      return await res.text();
    } catch {
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  return null;
}

let inflight: Promise<OSMElement[]> | null = null;

async function queryOSMMapApi(): Promise<OSMElement[]> {
  const xml = await fetchText(`${OSM_MAP_URL}?bbox=${MAKASSAR_MAP_BBOX}`);
  if (!xml) return [];
  return parseOSMXml(xml);
}

async function getElements(): Promise<OSMElement[]> {
  if (cache && Date.now() - cache.at < CACHE_TTL) return cache.elements;
  if (inflight) return inflight;
  inflight = (async () => {
    const over = await queryOverpass();
    const elements = over.length ? over : await queryOSMMapApi();
    await Promise.all(
      elements.map(async (el) => {
        const qid = el.tags.wikidata;
        if (qid) {
          const img = await resolveWikidataImage(qid);
          if (img) el.image = img;
        }
      }),
    );
    cache = { at: Date.now(), elements };
    return elements;
  })();
  try {
    return await inflight;
  } finally {
    inflight = null;
  }
}

async function getOSMElementById(type: string, rawId: string): Promise<OSMElement | null> {
  const wantedId = Number(rawId);
  const cached = await getElements();
  const fromCache = cached.find((e) => e.type === type && e.id === wantedId);
  if (fromCache) return fromCache;

  const isWay = type === "way";
  const url = isWay
    ? `${OSM_ELEMENT_URL}/way/${rawId}/full`
    : `${OSM_ELEMENT_URL}/${type}/${rawId}`;
  const xml = await fetchText(url);
  if (!xml) return null;
  try {
    const doc = parser.parse(xml) as { osm?: Record<string, unknown> };
    const osm = doc.osm;
    if (!osm) return null;

    if (isWay) {
      const nodeCoords = new Map<string, { lat: number; lon: number }>();
      for (const n of arr(osm.node)) {
        const id = String((n as Record<string, string>)["@_id"]);
        nodeCoords.set(id, {
          lat: Number((n as Record<string, string>)["@_lat"]),
          lon: Number((n as Record<string, string>)["@_lon"]),
        });
      }
      const w = arr(osm.way)[0];
      if (!w) return null;
      const tags = toTags((w as Record<string, unknown>).tag);
      const refs = arr((w as Record<string, unknown>).nd).map(
        (nd) => String((nd as Record<string, string>)["@_ref"]),
      );
      const pts = refs
        .map((r) => nodeCoords.get(r))
        .filter((p): p is { lat: number; lon: number } => Boolean(p));
      if (!pts.length) return null;
      return {
        type: "way",
        id: Number(rawId),
        lat: pts.reduce((s, p) => s + p.lat, 0) / pts.length,
        lon: pts.reduce((s, p) => s + p.lon, 0) / pts.length,
        tags,
      };
    }

    const n = arr(osm.node)[0] ?? arr(osm.relation)[0];
    if (!n) return null;
    const tags = toTags((n as Record<string, unknown>).tag);
    return {
      type: (type === "relation" ? "relation" : "node") as OSMElement["type"],
      id: Number(rawId),
      lat: Number((n as Record<string, string>)["@_lat"]),
      lon: Number((n as Record<string, string>)["@_lon"]),
      tags,
    };
  } catch {
    return null;
  }
}

function firstOf(tag: Record<string, string> | undefined, ...keys: string[]): string {
  if (!tag) return "";
  for (const key of keys) {
    if (tag[key]) return tag[key];
  }
  return "";
}

function buildAddress(tag: Record<string, string> | undefined): string {
  if (!tag) return "";
  const parts = [tag["addr:road"], tag["addr:suburb"] || tag["addr:district"], tag["addr:city"]].filter(Boolean);
  return parts.join(", ");
}

function classify(element: OSMElement): { kind: "wisata" | "kuliner" | "event"; category: string } | null {
  const t = element.tags ?? {};
  if (t.tourism && !["hotel", "guest_house", "hostel", "motel", "chalet", "apartment"].includes(t.tourism)) {
    return { kind: "wisata", category: labelize(t.tourism) };
  }
  if (t.historic) return { kind: "wisata", category: labelize(t.historic) };
  if (t.leisure && ["park", "garden", "nature_reserve", "pitch", "sports_centre", "playground", "water_park"].includes(t.leisure)) {
    return { kind: "wisata", category: labelize(t.leisure) };
  }
  if (t.natural) return { kind: "wisata", category: labelize(t.natural) };
  if (t.amenity && ["restaurant", "cafe", "fast_food", "food_court", "bar", "pub", "ice_cream"].includes(t.amenity)) {
    const cuisine = t.cuisine ? ` ${labelize(t.cuisine)}` : "";
    return { kind: "kuliner", category: labelize(t.amenity) + cuisine };
  }
  if (
    t.event ||
    t.amenity === "events_venue" ||
    t.club ||
    ["cinema", "theatre", "nightclub", "public_hall", "social_centre"].includes(t.amenity ?? "")
  ) {
    return {
      kind: "event",
      category: t.event
        ? labelize(t.event)
        : t.amenity === "events_venue"
          ? "Venue Event"
          : t.club
            ? "Klub"
            : labelize(t.amenity ?? "event"),
    };
  }
  return null;
}

function labelize(value: string): string {
  return value
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function toPlace(element: OSMElement, kind: "wisata" | "kuliner", category: string): OSMPlace | null {
  const tag = element.tags ?? {};
  const name = firstOf(tag, "name", "name:en", "official_name") || "Tanpa nama";
  return {
    id: `${element.type}/${element.id}`,
    type: kind,
    name,
    category,
    summary: tag.description || tag["description:en"] || "",
    description: tag.description || "",
    address: buildAddress(tag),
    lat: element.lat,
    lng: element.lon,
    image: element.image ?? "",
  };
}

function toEvent(element: OSMElement, category: string): EventItem | null {
  const tag = element.tags ?? {};
  const name = firstOf(tag, "name", "name:en", "event") || "Event";
  return {
    id: `${element.type}/${element.id}`,
    title: name,
    summary: tag.description || "",
    description: tag.description || "",
    category,
    locationName: tag["addr:suburb"] || tag["addr:city"] || "Makassar",
    address: buildAddress(tag),
    lat: element.lat,
    lng: element.lon,
    image: element.image ?? "",
    kind: "osm",
  };
}

export async function getOSMPlaces(filter?: "wisata" | "kuliner"): Promise<OSMPlace[]> {
  const elements = await getElements();
  const seen = new Set<string>();
  const live: OSMPlace[] = [];
  for (const element of elements) {
    const cls = classify(element);
    if (!cls || cls.kind === "event") continue;
    if (filter && cls.kind !== filter) continue;
    const place = toPlace(element, cls.kind, cls.category);
    if (!place) continue;
    if (seen.has(place.id)) continue;
    seen.add(place.id);
    live.push(place);
  }
  const base = filter ? fallbackPlaces.filter((p) => p.type === filter) : fallbackPlaces;
  const baseNames = new Set(base.map((p) => p.name.toLowerCase()));
  const merged = [...base];
  for (const place of live) {
    if (place.image && !baseNames.has(place.name.toLowerCase())) merged.push(place);
  }
  return merged;
}

export async function getOSMPlaceById(id: string): Promise<OSMPlace | null> {
  const [type, rawId] = id.split("/");
  if (type && rawId && /^\d+$/.test(rawId)) {
    const element = await getOSMElementById(type, rawId);
    if (element) {
      const cls = classify(element);
      if (cls && cls.kind !== "event") return toPlace(element, cls.kind, cls.category);
    }
  }
  return fallbackPlaces.find((p) => p.id === id) ?? null;
}

export async function getOSMEvents(): Promise<EventItem[]> {
  const elements = await getElements();
  const seen = new Set<string>();
  const live: EventItem[] = [];
  for (const element of elements) {
    const cls = classify(element);
    if (!cls || cls.kind !== "event") continue;
    const event = toEvent(element, cls.category);
    if (!event) continue;
    if (seen.has(event.id)) continue;
    seen.add(event.id);
    live.push(event);
  }
  const baseNames = new Set(fallbackEvents.map((e) => e.title.toLowerCase()));
  const merged = [...fallbackEvents];
  for (const event of live) {
    if (event.image && !baseNames.has(event.title.toLowerCase())) merged.push(event);
  }
  return merged;
}

export async function getOSMEventById(id: string): Promise<EventItem | null> {
  const [type, rawId] = id.split("/");
  if (type && rawId && /^\d+$/.test(rawId)) {
    const element = await getOSMElementById(type, rawId);
    if (element) {
      const cls = classify(element);
      if (cls && cls.kind === "event") return toEvent(element, cls.category);
    }
  }
  return fallbackEvents.find((e) => e.id === id) ?? null;
}
