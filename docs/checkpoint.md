# checkpoint.md — Status Proyek

> Diperbarui: 25 Desember 2026
> Acuan: `docs/PANENBRIDGE_MVP_ROADMAP.md` (Fase 0–7), `docs/PANENBRIDGE_PRODUCT_SPEC.md`

## Confirmed decisions

| Area | Keputusan | Status |
|---|---|---|
| Frontend | Vue 3.5 + Vite 8 + TypeScript + Tailwind v4 | Disetujui |
| Backend | **Hono 5** di Node 22 dalam Docker Compose (tanpa Vercel) | Disetujui |
| Database | **MySQL 8.4 dalam Docker Compose**, via Drizzle ORM + mysql2 | Disetujui |
| Auth | Login demo **nyata** (sesi MySQL + cookie httpOnly + argon2id), aktor fiktif | Disetujui |
| Upload batch | Placeholder dulu (tanpa storage) | Disetujui |
| Bahasa UI | Indonesia (istilah modul tetap PanenBridge/PanenPool/PanenProof/PanenPartner) | Disetujui |
| Konfigurasi lokal | `.env.docker` untuk app dan MySQL container; tidak membutuhkan MySQL host. Panduan: `docs/RUN_LOCAL.md` | Disetujui |
| Dev runner | `dev:api` memakai `tsx server/index.ts` (tanpa watch) karena `tsx watch` macet di bawah `concurrently` pada Windows; proxy Vite memakai `127.0.0.1` | Diperbaiki 21 Des 2026 |
| CSRF origin | Request same-origin selalu diizinkan (mendukung `serve` di 8787); `APP_ORIGIN` hanya untuk origin tambahan | Diperbaiki 21 Des 2026 |
| Cakupan | Landing + Fase 1–3 selesai; Fase 4/4.5 gap QA sudah ditutup; Fase 5, Fase 6, Phase 6.5 (v1.2), dan Fase 7 selesai | Disetujui |
| Overhaul UI/UX | Navigasi per peran, dashboard berbasis tindakan, pusat transaksi bertab, permintaan layanan otomatis dari RFQ, keputusan penugasan provider, chat provider, monitoring admin | Selesai 25 Des 2026 |

## Status fase (roadmap)

| Fase | Status | Catatan |
|---|---|---|
| 0 — Audit & pengamanan | **Selesai** | Baseline commit `e4a2b1f`, landing utuh |
| 1 — App foundation | **Selesai** | Router, layout, navigasi role, primitif (`AppInput`, `AppSelect`, `EmptyState`), uji responsif 390/768/1280 |
| 2 — Demo login | **Selesai** | 9 akun demo, sesi nyata, guard role, 403/404, redirect & logout terverifikasi di browser |
| 3 — Data demo | **Selesai** | SQL schema/seed, repository `getPoolSummary`/`getDemoOverview`, `/api/demo/summary`, `db:verify` 66/66 (v1.1: 9 akun, 9 wilayah, 2 penugasan, 1 group chat demo) |
| 4 — PanenPool | **Selesai** | RFQ, minimum quantity, wilayah bertingkat, provider opsional, filter Supplier, locking status/kuantitas; gap QA ditutup 24 Des 2026 + verifikasi ulang Phase 7 |
| 4.5 — Group Chat | **Selesai** | Daftar/pesan, otorisasi anggota, konteks percakapan, syarat offer, banyak chat per request; API 14/14 dan UI chat 8/8 (24 Des 2026) |
| 5 — PanenProof | **Selesai** | P5.1–P5.11: batch & inspeksi, halaman Proof Buyer, batch/QC Supplier, validasi kuantitas, total 2.000/1.820/180/91% |
| 6 — PanenPartner | **Selesai** | P6.1–P6.22 (termasuk v1.1): direktori & detail provider, service request terhubung PanenPool, quotation, accept/reject, booking, status & laporan, penugasan provider |
| 6.5 — Riwayat, rating, profil (v1.2) | **Selesai** | P6R.1–P6R.24 dan P6P.1–P6P.13: `closed_at`, tabel `ratings`, riwayat 3 role, rating opsional, pending review, profil non-admin rating-first, privasi kontak; `db:verify` 86/86, API 43/43, UI 115/115 |
| 7 — Polish & QA | **Selesai** | P7.1–P7.30 (termasuk P7.16–P7.22 dan P7.23–P7.30): crawl route, CTA, form, state, role, responsive 360–1440, landing, rehearsal API 108/108 + UI 293/293, fallback presentasi; lihat `docs/PHASE_7_QA_CHECKLIST.md` |

