# PanenBridge

Proyek ini terdiri dari dua bagian:

1. **Landing page publik** di `/` — sudah selesai (12 section S01–S12).
2. **Area aplikasi MVP** di `/app/*` — Fase 1–3 selesai (auth demo nyata, data MySQL, repository); halaman Fase 4–7 masih template kosong.

Sumber kebenaran produk: `docs/PANENBRIDGE_PRODUCT_SPEC.md`.
Scope MVP dan checklist: `docs/PANENBRIDGE_MVP_ROADMAP.md`.
**Panduan menjalankan di local: [`docs/RUN_LOCAL.md`](docs/RUN_LOCAL.md).**

## Stack

| Layer | Teknologi | Versi |
|---|---|---|
| Frontend | Vue + Vite + TypeScript | 3.5.48 / 8.4.4 / 6.0.3 |
| Styling | Tailwind CSS v4 (token di `src/styles/tokens.css`) | 4.3.5 |
| Routing | Vue Router | 5.7.6 |
| State | Pinia | 4.1.1 |
| API | Hono (Node server) | 5.0.4 |
| Database | MySQL lokal (MySQL Server 8.0) | 8.0.43 |
| ORM / driver | Drizzle ORM + mysql2 | 0.45.4 / 3.27.0 |
| Auth | Sesi opaque di database + argon2id | `@node-rs/argon2` 2.2.2 |
| Test | Vitest + @vue/test-utils | 5.1.2 |

Tidak memakai Docker dan tidak memakai Vercel. API dan build statis dijalankan oleh satu Node server (`npm run serve`).

## Prasyarat

- Node.js 22+ dan npm 11+
- Server MySQL 8.x lokal yang sudah berjalan (nyalakan sendiri; repo tidak mengatur path instalasi MySQL)

## Setup

Panduan lengkap ada di [`docs/RUN_LOCAL.md`](docs/RUN_LOCAL.md). Ringkasnya:

```bash
npm install

# 1. Konfigurasi environment: salin .env.example ke .env,
#    isi DATABASE_URL = mysql://USER:PASSWORD@HOST:PORT/panenbridge
#    (encode karakter khusus password, mis. ! -> %21)

# 2. Cek koneksi database (hanya membaca DATABASE_URL)
npm run db:up

# 3. Buat database + seed data demo
npm run db:init

# 4. Jalankan Vite (5173) + API (8787) sekaligus
npm run dev
```

Buka `http://localhost:5173` untuk landing page dan `http://localhost:5173/login` untuk login demo.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Vite + API (concurrent) |
| `npm run dev:web` / `npm run dev:api` | Jalankan salah satu saja (`dev:api` tanpa auto-reload) |
| `npm run build` | Typecheck + build statis ke `dist/` |
| `npm run serve` | Sajikan `dist/` + API dari satu server Node (port 8787) |
| `npm run typecheck` | `vue-tsc --noEmit` |
| `npm run test` | Vitest (landing, router, domain kuantitas, validasi) |
| `npm run db:up` / `npm run db:down` | Cek koneksi MySQL dari `DATABASE_URL` / kirim `SHUTDOWN` ke server MySQL |
| `npm run db:init` | Jalankan `database/schema.sql` + `database/seed.sql` |
| `npm run db:reset` | Drop database lalu init ulang |
| `npm run db:verify` | Verifikasi konsistensi data demo (2.000 / 1.820 / 180 / 91%) |
| `npm run ui:check` | Uji browser headless 390/768/1280 (butuh `npm run dev` berjalan) |
| `npm run db:generate` / `npm run db:migrate` | Drizzle Kit (opsional) |

## Akun demo

Password semua akun: `Demo1234!` (lihat `shared/roles.ts` dan `database/seed.sql`).

| Peran | Email | Aktor fiktif |
|---|---|---|
| buyer | buyer@demo.panenbridge.id | Nusantara Fresh Export |
| supplier | tani.makmur@demo.panenbridge.id | Tani Makmur |
| supplier | sejahtera@demo.panenbridge.id | Kelompok Tani Sejahtera |
| supplier | agro.mandiri@demo.panenbridge.id | Koperasi Agro Mandiri |
| service_provider | qc@demo.panenbridge.id | FreshCheck QC Services |
| service_provider | hub@demo.panenbridge.id | AgroHub Collection Center |
| admin | admin@demo.panenbridge.id | Admin PanenBridge |

> Akun, aktor, dan seluruh angka bersifat **demo** (nama fiktif). Autentikasi memakai sesi nyata di
> server lokal, tetapi bukan sistem akun produksi.

## Struktur

```
database/
  schema.sql             DDL MySQL yang bisa dibaca langsung di GitHub
  seed.sql               Data demo 2.000 kg / 1.820 kg / 180 kg / 91%
server/
  index.ts               Entry Node server (API, opsi --static)
  app.ts                 Hono app + middleware CSRF & sesi
  db/{schema,client}.ts  Skema Drizzle + koneksi mysql2
  middleware/auth.ts     Session loader + requireAuth/requireRole
  routes/                auth (aktif) + 9 file stub Fase 4–7
shared/
  roles.ts               Role, label, akun demo
  status.ts              Enum status + label/tone badge
  quantities.ts          Rumus committed/received/QC-passed
  schemas.ts             Skema Zod input API
  quantities.spec.ts     Tes domain
src/
  router/                Route publik + dashboard + guard role
  stores/auth.ts         Sesi di Pinia
  services/auth.ts       Service layer auth
  layouts/               AppLayout (sidebar/topbar) + AuthLayout
  pages/                 Landing + login + 19 halaman template
  components/            UI landing + dashboard primitives
  styles/tokens.css      Satu-satunya sumber token desain
docs/                    PRD, roadmap MVP, planning, checkpoint
```

## Aturan kerja

- Landing page tidak boleh dihapus/ditulis ulang; route `/` harus tetap utuh.
- Jangan menulis copy di komponen (gunakan `src/content/landing.ts`), angka demo di luar `database/seed.sql`/`shared`, atau warna di luar token.
- Halaman Fase 4–7 masih file kosong; isi hanya setelah task roadmap dikerjakan dan diverifikasi.
- Jangan commit `.env` atau kredensial. File SQL aman dibaca publik, tetapi password demo bukan untuk produksi.

## Status

Lihat `docs/checkpoint.md` dan bagian **Progress log** di `docs/PANENBRIDGE_MVP_ROADMAP.md`.
