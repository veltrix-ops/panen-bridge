# checkpoint.md — Status Proyek

> Diperbarui: 23 Desember 2026
> Acuan: `docs/PANENBRIDGE_MVP_ROADMAP.md` (Fase 0–7), `docs/PANENBRIDGE_PRODUCT_SPEC.md`

## Confirmed decisions

| Area | Keputusan | Status |
|---|---|---|
| Frontend | Vue 3.5 + Vite 8 + TypeScript + Tailwind v4 | Disetujui |
| Backend | **Hono 5** di Node 22 (tanpa Vercel, tanpa Docker) | Disetujui 21 Des 2026 |
| Database | **MySQL lokal 8.0.43**, via Drizzle ORM + mysql2 | Disetujui 21 Des 2026 |
| Auth | Login demo **nyata** (sesi MySQL + cookie httpOnly + argon2id), aktor fiktif | Disetujui |
| Upload batch | Placeholder dulu (tanpa storage) | Disetujui |
| Bahasa UI | Indonesia (istilah modul tetap PanenBridge/PanenPool/PanenProof/PanenPartner) | Disetujui |
| Konfigurasi lokal | Hanya `DATABASE_URL` di `.env`; tidak ada path instalasi MySQL/service yang di-hardcode. Panduan: `docs/RUN_LOCAL.md` | Disetujui 21 Des 2026 |
| Dev runner | `dev:api` memakai `tsx server/index.ts` (tanpa watch) karena `tsx watch` macet di bawah `concurrently` pada Windows; proxy Vite memakai `127.0.0.1` | Diperbaiki 21 Des 2026 |
| CSRF origin | Request same-origin selalu diizinkan (mendukung `serve` di 8787); `APP_ORIGIN` hanya untuk origin tambahan | Diperbaiki 21 Des 2026 |
| Cakupan | Landing page utuh + Fase 1–3 selesai; halaman Fase 4–7 masih template | Disetujui |

## Status fase (roadmap)

| Fase | Status | Catatan |
|---|---|---|
| 0 — Audit & pengamanan | **Selesai** | Baseline commit `e4a2b1f`, landing utuh |
| 1 — App foundation | **Selesai** | Router, layout, navigasi role, primitif (`AppInput`, `AppSelect`, `EmptyState`), uji responsif 390/768/1280 |
| 2 — Demo login | **Selesai** | 9 akun demo, sesi nyata, guard role, 403/404, redirect & logout terverifikasi di browser |
| 3 — Data demo | **Selesai** | SQL schema/seed, repository `getPoolSummary`/`getDemoOverview`, `/api/demo/summary`, `db:verify` 66/66 (v1.1: 9 akun, 9 wilayah, 2 penugasan, 1 group chat demo) |
| 4 — PanenPool | **Template** | 8 halaman buyer + 5 supplier kosong; endpoint 501 |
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

## Known gaps / next steps

1. Isi Fase 4 (PanenPool): query Drizzle pada halaman, transaksi accept offer, panel tiga metrik.
2. Isi Fase 5 (PanenProof): batch, inspeksi, validasi `passed + rejected <= received`.
3. Isi Fase 6 (PanenPartner): direktori, quotation, booking, laporan.
4. Fase 7: rehearsal browser penuh, aksesibilitas menyeluruh, paket presentasi.
5. Upload foto batch tetap placeholder sampai storage ditentukan.
6. Jangan commit `.env`; kredensial database hanya lokal.