## Verifikasi (23 Des 2026)

| Perintah | Hasil |
|---|---|
| `npm run typecheck` | lolos |
| `npm run test` | 9 file, **43 tes lolos** |
| `npm run build` | lolos; landing & login dipisah chunk |
| `npm run db:init` | 9 user, 3 offer, 3 batch, 9 wilayah, 2 penugasan, 1 group chat |
| `npm run db:verify` | **66/66** pemeriksaan konsistensi lolos |
| `npm run ui:check` | **33/33** pemeriksaan UI lolos (Chrome headless, 390/768/1280) |
| Uji API | login 200, `/api/me` 200, password salah 401, role salah 403, logout 200, `/api/demo/summary` 200, stub 501 |

## Cross-check Phase 4 dan 4.5 (24 Des 2026)

| Pemeriksaan | Hasil |
|---|---|
| `npm run typecheck` | Lolos |
| `npm run test` | 9 file, 44 tes lolos |
| `npm run build` dalam container | Lolos |
| `npm run ui:check` | 33/33 lolos (landing/login/dashboard/role, 390/768/1280) |
| API smoke/validasi | 34/34 lolos; termasuk validasi offer, options provider, dan akses chat |
| Daftar Supplier 390/768/1280/1440 | Tanpa horizontal overflow |
| `npm run db:verify` | 61/66; 5 hitungan meleset karena volume berisi RFQ/pool/offer/pesan tambahan. Metrik bisnis demo tetap lolos. Tidak ada data yang di-reset. |
| Catatan | Happy-path accept/reject/konfirmasi komitmen tidak dijalankan agar data transaksi tersimpan tidak berubah. Rincian dan cara uji: `docs/PHASE_4_QA_CHECKLIST.md`. |

## Verifikasi Phase 5 dan 6 (24 Des 2026)

| Perintah/Pemeriksaan | Hasil |
|---|---|
| `npm run typecheck` | Lolos |
| `npm run test` | 10 file, 67 tes lolos |
| `npm run build` | Lolos |
| `npm run db:verify` | 66/66 lolos (2.000 received / 1.820 passed / 180 rejected / 91%) |
| `npm run ui:check` | 33/33 lolos di 390/768/1280 |
| Smoke API read-only | 32/32 lolos (PanenProof, batch Supplier, direktori/filter provider, service request/quotation/booking, assignment & request hanya untuk provider terpilih) |
| Mutation flow DB sementara | 35/35 lolos (assignment conflict, quotation, accept/reject, booking otomatis, status/report, validasi inspeksi & permission) |
| Catatan | Data utama sesuai seed (`db:verify` 66/66); mutation test memakai database sementara yang dihapus setelah tes |

## Verifikasi Phase 6.5 (25 Des 2026)

| Perintah/Pemeriksaan | Hasil |
|---|---|
| `npm run typecheck` | Lolos |
| `npm run test` | 11 file, **76 tes lolos** (termasuk `shared/ratings.spec.ts`, workflow transaksi tertutup) |
| `npm run build` | Lolos |
| `npm run db:init` | 9 user, 6 offer, 5 batch, 9 wilayah, 2 penugasan, 1 group chat, 4 rating, 2 transaksi tertutup |
| `npm run db:verify` | **86/86** pemeriksaan lolos (skenario utama tetap aktif, 2 pool/2 booking tertutup, 4 rating) |
| `npm run api:verify` | **43/43** lolos (read-only: 401/403/404/409, isolasi role, privasi kontak, rating terlihat) |
| `npm run api:verify -- --mutate` | **46/46** lolos (rating transaksi completed 201, pending hilang; DB di-reset setelah tes) |
| `npm run ui:check` | **115/115** lolos di 360/390/768/1280/1440 (riwayat, profil, badge Dibatalkan, empty rating, rating-first, preview counterparty, tanpa overflow) |
| Catatan | `api:verify` memakai DB seed dan login demo; jalankan `npm run db:init` setelah mode `--mutate` |

