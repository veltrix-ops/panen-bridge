# checkpoint.md — Status Proyek

> Diperbarui: 21 Desember 2026
> Acuan: `planning.md` §11 (Fase 0–6), `analysis.md` (D1–D12, Q1–Q14)

## Confirmed product decisions

| ID | Keputusan | Status |
|---|---|---|
| D1 | Landing page tunggal, 12 section S01–S12, navigasi anchor | Disetujui |
| D2 / Q1 | Bahasa utama **Indonesia** (override default Inggris) | Disetujui koordinator 21 Des 2026 |
| D3 | Konversi utama formulir minat "Join PanenBridge" berbasis peran | Disetujui |
| D4 | Tanpa UI login/registrasi | Disetujui |
| D5 | Dasbor hanya mockup statis bertanda | Disetujui |
| D7 | Tiga metrik kuantitas selalu terpisah, dari `demoData` | Disetujui |
| D8 | Tanpa bukti rekaan | Disetujui |
| D10 / Q4 | Tanpa backend; formulir mode demo eksplisit + service layer | Disetujui (default) |
| Stack | Vite + Vue 3 + TypeScript + Tailwind v4; hosting Vercel statis | Disetujui 21 Des 2026 |
| Q3 | Kontak placeholder bertanda | Default |
| Q5 | Komoditas hanya cabai merah | Default |
| Q7 | Tanpa harga/model pendapatan | Default |
| Q9 | "Konsep tahap awal; contoh bersifat ilustratif" | Default |

Perubahan yang dicatat: `D2/Q1` berubah dari Inggris ke Indonesia; redaksi penafian PanenProof ditampilkan dalam bahasa Indonesia **plus** kalimat Inggris asli; label CTA utama tetap "Join PanenBridge".

## Development phase status

| Fase | Status | Catatan |
|---|---|---|
| 0 — Analisis & penguncian cakupan | **Selesai** | CP0 disetujui: stack + bahasa + form mode demo |
| 1 — Copywriting | **Selesai (v1)** | Copy Indonesia di `src/content/landing.ts`, `demoData` + tes hijau |
| 2 — Arsitektur informasi | **Selesai** | Anchor kontrak `#top,#problem,#ecosystem,#how-it-works,#preview,#audiences,#trust,#commodities,#faq,#join,#contact` |
| 3a — Pembekuan token | **Selesai** | `src/styles/tokens.css` (nilai §5.1–5.3) |
| 3b — Spesifikasi desain | Sebagian | Komponen §6 diimplementasikan langsung; dokumen `design/` belum ditulis |
| 4 — Implementasi | **Selesai (kerangka statis)** | S01–S12 tampil, berbasis konten, responsif |
| 5 — Interaksi & QA responsif | Sebagian | Stepper, tabs, akordeon, menu mobile, form tervalidasi, smooth scroll, reduced-motion aktif. Belum: scrollspy, animasi reveal, audit keyboard penuh |
| 6 — QA & persiapan kompetisi | Belum | Perlu lintas-perangkat, Lighthouse, `docs/qa-report.md`, paket presentasi, deploy |

## Verification (terakhir dijalankan 21 Des 2026)

| Perintah | Hasil |
|---|---|
| `npm run typecheck` | lolos (0 error) |
| `npm run test` | 3 file, 16 tes lolos |
| `npm run build` | lolos; `dist/` 129 kB JS (44 kB gzip), CSS 33 kB (8 kB gzip) |
| `npm run preview` | HTTP 200 |

## Known gaps / next steps

1. Scrollspy nav aktif (P1) dan animasi reveal (P1) belum diimplementasikan.
2. Audit aksesibilitas keyboard menyeluruh + uji 360/768/1280–1440 belum dilakukan dengan browser.
3. Lighthouse belum diukur.
4. `docs/qa-report.md` dan paket presentasi belum dibuat.
5. Gambar/foto berlisensi belum ada — mockup memakai panel desain dan placeholder netral.
6. Log klaim (`claims-log.md`) belum dipisah sebagai dokumen; klaim sudah dibatasi di copy.

## Pemilik berikutnya

Fase 5 → 6: QA interaksi & aksesibilitas, deploy Vercel, paket presentasi.
