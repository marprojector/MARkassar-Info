<img width="1710" height="991" alt="Screenshot 2026-08-26 at 01 46 06" src="https://github.com/user-attachments/assets/0075e41b-4d90-44b9-a415-3f225f7cdf27" />

# MARkassar Info https://markassar-info.vercel.app/


Portal berita & direktori gaya hidup lokal Makassar dan Sulawesi Selatan. Konten wisata, kuliner, dan event **diambil otomatis & realtime** — dari OpenStreetMap untuk wisata/kuliner & venue event, ditambah event yang disaring dari pipeline berita. Review pengguna tampil langsung (tanpa moderasi admin).

## Fitur

- **Berita lokal realtime** — dari GNews API, RSS ANTARA Makassar, dan fallback Google News RSS; cache 5 menit, auto-refresh.
- **Jelajah** — direktori wisata & kuliner yang **diambil otomatis dari OpenStreetMap** (Overlay Overpass API, gratis tanpa API key), dengan filter kategori.
- **Event kota** — venue event dari OpenStreetMap + kegiatan yang **disaring otomatis dari berita** Makassar.
- **Peta lokasi** — Leaflet + OpenStreetMap dengan penanda untuk tiap tempat & event.
- **Review pengguna** — form review di tiap halaman tempat/event; tampil langsung (auto-approve) + live feed (SSE + polling).

## Tech stack

- **Next.js 16** (App Router), React 19, TypeScript (strict), Tailwind v4.
- **Postgres** + **Drizzle ORM** (`postgres` driver) — hanya untuk tabel `reviews`.
- **OpenStreetMap Overpass API** untuk sumber wisata/kuliner/event (gratis, tanpa key).
- **Leaflet** + OpenStreetMap (plain `leaflet` di client component).
- **Zod** untuk validasi input.

## Menjalankan lokal

```bash
npm install
cp .env.example .env.local
```

Isi `.env.local`:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/markassar
GNEWS_API_KEY=           # opsional, agar GNews jadi sumber utama berita
```

Jalankan Postgres lokal (docker):

```bash
docker compose up -d
```

Buat tabel review:

```bash
npm run db:generate
npm run db:migrate
```

Lalu:

```bash
npm run dev
```

Buka <http://localhost:3000>. Konten wisata/kuliner/event langsung muncul dari OpenStreetMap — tidak perlu seed manual. Review butuh `DATABASE_URL` (Postgres); tanpa itu, seluruh konten lain tetap tampil karena di-fetch dari OSM.

## Perintah

```bash
npm run dev        # jalankan lokal
npm run build      # build produksi
npm run start      # serve build
npm run lint       # eslint
npx tsc --noEmit   # type-check
npm run db:generate  # generate migrasi dari schema (offline)
npm run db:migrate   # jalankan migrasi ke Postgres
```

## Deployment (Vercel)

1. Buat project Vercel, hubungkan repo.
2. Tambahkan Environment Variables: `DATABASE_URL` (Vercel Postgres / Neon) dan `GNEWS_API_KEY` (opsional).
3. Jalankan migrasi: `npm run db:migrate`.
4. Deploy — build command `npm run build`.

## Catatan

- `GNEWS_API_KEY`, `DATABASE_URL` hanya di server. Jangan commit `.env*`.
- Gambar tempat/event dari OSM tidak tersedia → pakai fallback teks; berita/event dari berita memakai `image` sumber bila ada.
- Review disimpan di `reviews` dengan `entityId` teks (id OSM `node/123` atau `news:<hash>`).
- Next.js 16: `middleware` sudah menjadi `proxy.ts`; `params`/`searchParams`/`cookies()`/`headers()` async. Baca `node_modules/next/dist/docs/` sebelum mengubah kode App Router.