## Verifikasi Phase 7 (25 Des 2026)

| Perintah/Pemeriksaan | Hasil |
|---|---|
| `npm run typecheck` | Lolos |
| `npm run test` | 11 file, **76 tes lolos** |
| `npm run build` | Lolos |
| `npm run db:init` / `npm run db:reset` | 9 user, 6 offer, 5 batch, 9 wilayah, 2 penugasan, 1 group chat, 4 rating, 2 transaksi tertutup |
| `npm run db:verify` | **86/86** lolos |
| `npm run api:verify` | **43/43** lolos |
| `npm run ui:check` | **115/115** lolos di 360/390/768/1280/1440 |
| `npm run qa:phase7:api` | **108/108** lolos (rehearsal API end-to-end; `db:init` dijalankan ulang sesudahnya) |
| `npm run qa:phase7:ui` | **293/293** lolos (crawl route, CTA, form, role, state, responsive, privasi, rehearsal UI live; `db:init` dijalankan ulang sesudahnya) |
| Catatan | Rincian cakupan P7.1–P7.30, runbook rehearsal, fallback, dan temuan perbaikan ada di `docs/PHASE_7_QA_CHECKLIST.md` |

## Verifikasi Overhaul UI/UX & Konsolidasi Alur (25 Des 2026)

| Perintah/Pemeriksaan | Hasil |
|---|---|
| `npm run typecheck` | Lolos |
| `npm run test` | 12 file, **80 tes lolos** (termasuk `shared/serviceRequests.spec.ts`) |
| `npm run build` | Lolos |
| `npm run db:init` | 9 user, 6 offer, 5 batch, 9 wilayah, 2 penugasan, 1 group chat, 4 rating, 2 transaksi tertutup |
| `npm run db:verify` | **86/86** lolos |
| `npm run api:verify` | **43/43** lolos |
| `npm run ui:check` | **115/115** lolos |
| `npm run qa:phase7:api` | **108/108** lolos |
| `npm run qa:phase7:ui` | **293/293** lolos |
| `npm run qa:overhaul` | **49/49** lolos (RFQ → permintaan layanan otomatis → quotation → booking → chat provider → terima/tolak penugasan → admin overview) |
| `npm run qa:overhaul:ui` | **91/91** lolos (navigasi berkelompok, dashboard, pusat transaksi, form RFQ, keputusan penugasan, chat provider, admin, mobile 390) |
| Catatan | Perubahan perilaku yang disengaja: provider anggota Group Chat transaksi, assignment memiliki status `accepted`/`rejected`, permintaan layanan otomatis dari RFQ. Skrip QA lama disesuaikan pada titik tersebut. Detail ada di `UX_AUDIT.md`, `BUSINESS_WORKFLOW_AUDIT.md`, `PROPOSED_USER_FLOWS.md`, `NAVIGATION_ARCHITECTURE.md`, `IMPLEMENTATION_ROADMAP.md`. |

## Known gaps / next steps

1. P1 belum dikerjakan kecuali ringkasan admin sederhana (verifikasi akun, notifikasi, export laporan, bilingual, moderasi/multi-kriteria rating).
2. Supplier dashboard masih berupa kartu navigasi tanpa KPI agregat; provider belum punya halaman khusus daftar layanan (offering tampil di direktori Buyer/detail provider).
3. Pembatalan pool mempertahankan status `committed` offer historis; riwayat menampilkan `poolStatus: cancelled` dan rating tetap ditolak untuk transaksi batal.
4. Upload foto batch tetap placeholder sampai storage ditentukan; chat memakai polling 5 detik (bukan WebSocket).
5. Rate limit login in-memory (10 percobaan/5 menit/IP) memengaruhi eksekusi skrip QA beruntun; restart API di antara run atau tunggu jendela reset.
6. Jangan commit `.env`; kredensial database hanya lokal.
