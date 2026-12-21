# PanenBridge — Landing Page

Landing page publik satu halaman untuk PanenBridge (jaringan B2B penggabungan pasokan pertanian). Proyek ini **hanya** landing page — tanpa autentikasi, dasbor fungsional, backend, atau basis data.

Sumber kebenaran produk & rencana: `PANENBRIDGE_PRODUCT_SPEC.md`, `analysis.md`, `planning.md`, `planning-easy.md`.

## Stack

- Vite 8 + Vue 3.5 + TypeScript (strict), tanpa vue-router, tanpa Pinia
- Tailwind CSS v4 (token di `src/styles/tokens.css`, `@theme`)
- Ikon `@lucide/vue` (satu set outline)
- Font `@fontsource-variable` — Plus Jakarta Sans (heading) + Inter (isi)
- Vitest + `@vue/test-utils` + jsdom

## Perintah

```bash
npm install
npm run dev        # development server
npm run build      # vue-tsc --noEmit && vite build -> dist/
npm run preview    # serve hasil build
npm run typecheck  # vue-tsc --noEmit
npm run test       # vitest run
```

## Struktur

```
src/
  styles/tokens.css        # satu-satunya sumber warna, radius, bayangan, font
  styles/main.css          # import tailwind + base styles + skip-link
  content/landing.ts       # seluruh copy bahasa Indonesia berkunci per bagian (Sxx)
  data/demoData.ts         # satu-satunya sumber angka demo (2.000 / 1.820 / 180 / 91%)
  lib/format.ts            # format angka id-ID (2.000 kg, 91%)
  lib/validateForm.ts      # validasi formulir (murni, teruji)
  lib/submitJoin.ts        # service layer pengiriman form (mode demo)
  lib/joinIntent.ts        # state peran terpilih + scroll ke #join
  components/ui/           # primitif: Button, Card, Badge, ProgressMeter, DataTable, DemoTag, ...
  components/sections/     # S01–S12
  components/interactive/  # WalkthroughStepper, AudienceTabs, FaqAccordion, JoinForm
```

Aturan: jangan menulis copy di komponen (selalu dari `content/landing.ts`), jangan menulis warna di komponen (selalu token), jangan menulis angka demo di komponen (selalu `demoData`).

## Keputusan yang sudah disetujui

| ID | Keputusan |
|---|---|
| D1 | Satu halaman, 12 section (S01–S12), navigasi anchor |
| D2 / Q1 | **Bahasa utama Indonesia** (override dari default Inggris; disetujui koordinator). Tagline brand dan istilah `Committed / Received / QC-Passed` tetap Inggris dengan gloss. |
| D3 | Konversi utama: formulir minat "Join PanenBridge" berbasis peran |
| D4 | Tanpa UI login/registrasi |
| D5 | Dasbor hanya sebagai mockup statis bertanda demo |
| D7 | Walkthrough selalu menampilkan tiga metrik terpisah dari `demoData` |
| D8 | Tanpa statistik, logo, testimoni, mitra, sertifikasi rekaan |
| D10 / Q4 | **Tanpa backend.** Formulir berjalan dalam mode demo eksplisit; tukar isi `src/lib/submitJoin.ts` bila endpoint disetujui |
| Stack | Vite + Vue 3 + TypeScript + Tailwind v4, hosting Vercel statis |
| Q3 | Kontak: placeholder bertanda, tanpa kontak palsu |
| Q5 | Komoditas: hanya cabai merah |
| Q7 | Tanpa harga/model pendapatan |
| Q9 | Status jujur: "konsep tahap awal; contoh bersifat ilustratif" |

## Deploy ke Vercel

Preset: Vite. Build command `npm run build`, output directory `dist`, install `npm install`. Tidak perlu rewrite karena navigasi hanya anchor hash. Tidak ada variabel environment dan tidak ada rahasia di repo.

## Di luar cakupan

Autentikasi, dasbor fungsional, logika RFQ/penawaran/booking, database, backend, pembayaran, peta, pencarian, analitik, toggle i18n, halaman tambahan.

## Status

Lihat `checkpoint.md`.
