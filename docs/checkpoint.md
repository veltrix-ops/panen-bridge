# checkpoint.md — Status Proyek

> Diperbarui: 24 Desember 2026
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
| Cakupan | Landing + Fase 1–3 selesai; Fase 4 dan 4.5 diimplementasikan sebagian, dengan gap QA tercatat | Disetujui |

## Status fase (roadmap)

| Fase | Status | Catatan |
|---|---|---|
| 0 — Audit & pengamanan | **Selesai** | Baseline commit `e4a2b1f`, landing utuh |
| 1 — App foundation | **Selesai** | Router, layout, navigasi role, primitif (`AppInput`, `AppSelect`, `EmptyState`), uji responsif 390/768/1280 |
| 2 — Demo login | **Selesai** | 9 akun demo, sesi nyata, guard role, 403/404, redirect & logout terverifikasi di browser |
| 3 — Data demo | **Selesai** | SQL schema/seed, repository `getPoolSummary`/`getDemoOverview`, `/api/demo/summary`, `db:verify` 66/66 (v1.1: 9 akun, 9 wilayah, 2 penugasan, 1 group chat demo) |
| 4 — PanenPool | **Sebagian** | RFQ dan halaman tersedia; status target/locking, tampilan wilayah, filter quantity, dan validasi provider masih perlu diperbaiki/diverifikasi |
| 4.5 — Group Chat | **Sebagian** | Daftar/pesan dan otorisasi anggota berjalan; konteks percakapan, syarat offer saat membuat chat, serta banyak chat per request masih gap |
| 5 — PanenProof | **Template** | Halaman proof/batch kosong; endpoint 501 |
| 6 — PanenPartner | **Template** | 5 halaman provider + 2 buyer kosong; endpoint 501 |
| 7 — Polish & QA | **Belum** | Rehearsal demo & paket presentasi belum |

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

## Known gaps / next steps

1. Perbaiki gap QA Phase 4/4.5 di `docs/PHASE_4_QA_CHECKLIST.md`; jangan mengklaim fase lengkap sebelum task terkait kembali lolos.
2. Jalankan happy-path RFQ → offer → accept/reject → konfirmasi pada data uji yang boleh berubah.
3. Isi Fase 5 (PanenProof): batch, inspeksi, validasi `passed + rejected <= received`.
4. Isi Fase 6 (PanenPartner): direktori, quotation, booking, laporan.
5. Fase 7: rehearsal browser penuh, aksesibilitas menyeluruh, paket presentasi.
6. Upload foto batch tetap placeholder sampai storage ditentukan.
7. Jangan commit `.env`; kredensial database hanya lokal.
