# PanenBridge

Proyek ini terdiri dari dua bagian:

1. **Landing page publik** di `/` — sudah selesai (12 section S01–S12).
2. **Area aplikasi MVP** di `/app/*` — alur PanenPool Buyer/Supplier, Group Chat, PanenProof (batch & QC), PanenPartner (direktori provider, quotation, booking, laporan, penugasan), serta riwayat transaksi, rating, dan profil. **Overhaul UI/UX (25 Des 2026):** navigasi per peran, dashboard berbasis tindakan, pusat transaksi bertab, layanan yang dipilih saat RFQ otomatis menjadi permintaan layanan untuk provider, keputusan terima/tolak penugasan, provider ikut Group Chat transaksi, dan monitoring admin.

Dokumentasi overhaul: `UX_AUDIT.md`, `BUSINESS_WORKFLOW_AUDIT.md`, `CURRENT_USER_FLOWS.md`, `PROPOSED_USER_FLOWS.md`, `NAVIGATION_ARCHITECTURE.md`, `IMPLEMENTATION_ROADMAP.md`.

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
| Database | MySQL dalam container Docker Compose | 8.4 |
| ORM / driver | Drizzle ORM + mysql2 | 0.45.4 / 3.27.0 |
| Auth | Sesi opaque di database + argon2id | `@node-rs/argon2` 2.2.2 |
| Test | Vitest + @vue/test-utils | 5.1.2 |

Frontend, API, dan MySQL development dijalankan melalui Docker Compose. MySQL tidak memerlukan service lokal, Laragon, atau XAMPP.

## Prasyarat

- Docker Desktop dengan Docker Compose v2 aktif

## Setup

Panduan lengkap ada di [`docs/RUN_LOCAL.md`](docs/RUN_LOCAL.md). Ringkasnya:

```powershell
Copy-Item .env.docker.example .env.docker
docker compose up --build -d
docker compose exec app npm run db:up
docker compose exec app npm run db:init
docker compose exec app npm run db:verify
```

Buka `http://localhost:5173` untuk landing page dan `http://localhost:5173/login` untuk login demo.
MySQL hanya tersedia di jaringan internal Compose. Source code dimount untuk development dan data database disimpan di volume `mysql-data`.

Untuk menghentikan container tanpa menghapus database:

```powershell
docker compose down
```

`docker compose down -v` akan menghapus volume dan seluruh data database.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Vite + API (concurrent) |
| `npm run dev:web` / `npm run dev:api` | Jalankan salah satu saja (`dev:api` tanpa auto-reload) |
| `npm run build` | Typecheck + build statis ke `dist/` |
| `npm run serve` | Sajikan `dist/` + API dari satu server Node (port 8787) |
| `npm run typecheck` | `vue-tsc --noEmit` |
| `npm run test` | Vitest (landing, router, domain kuantitas, workflow layanan, validasi) |
| `docker compose exec app npm run db:up` | Cek koneksi aplikasi ke MySQL container |
| `docker compose exec app npm run db:init` | Jalankan `database/schema.sql` + `database/seed.sql` (reset tabel terkait) |
| `docker compose exec app npm run db:verify` | Verifikasi konsistensi data demo |
| `docker compose exec app npm run typecheck` | Cek tipe dalam container |
| `docker compose exec app npm run test` | Jalankan test dalam container |
| `docker compose exec app npm run build` | Build produksi dalam container |
| `npm run db:reset` | Drop database lalu init ulang |
| `npm run db:verify` | Verifikasi konsistensi data demo (2.000 / 1.820 / 180 / 91%) |
| `npm run api:verify` | Verifikasi API v1.2 read-only (butuh API berjalan) |
| `npm run qa:phase7:api` | Rehearsal API end-to-end Phase 7 (menulis data; jalankan `db:init` sesudahnya) |
| `npm run qa:phase7:ui` | Audit UI Phase 7 (menulis 1 RFQ; jalankan `db:init` sesudahnya) |
| `npm run qa:overhaul` | Verifikasi API konsolidasi alur (RFQ → layanan otomatis → quotation → booking → chat provider → tolak penugasan → admin; menulis data) |
| `npm run qa:overhaul:ui` | Verifikasi UI overhaul (navigasi, dashboard, pusat transaksi, RFQ + provider, keputusan penugasan, chat provider, admin, mobile; menulis data) |
| `npm run ui:check` | Uji browser headless 360–1440 (butuh `npm run dev` berjalan) |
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
  routes/                auth, admin overview, PanenPool, offer, Group Chat, batch/QC, provider, layanan & booking
  repositories/          Query agregasi pool, PanenProof, provider, service request, booking, admin overview
shared/
  roles.ts               Role, label, akun demo
  status.ts              Enum status + label/tone badge
  quantities.ts          Rumus committed/received/QC-passed + inspeksi
  workflow.ts            Transisi status quotation, booking, dan laporan
  serviceRequests.ts     Draft permintaan layanan otomatis dari assignment RFQ
  schemas.ts             Skema Zod input API
  quantities.spec.ts     Tes domain
src/
  router/                Route publik + dashboard + guard role
  stores/auth.ts         Sesi di Pinia
  services/auth.ts       Service layer auth
  layouts/               AppLayout (sidebar/topbar berkelompok) + AuthLayout
  app/navigation.ts      Arsitektur navigasi per peran
  pages/                 Halaman Landing, login, Buyer/Supplier/Provider/Admin dan chat
  components/            UI landing + primitif aplikasi (PageHeader, SectionCard, AppTabs, AppAlert, dll.)
  styles/tokens.css      Satu-satunya sumber token desain
docs/                    PRD, roadmap MVP, planning, checkpoint
```

## Aturan kerja

- Landing page tidak boleh dihapus/ditulis ulang; route `/` harus tetap utuh.
- Jangan menulis copy di komponen (gunakan `src/content/landing.ts`), angka demo di luar `database/seed.sql`/`shared`, atau warna di luar token.
- Fase 5 dan 6 sudah diisi dan diverifikasi; Fase 7 serta Phase 6.5 (v1.2) belum dikerjakan.
- Jangan commit `.env` atau kredensial. File SQL aman dibaca publik, tetapi password demo bukan untuk produksi.

## Status

Lihat `docs/checkpoint.md` dan bagian **Progress log** di `docs/PANENBRIDGE_MVP_ROADMAP.md`.
