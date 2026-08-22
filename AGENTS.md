<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# MARkassar Info

Portal berita & direktori gaya hidup lokal Makassar dan Sulawesi Selatan. Konten wisata, kuliner, dan event **diambil otomatis & realtime** (bukan diurus manual): dari OpenStreetMap (Overpass API) untuk wisata/kuliner & venue event, ditambah event yang disaring dari pipeline berita. Review pengguna disimpan di Postgres dan tampil langsung (tanpa moderasi admin).

## Tech stack

- **Next.js 16** (App Router), React 19, TypeScript (strict), Tailwind v4, ESLint 9 (flat config `eslint.config.mjs`).
- **Postgres** + **Drizzle ORM** (`postgres` driver) — hanya untuk tabel `reviews`.
- **OpenStreetMap Overpass API** untuk wisata/kuliner/event (fetch + cache `revalidate` 1 jam, tanpa API key). Lihat `src/lib/osm.ts`.
- **Leaflet** + OpenStreetMap untuk peta (`src/components/Map.tsx`, plain `leaflet` di client component).
- **Zod** untuk validasi input route handler di `src/lib/validation.ts`.
- Berita diambil server-side dari GNews API, RSS ANTARA Makassar, dan fallback Google News RSS (`src/lib/news.ts`).

## Perintah

```bash
npm run dev        # jalankan lokal
npm run build      # build produksi
npm run start      # serve build
npm run lint       # eslint
npx tsc --noEmit   # type-check
npm run db:generate  # generate migrasi dari schema (offline)
npm run db:migrate   # jalankan migrasi ke Postgres (buat tabel reviews)
```

## Setup lokal

1. `cp .env.example .env.local` lalu isi `DATABASE_URL` (untuk review) & opsional `GNEWS_API_KEY`.
2. Postgres lokal: `docker compose up -d` (lihat `docker-compose.yml`), `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/markassar`.
3. `npm run db:generate && npm run db:migrate`.
4. Jalankan `npm run dev`, buka <http://localhost:3000>. Konten wisata/kuliner/event langsung muncul dari OpenStreetMap — tidak perlu seed manual.

## Konvensi penting

- **Path alias**: `@/*` → `./*` (tsconfig). Impor pakai `@/src/...`.
- **Next.js 16 warnings** (baca `node_modules/next/dist/docs/`):
  - `middleware` sudah **deprecated → `proxy.ts`** (export `proxy`). Tidak dipakai di project ini (tidak ada admin).
  - `params`/`searchParams` di page adalah **`Promise`** (harus `await`).
  - `cookies()`/`headers()` **async** (harus `await`).
  - Gunakan `next/font/google` (bukan `@import` CSS) untuk font.
- **Rahasia & env**: `GNEWS_API_KEY`, `DATABASE_URL` hanya di server. Jangan commit `.env*` (kecuali `.env.example`), jangan taruh key/source di komponen client.
- **Berita**: urutan fallback — GNews → ANTARA Makassar → Google News RSS; cache 5 menit. API publik `GET /api/news?limit=6`.
- **Sumber konten**: wisata/kuliner/event dari OSM Overpass (`src/lib/osm.ts`), event juga disaring dari berita (`src/lib/events-from-news.ts`). Hasil di-cache 1 jam via `next: { revalidate: 3600 }`.
- **Review**: `POST /api/reviews` langsung publik (auto-approve). Disimpan di `reviews` dengan `entityId` teks (id OSM `node/123` atau `news:<hash>`). Live feed via SSE `GET /api/stream` + polling fallback (`src/components/RealtimeFeed.tsx`).
- **Gambar**: OSM tidak menyediakan foto → pakai fallback lokal (teks). Berita/event dari berita pakai `image` sumber bila ada; `next.config.ts` `remotePatterns` untuk `*.gnews.io` & `images.unsplash.com`. Jangan klaim foto bukan milik artikel.
- **Bahasa**: UI & teks konten menggunakan Bahasa Indonesia.
- **Komentar kode**: hindari menambahkan komentar kecuali diminta.

## Struktur utama

- `src/app/layout.tsx` — root layout, font, metadata, nav.
- `src/app/page.tsx` — beranda (berita + sorotan OSM + live review).
- `src/app/berita`, `src/app/jelajah`, `src/app/tempat/[id]`, `src/app/event`, `src/app/peta` — fitur publik.
- `src/app/api/news`, `src/app/api/reviews`, `src/app/api/stream` — route handlers.
- `src/lib/osm.ts` — sumber realtime OpenStreetMap.
- `src/lib/news.ts` — pipeline berita server-side.
- `src/lib/events-from-news.ts` — event turunan dari berita.
- `src/lib/{data,db,validation,format}.ts` — akses review, schema, validasi, format.
