# MARkassar Info https://markassar-info.vercel.app/


Portal berita Makassar dan Sulawesi Selatan dengan data server-side dari GNews API, RSS resmi ANTARA Makassar, dan fallback Google News RSS.

## Menjalankan Lokal

```bash
npm install
cp .env.example .env.local
npm run dev
```

Buka `http://localhost:3000`.

## GNews API

1. Buat akun di [GNews](https://gnews.io/).
2. Salin API key ke `.env.local`:

```env
GNEWS_API_KEY=isi_key_di_sini
```

Key hanya dipakai di server melalui `src/lib/news.ts`. Jangan commit `.env.local` atau menaruh key di komponen client.

Jika key belum tersedia atau GNews sedang tidak dapat diakses, aplikasi memakai RSS resmi ANTARA Makassar yang menyediakan foto artikel nyata. Google News RSS menjadi fallback terakhir; artikel tanpa foto dari sumber akan memakai ilustrasi lokal agar tidak mengklaim foto yang bukan milik artikel.

Berita diperbarui saat halaman dibuka dan halaman yang sedang terlihat melakukan refresh otomatis setiap lima menit. Ini bukan websocket live; jeda maksimal mengikuti cache provider dan interval refresh.

## Deployment

### GitHub

1. Buat repository baru di GitHub.
2. Di folder project, jalankan `git init`, `git add .`, `git commit -m "Initial MARkassar Info"`, lalu tambahkan remote GitHub dan `git push`.
3. Pastikan `.env.local` tidak ikut di-push. File `.env.example` aman untuk disimpan sebagai template.

### Vercel

1. Buka [vercel.com/new](https://vercel.com/new) dan pilih **Import Git Repository**.
2. Pilih repository GitHub project ini.
3. Framework akan terdeteksi sebagai Next.js; gunakan build command `npm run build`.
4. Pada **Environment Variables**, tambahkan `GNEWS_API_KEY` jika ingin GNews menjadi provider utama.
5. Klik **Deploy**. Setiap push baru ke branch production akan membuat deployment baru otomatis.

Di Vercel atau platform hosting lain:

1. Set environment variable `GNEWS_API_KEY` pada Project Settings.
2. Deploy dengan build command `npm run build`.

Endpoint publik tersedia di `/api/news?limit=6` dan menggunakan cache respons lima menit. Kartu berita menampilkan nama media serta membuka artikel sumber asli di tab baru. Pastikan penggunaan gambar dan atribusi mengikuti lisensi/provider yang dipilih sebelum dipakai untuk publikasi komersial.

## Pemeriksaan

```bash
npm run lint
npx tsc --noEmit
npm run build
```
