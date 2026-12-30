# PanenBridge

**Agricultural B2B Marketplace & Harvest Aggregation Platform**

*Panen Bersama, Tumbuh Merata*

PanenBridge adalah platform agregasi hasil panen yang menghubungkan pembeli dengan petani lokal melalui koordinasi yang efisien dan transparan, untuk memudahkan UMKM di bidang pertanian.

![Vue](https://img.shields.io/badge/Vue-3.5-42b883) ![Hono](https://img.shields.io/badge/Hono-5-e36002) ![MySQL](https://img.shields.io/badge/MySQL-8-4479a1) ![Status](https://img.shields.io/badge/status-MVP%20demo-f59e0b) ![License](https://img.shields.io/badge/license-MIT-166534)

> Proyek ini adalah **MVP untuk demonstrasi**. Akun, aktor, transaksi, dan angka di aplikasi (termasuk statistik di landing page) bersifat ilustratif, bukan data operasional.

## Table of Contents

- [Research & References](#research--references)
  - [Penelitian akademik](#penelitian-akademik)
  - [Pemberitaan & publikasi resmi](#pemberitaan--publikasi-resmi)
- [Product Overview](#product-overview)
- [Business Value & Target Users](#business-value--target-users)
- [Landing Page](#landing-page)
  - [Urutan section](#urutan-section)
  - [How It Works: journey berbasis scrollytelling](#how-it-works-journey-berbasis-scrollytelling)
  - [Testimoni](#testimoni)
  - [Navigasi dan tombol mengambang](#navigasi-dan-tombol-mengambang)
  - [Aksesibilitas](#aksesibilitas)
- [Fitur & Halaman](#fitur--halaman)
  - [Halaman publik](#halaman-publik)
  - [Dashboard per peran (Aktif)](#dashboard-per-peran-aktif)
  - [Permintaan pembeli & PanenPool (Aktif)](#permintaan-pembeli--panenpool-aktif)
  - [Cari permintaan & kontribusi (Aktif)](#cari-permintaan--kontribusi-aktif)
  - [Batch, mutu, dan PanenProof (Parsial)](#batch-mutu-dan-panenproof-parsial)
  - [PanenPartner: direktori, penawaran, booking (Aktif)](#panenpartner-direktori-penawaran-booking-aktif)
  - [Fitur pendukung](#fitur-pendukung)
- [User Journey](#user-journey)
- [Technology Stack & Arsitektur](#technology-stack--arsitektur)
- [Instalasi & Local Development](#instalasi--local-development)
  - [Prerequisites](#prerequisites)
  - [Clone repository](#clone-repository)
  - [Environment configuration](#environment-configuration)
  - [Cara A: lokal](#cara-a-lokal)
  - [Cara B: Docker Compose](#cara-b-docker-compose)
  - [Cara C: database remote (Railway, MySQL hosting lain)](#cara-c-database-remote-railway-mysql-hosting-lain)
  - [Cara D: Vercel + MySQL remote](#cara-d-vercel--mysql-remote)
  - [Perintah lain](#perintah-lain)
- [Demo Mode](#demo-mode)
- [Roadmap](#roadmap)
  - [Implemented](#implemented)
  - [In Progress (sebagian tersedia)](#in-progress-sebagian-tersedia)
  - [Planned](#planned)
- [Dokumentasi & Kontribusi](#dokumentasi--kontribusi)
- [License](#license)

---

## Research & References

Hambatan yang melatarbelakangi PanenBridge. Sebagian penelitian di bawah membahas **petani kecil**, bukan UMKM formal. Temuan berlaku untuk lokasi dan konteks masing-masing, tidak mewakili seluruh Indonesia.

### Penelitian akademik

**1. [Analisis Pemasaran Cabai Rawit di Desa Buranga Kecamatan Ampibabo Kabupaten Parigi Moutong](https://garuda.kemdiktisaintek.go.id/documents/detail/5299660)**
Arfah & Siti Yuliaty Chansa · *Jurnal Pembangunan Agribisnis* 4(2), 2025 · Ampibabo, Sulawesi Tengah

- **Temuan:** Ada 2 saluran distribusi. Margin pemasaran Rp5.000/kg pada saluran pertama dan Rp7.000/kg pada saluran kedua, dengan bagian yang diterima petani 90,00% dan 83,33%.
- **Implikasi:** Pilihan saluran memengaruhi porsi pendapatan petani, sehingga harga per kg perlu terlihat jelas saat penawaran dibuat.

**2. [The Digital Marketing Gap in Agriculture (Study Case Farmers at Ngale Village, Ngawi District, Indonesia)](https://doi.org/10.29303/jcommsci.v8i2.531)**
Kirana Sekar Ayunda & Noprita Herari · *JCommsci* 8(2), 2025 · Ngawi, Jawa Timur

- **Temuan:** Petani memahami potensi pemasaran digital, tetapi terhambat oleh motivasi, akses fisik dan material, literasi digital, serta ketergantungan pada saluran tradisional dan tengkulak.
- **Implikasi:** Platform perlu sederhana dan disertai pendampingan. Aplikasi saja tidak menutup kesenjangan ini.

### Pemberitaan & publikasi resmi

**3. [Jalan Panjang Menuju Pasar: Ketersediaan Pupuk Melimpah, Petani Katingan Kuala Terjerat Hambatan Logistik Panen](https://dprd.kalteng.go.id/jalan-panjang-menuju-pasar-ketersediaan-pupuk-melimpah-petani-katingan-kuala-terjerat-hambatan-logistik-panen/)**
DPRD Provinsi Kalimantan Tengah, 28 Februari 2026 · Katingan Kuala, Kalimantan Tengah

- **Temuan:** Jalan rusak dan akses air yang terbatas menambah biaya angkut serta berisiko menurunkan mutu gabah. Akses pasar yang terisolasi memaksa petani menjual kepada tengkulak di bawah Harga Pembelian Pemerintah.
- **Implikasi:** Koordinasi logistik perlu menjadi bagian transaksi. Platform tidak dapat memperbaiki infrastruktur fisik.

**4. [Petani Malinau Curhat Diminta Pemda Tanam Vanili, tapi Bingung Jual Ke Mana](https://www.detik.com/kalimantan/bisnis/d-8567893/petani-malinau-curhat-diminta-pemda-tanam-vanili-tapi-bingung-jual-ke-mana/amp)**
detikKalimantan, 10 Juli 2026 · Kayan Selatan, Kalimantan Utara

- **Temuan:** Petani vanili Desa Lidung Payau kesulitan menemukan pembeli setelah panen, sehingga sebagian beralih fokus ke kakao yang pembelinya datang ke desa.
- **Implikasi:** Kepastian permintaan sebelum atau saat panen sama pentingnya dengan kemampuan produksi.

**5. [SPPG di Kuningan menyerap hasil panen petani lokal](https://jabar.antaranews.com/berita/723263/sppg-di-kuningan-menyerap-hasil-panen-petani-lokal)**
ANTARA News Jawa Barat, 6 Desember 2026 · Hantara, Kabupaten Kuningan

- **Temuan:** SPPG Citapen membeli semangka, buncis, dan melon langsung dari petani setempat. Seorang petani menyebut sekitar 4,5 kuintal semangkanya terbeli seluruhnya.
- **Implikasi:** Pembeli institusional dapat menjadi saluran penyerapan, dan pola ini yang ingin dipermudah PanenBridge.

---

## Product Overview

**Apa itu PanenBridge?** Marketplace B2B berbasis permintaan. Pembeli menerbitkan kebutuhan, lalu beberapa pemasok bersama-sama memenuhinya.

| Pertanyaan | Jawaban |
|---|---|
| Masalah | Pemasok sulit menemukan pembeli, dan satu pemasok sering tidak cukup untuk volume besar. |
| Mengapa dibutuhkan | Kebutuhan, komitmen pasokan, mutu, dan layanan pendukung perlu tercatat di satu tempat. |
| Pengguna | Pembeli (perusahaan), pemasok (petani, kelompok tani, koperasi), mitra layanan. |
| Cara kerja | Permintaan → kontribusi pemasok → persetujuan → komitmen → penerimaan dan inspeksi → riwayat dan rating. |

**Pembeda dari marketplace umum**

- **Demand-first:** pemasok merespons kebutuhan nyata, bukan memajang produk dan menunggu.
- **PanenPool:** satu permintaan dipenuhi gabungan beberapa pemasok, dengan progres terkumpul, diterima, dan lolos mutu.
- **PanenProof:** catatan batch dan inspeksi per pemasok. Ini catatan operasional, **bukan** sertifikat ekspor atau fitosanitari.
- **PanenPartner:** mitra inspeksi, pengumpulan, pengeringan, dan logistik masuk dalam alur transaksi yang sama.

PanenBridge dirancang untuk membantu mengatasi **sebagian** hambatan pemasaran dan koordinasi, bukan seluruh masalah pertanian.

## Business Value & Target Users

| Pengguna | Kebutuhan | Nilai yang ditawarkan saat ini |
|---|---|---|
| Petani, kelompok tani, koperasi | Menemukan pembeli | Melihat permintaan terbuka dan menyumbang sesuai kapasitas |
| UMKM pertanian | Memperluas pasar | Ikut memasok volume besar tanpa harus memenuhi semuanya sendiri |
| Pembeli perusahaan, distributor, organisasi | Pengadaan komoditas | Satu permintaan, banyak sumber pasokan, dengan catatan mutu |
| Mitra layanan | Memperoleh pekerjaan | Penugasan dari pembeli, penawaran harga, booking, laporan |

Pembeli individu dan reseller belum memiliki alur khusus, dan belum ada pendaftaran akun mandiri.

## Landing Page

Halaman publik di `/` adalah pintu masuk PanenBridge. Pengunjung belum punya akun, jadi halaman ini harus menjawab tiga hal secara berurutan: masalah apa yang diselesaikan, bagaimana alurnya, dan di mana posisi pengunjung (pembeli, pemasok, atau mitra layanan). Semua angka, testimoni, dan contoh transaksi di dalamnya ilustratif.

**Alur cerita:** kenali (Hero) → pahami masalah → lihat solusi (tiga modul) → **ikuti perjalanan cabai** → pilih peran → percaya (percakapan, testimoni, FAQ) → bergabung.

**Pendekatan desain**

- **Konteks lokal:** ilustrasi lahan, pickup, truk, peti cabai, dan gudang dipakai menggantikan ikon generik. Copy berbahasa Indonesia.
- **Tunjukkan, bukan hanya jelaskan:** konsep PanenPool ("satu permintaan, banyak pemasok") diperagakan lewat peta yang bergerak, dengan angka 600 kg + 400 kg = 1.000 kg.
- **Jujur soal status:** copy menyebut data sebagai demo dan formulir "Join" tidak mengirim apa pun.
- **Interaktif seperlunya:** peta heksagon di Hero dapat disorot, ditandai, dan disaring lewat legenda; peran dan FAQ dibuka sesuai pilihan.

![Hero landing page](docs/screenshots/landing-page.jpg)

### Urutan section

| Section | Menu navbar | Isi |
|---|---|---|
| Hero | Beranda | Judul utama, tiga statistik dengan animasi hitung, dan peta heksagon interaktif Indonesia, Malaysia, serta Singapura |
| Masalah | Tentang | Pasokan terfragmentasi, kualitas sulit dilacak, layanan sulit dijangkau |
| Ekosistem | Fitur | Timeline tiga modul: PanenPool, PanenProof, PanenPartner |
| Cara kerja | Cara Kerja | Perjalanan 1.000 kg cabai dari permintaan sampai gudang pembeli |
| Untuk siapa | - | Tab peran: Pembeli, Pemasok, Mitra Layanan |
| Percakapan | - | Contoh permintaan yang ditanggapi petani lewat chat, pesanan, dan mitra |
| Testimoni | Testimoni | Kolase foto dan carousel ulasan fiktif |
| FAQ | FAQ | Pertanyaan umum dan tautan WhatsApp |
| Bergabung | Tombol "Join PanenBridge" | Formulir minat, hanya divalidasi di browser |
| Footer | - | Navigasi, kontak (tautan media sosial dan email masih placeholder) |

### How It Works: journey berbasis scrollytelling

**Scrollytelling** (*scroll* + *storytelling*) adalah cara bercerita di web ketika posisi gulir menggerakkan visual dan narasi secara bertahap. Pola ini populer lewat jurnalisme interaktif, misalnya *Snow Fall* dari The New York Times (2012), dan banyak dipakai pada halaman produk serta landing page.

**Mengapa dipakai di sini**

- Alur PanenBridge bersifat berurutan dan melibatkan banyak pihak, sehingga sulit ditangkap dari daftar langkah statis.
- Pengunjung mengatur tempo sendiri: gulir turun untuk maju, gulir naik untuk memutar balik.
- Teks dan gambar muncul bersamaan, jadi tiap tahap punya satu pesan dan satu angka.

**Lima bab perjalanan**

| Bab | Yang terlihat di peta | Angka |
|---|---|---|
| 1. Satu permintaan, banyak petani | Permintaan berangkat dari gudang pembeli | 1.000 kg diminta |
| 2. Petani A menyanggupi 600 kg | Pickup A memuat cabai dan menuju titik kumpul | 600 kg |
| 3. Petani B melengkapi sisanya | Pickup B bergabung, muatan tetap tercatat per petani | + 400 kg |
| 4. Diperiksa, lalu disatukan | Mitra pengumpul memeriksa mutu, satu truk berangkat | 600 + 400 = 1.000 kg |
| 5. Seribu kilogram sampai | Sepuluh peti muncul satu per satu di gudang pembeli | 1.000 kg diterima |

| Desktop | Ponsel |
|---|---|
| ![Cara kerja di desktop](docs/screenshots/landing-journey.jpg) | <img src="docs/screenshots/landing-journey-mobile.jpg" alt="Cara kerja di ponsel" width="260"> |

**Cara membuatnya** (GSAP ScrollTrigger + SVG, `src/lib/journeyStory.ts`)

- **Pin dan scrub:** panggung ditahan setinggi layar dan timeline mengikuti posisi scroll.
- **Kamera mengikuti kendaraan:** peta digeser sehingga pickup atau truk tetap berada di dalam layar.
- **Jeda tiap stasiun:** setelah tiba, gerakan berhenti sejenak agar teks sempat dibaca.
- **Responsif:** sampai lebar 800px, judul section ikut di dalam panggung dan ukuran objek diperkecil. Saat ukuran berubah, peta digambar ulang tanpa kehilangan posisi baca.
- **Aksesibel:** dengan `prefers-reduced-motion`, panggung tidak ditahan dan peta tampil langsung dalam keadaan akhir. Narasi berupa teks HTML biasa; peta SVG disembunyikan dari pembaca layar.

### Testimoni

Testimoni fiktif dan diberi keterangan "Testimoni ilustratif, bukan dari pengguna asli".

![Section testimoni](docs/screenshots/landing-testimoni.jpg)

### Navigasi dan tombol mengambang

- Navbar menyusut menjadi pil setelah digulir dan menandai section yang sedang dibaca. Di layar kecil menjadi menu lipat.
- Tombol WhatsApp selalu ada di kanan bawah.
- Tombol "Kembali ke atas" muncul setelah melewati satu layar. Tombol WhatsApp bergeser ke kiri untuk memberi tempat.

### Aksesibilitas

- Pengguna dengan `prefers-reduced-motion` mendapat halaman tanpa animasi scroll.
- Animasi masuk memakai `opacity` sehingga heading tetap terbaca oleh teknologi bantu.
- Audit Lighthouse Accessibility pada build lokal (Desember 2026) mendapat skor 100 untuk mobile dan desktop. Skor ini belum mencakup uji screen reader atau perangkat fisik.

Copy halaman ada di `src/content/landing.ts`, komponennya di `src/components/sections/`, dan animasinya di `src/lib/landingMotion.ts` serta `src/lib/journeyStory.ts`.

## Fitur & Halaman

Status: **Aktif** (UI terhubung ke API dan database) · **Parsial** (belum lengkap) · **Prototype** (tampilan saja).

### Halaman publik

| Route | Fungsi | Status |
|---|---|---|
| `/` | Landing page: hero, masalah, ekosistem, cara kerja, peran, testimoni ilustratif, FAQ, kontak WhatsApp | Aktif |
| `/` form "Join" | Validasi isian di browser. Data **tidak dikirim** ke mana pun | Prototype |
| `/login` | Masuk dengan akun demo | Aktif |
| `/403`, halaman 404 | Akses ditolak dan halaman tidak ditemukan | Aktif |

Rincian landing page ada di [Landing Page](#landing-page).

![Halaman login demo](docs/screenshots/login-demo.jpg)

### Dashboard per peran (Aktif)

- **Purpose:** menampilkan hal yang perlu ditindaklanjuti.
- **Target user:** pembeli (`/app/buyer`), pemasok (`/app/supplier`), mitra layanan (`/app/provider`).
- **Functionality:** ringkasan angka, daftar tindakan, kalender agenda, notifikasi dan panduan.
- **Business value:** pengguna langsung tahu langkah berikutnya.
- **Identitas modul:** logo di header mengikuti peran: PanenPool (pembeli), PanenProof (pemasok), PanenPartner (mitra layanan). Admin dan halaman publik memakai PanenBridge.

| Pembeli | Pemasok | Mitra layanan |
|---|---|---|
| ![Dashboard pembeli](docs/screenshots/buyer-dashboard.jpg) | ![Dashboard pemasok](docs/screenshots/supplier-dashboard.jpg) | ![Dashboard mitra layanan](docs/screenshots/provider-dashboard.jpg) |

### Permintaan pembeli & PanenPool (Aktif)

- **Purpose:** mengumpulkan pasokan untuk satu kebutuhan.
- **Target user:** pembeli.
- **Functionality:** buat permintaan (`/requests/create`) dengan target, tenggat minimal H-7, rentang harga, alamat, wilayah pemasok, dan mitra layanan; nilai penawaran dan perubahan kontribusi; tutup permintaan; lihat kontribusi (`/pools/:id`).
- **Business value:** kebutuhan besar dapat dipenuhi banyak pemasok dengan progres yang terlihat.

![Detail permintaan pembeli](docs/screenshots/buyer-request-detail.jpg)

### Cari permintaan & kontribusi (Aktif)

- **Purpose:** membuka akses pasar bagi pemasok.
- **Target user:** pemasok.
- **Functionality:** cari dan filter permintaan (`/requests`), ajukan jumlah dan harga per kg, ubah penawaran, konfirmasi komitmen (`/contributions`).
- **Business value:** pemasok berkontribusi sesuai kapasitasnya.

### Batch, mutu, dan PanenProof (Parsial)

- **Purpose:** mencatat penerimaan dan hasil pemeriksaan.
- **Target user:** pemasok (`/batches`), pembeli (`/proof/:id`).
- **Functionality:** melihat batch, jumlah lolos dan ditolak, catatan, dan riwayat inspeksi.
- **Belum lengkap:** pembuatan batch, penerimaan, dan input inspeksi hanya tersedia di API; belum ada halamannya. Data demo berasal dari seed.
- **Business value:** dasar transparansi mutu antara pembeli dan pemasok.

![Batch dan mutu pemasok](docs/screenshots/supplier-batches.jpg)

### PanenPartner: direktori, penawaran, booking (Aktif)

- **Purpose:** menghubungkan layanan pendukung ke transaksi.
- **Target user:** pembeli (`/partners`, `/bookings`) dan mitra layanan (`/requests`, `/bookings`).
- **Functionality:** direktori mitra, penugasan, terima atau tolak, penawaran harga, booking otomatis saat penawaran disetujui, status pekerjaan, laporan.
- **Belum lengkap:** mitra belum dapat mengelola daftar layanannya dari UI.
- **Business value:** biaya layanan tercatat terpisah dari harga hasil panen.

| Direktori mitra | Booking mitra |
|---|---|
| ![Direktori mitra layanan](docs/screenshots/partner-directory.jpg) | ![Booking mitra layanan](docs/screenshots/provider-bookings.jpg) |

### Fitur pendukung

| Fitur | Target user | Functionality | Business value | Status |
|---|---|---|---|---|
| Group chat (`/chats`) | Pembeli, pemasok, mitra | Percakapan per transaksi | Koordinasi tercatat | Aktif |
| Riwayat & rating (`/history`) | Semua peran transaksi | Transaksi tertutup dan ulasan | Membangun reputasi | Aktif |
| Alamat tersimpan | Pembeli | Tambah, ubah, hapus, pilih utama | Input permintaan lebih cepat | Aktif |
| Profil (`/app/profile`) | Semua peran | Lihat identitas, ringkasan, ulasan. Form edit dinonaktifkan untuk akun demo | Mengenal mitra transaksi | Parsial |
| Ringkasan admin (`/app/admin`) | Admin | Pemantauan data, hanya baca ([screenshot](docs/screenshots/admin-overview.jpg)) | Gambaran aktivitas platform | Aktif |

Belum tersedia: katalog produk, pendaftaran akun, pembayaran, pelacakan pengiriman, dan notifikasi push.

## User Journey

```mermaid
flowchart TD
  subgraph Pembeli
    A[Login] --> B[Buat permintaan]
    B --> C[Nilai penawaran]
    C --> D[Setujui harga layanan]
    D --> E[Pantau pool dan bukti mutu]
    E --> F[Tutup dan beri rating]
  end
  subgraph Pemasok
    G[Login] --> H[Cari permintaan]
    H --> I[Ajukan kontribusi]
    I --> J[Konfirmasi komitmen]
    J --> K[Lihat batch dan mutu]
  end
  subgraph Mitra["Mitra layanan"]
    L[Login] --> M[Lihat permintaan layanan]
    M --> N[Kirim penawaran harga]
    N --> O[Kerjakan booking]
    O --> P[Kirim laporan]
  end
  B -. permintaan terbuka .-> H
  B -. penugasan .-> M
  I -. penawaran .-> C
  C -. disetujui .-> J
  N -. penawaran harga .-> D
  D -. booking .-> O
```

## Technology Stack & Arsitektur

| Layer | Teknologi |
|---|---|
| Bahasa | TypeScript |
| Frontend | Vue 3, Vue Router, Pinia, Vite |
| UI & motion | Tailwind CSS v4, Lucide, GSAP, font Inter & Plus Jakarta Sans (dibundel) |
| Backend | Hono di Node.js, REST JSON di bawah `/api` |
| Validasi | Zod |
| Database | MySQL 8 |
| ORM / driver | Drizzle ORM, mysql2 |
| Autentikasi | Sesi opaque (cookie `httpOnly`, token di-hash di database, 7 hari), password argon2id |
| Otorisasi | Guard route per peran di frontend dan `requireRole` di API |
| Keamanan dasar | Pemeriksaan origin (CSRF), rate limit login in-memory |
| Integrasi eksternal | [wilayah.id](https://wilayah.id) (data wilayah, lewat server), tautan WhatsApp `wa.me` |
| Test | Vitest, Vue Test Utils, Playwright Core untuk audit UI |
| Deployment | Docker Compose untuk **development**; Vercel (frontend statis + Vercel Functions) untuk production dengan MySQL remote |

```mermaid
flowchart LR
  U[Browser] --> V["Vue SPA (Vite, port 5173)"]
  V -->|"proxy /api"| H["Hono API (port 8787)"]
  H --> S[Session & role middleware]
  S --> R[Routes & repositories]
  R -->|Drizzle / mysql2| D[(MySQL: panenbridge)]
  R -->|data wilayah| W[wilayah.id]
```

```text
src/        aplikasi Vue (pages, components, router, stores, lib, content)
server/     API Hono (routes, repositories, middleware, db/schema.ts)
api/        Vercel Function dispatcher untuk seluruh rute /api/*
shared/     tipe, status, aturan workflow, skema Zod (dipakai dua sisi)
database/   schema.sql dan seed.sql
scripts/    utilitas database dan pemeriksaan
docs/       spesifikasi produk, roadmap, panduan lokal, screenshot
public/     images/ (logo, favicon), landing/ (ilustrasi), landing/rating/ (foto kolase testimoni)
```

## Instalasi & Local Development

> **Peringatan:** `db:init` menghapus dan membuat ulang tabel di database yang dituju `DATABASE_URL` (nama database diambil dari URL, tidak harus `panenbridge`); `db:reset` juga menghapus database tersebut lalu membuatnya ulang. Jangan jalankan pada database berisi data yang ingin dipertahankan.

### Prerequisites

| Cara | Kebutuhan |
|---|---|
| A. Lokal | Node.js 22.12 atau lebih baru, npm, MySQL 8 |
| B. Docker | Docker Desktop dengan Docker Compose v2 |

### Clone repository

```bash
git clone https://github.com/veltrix-ops/panen-bridge.git
cd panen-bridge
```

### Environment configuration

| Variable | Description | Required |
|---|---|---|
| `DATABASE_URL` | `mysql://USER:PASSWORD@HOST:PORT/panenbridge` | Ya |
| `PORT` | Port API, default `8787`. Proxy Vite mengarah ke `8787` | Tidak |
| `APP_ORIGIN` | Origin frontend yang diizinkan, default `http://localhost:5173` | Tidak |
| `SESSION_COOKIE_NAME` | Nama cookie sesi, default `pb_session` | Tidak |
| `COOKIE_SECURE` | `false` untuk mengizinkan cookie di HTTP saat `NODE_ENV=production` | Tidak |
| `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD` | Inisialisasi container MySQL | Hanya Docker |
| `DOCKER_MYSQL_NETWORK` | `true` untuk koneksi ke host internal `db` (tanpa TLS, public key retrieval aktif) | Hanya Docker |
| `MYSQL_SSL` | `auto` (default): TLS otomatis untuk host remote, tanpa TLS untuk loopback/Docker `db`. `true`/`false` untuk memaksa | Tidak |
| `MYSQL_SSL_CA` | Path file atau isi PEM CA untuk verifikasi sertifikat TLS. Tanpa ini, TLS remote memakai sertifikat self-signed (`rejectUnauthorized: false`) | Tidak |
| `MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL` | `true`/`false` untuk memaksa pengambilan RSA public key. Default: aktif hanya untuk loopback/Docker `db` | Tidak |
| `MYSQL_CONNECTION_LIMIT` | Batas koneksi pool MySQL per proses, default `5`. Di Vercel/serverless set `2` | Tidak |

Tidak ada `AUTH_SECRET` atau `API_BASE_URL`: sesi disimpan di database dan frontend memanggil `/api` pada origin yang sama. Encode karakter khusus pada password (`@` menjadi `%40`, `#` menjadi `%23`).

### Cara A: lokal

**1. Install dependencies**

```bash
npm ci
```

**2. Siapkan user MySQL** (jalankan sebagai admin MySQL, ganti password)

```sql
CREATE USER 'panen'@'localhost' IDENTIFIED BY 'ganti-password-ini';
CREATE USER 'panen'@'127.0.0.1' IDENTIFIED BY 'ganti-password-ini';
GRANT ALL PRIVILEGES ON panenbridge.* TO 'panen'@'localhost';
GRANT ALL PRIVILEGES ON panenbridge.* TO 'panen'@'127.0.0.1';
```

**3. Buat `.env`**, lalu isi `DATABASE_URL`

```bash
cp .env.example .env
```

**4. Buat schema, isi seed, dan verifikasi**

```bash
npm run db:up       # cek koneksi
npm run db:init     # schema.sql + seed.sql
npm run db:verify   # cek konsistensi data demo
```

**5. Jalankan**

```bash
npm run dev         # web + API sekaligus
```

- Web: <http://localhost:5173>
- Cek API: <http://localhost:5173/api/health>

**Database lama** (dibuat sebelum ada chat pribadi): jika muncul error `Table '...private_chats' doesn't exist`, jalankan `npm run db:migrate:chat`. Data yang ada tetap dipertahankan.

### Cara B: Docker Compose

```bash
cp .env.docker.example .env.docker
```

Di `.env.docker`, set `MYSQL_DATABASE=panenbridge`, ganti user serta password, dan samakan nilainya pada `DATABASE_URL` (host tetap `db`).

```bash
docker compose up --build -d
docker compose exec app npm run db:up
docker compose exec app npm run db:init
docker compose exec app npm run db:verify
```

Buka <http://localhost:5173>. `docker compose down` menghentikan container; `docker compose down -v` juga **menghapus seluruh data database**. Panduan lengkap: [docs/RUN_LOCAL.md](docs/RUN_LOCAL.md).

### Cara C: database remote (Railway, MySQL hosting lain)

Cukup arahkan `DATABASE_URL` ke database remote, termasuk nama database yang diberikan provider (mis. `railway`):

```bash
DATABASE_URL=mysql://USER:PASSWORD@HOST:PORT/NAMA_DATABASE
```

```bash
npm run db:up       # cek koneksi + status TLS
npm run db:init     # schema + seed ke database di URL
npm run db:verify
```

- Host selain loopback/Docker `db` otomatis memakai TLS, sehingga login `caching_sha2_password` (MySQL 8+) berjalan tanpa `allowPublicKeyRetrieval`.
- Sertifikat self-signed (umum di Railway) diterima dalam mode terenkripsi; isi `MYSQL_SSL_CA` bila ingin verifikasi penuh.
- Database yang sudah ada tidak perlu hak `CREATE DATABASE` — `db:init` melewati langkah itu bila database sudah tersedia.
- Server remote yang tidak mendukung TLS: set `MYSQL_SSL=false` dan `MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL=true` (koneksi **tidak terenkripsi**).
- Saat deploy, isi variabel lewat environment provider; jangan commit `.env` yang berisi kredensial remote.

### Cara D: Vercel + MySQL remote

Vercel menyajikan frontend hasil `vite build` (`dist/`) dan API Hono lewat satu Vercel Function, `api/dispatch.ts`. `vercel.json` mengarahkan semua `/api/*` ke dispatcher sambil mempertahankan path aslinya; fallback SPA hanya menangani rute non-API.

1. Siapkan database MySQL remote (Railway, Aiven, atau provider lain), lalu isi schema + seed dari lokal dengan `DATABASE_URL` mengarah ke database remote:

   ```bash
   npm run db:init
   npm run db:verify
   ```

2. Di Project Settings Vercel, tambahkan Environment Variables:
   - `DATABASE_URL` (wajib, host remote — TLS aktif otomatis)
   - `MYSQL_CONNECTION_LIMIT=2`
   - `MYSQL_SSL_CA` bila perlu verifikasi penuh (isi **PEM langsung**, bukan path file)
   - `APP_ORIGIN=https://<domain-vercel>` (opsional; request same-origin sudah diizinkan)
   - `VITE_WHATSAPP_NUMBER` bila dipakai frontend
3. Deploy dengan import repo GitHub (framework preset **Vite**); `vercel.json` mengatur `npm run build`, output `dist`, dispatcher `/api/*`, serta fallback SPA untuk rute seperti `/login`.
4. Verifikasi: `GET /api/health` mengembalikan JSON, login berhasil, satu alur database berjalan, dan refresh di rute dalam tidak 404.

Catatan:

- Jangan set `COOKIE_SECURE=false` di production HTTPS; `PORT` tidak dipakai di Vercel.
- Perubahan Environment Variables di Vercel baru berlaku setelah redeploy.
- `DATABASE_URL` yang kosong/tidak valid tidak lagi mematikan `/api/health` (pool dibuat saat pertama dipakai), tetapi endpoint yang memakai database akan gagal dengan error di Runtime Logs.
- Rate limit login masih in-memory per instance function (best-effort).
- `db:init` menghapus dan membuat ulang tabel — jangan dijalankan ke database berisi data production.
- Untuk uji lokal dengan runtime Vercel: `npx vercel dev`.

### Perintah lain

| Perintah | Fungsi |
|---|---|
| `npm run dev:web` / `npm run dev:api` | Jalankan salah satu (`dev:api` tanpa auto-reload) |
| `npm run typecheck` / `npm test` | Cek tipe / unit test |
| `npm run build` | Typecheck dan build ke `dist/` |
| `npm run serve` | Sajikan `dist/` dan API dari port 8787 |
| `npm run db:reset` | Drop database lalu `db:init` |

## Demo Mode

Tidak ada flag khusus: demo mode adalah database yang sudah diisi `npm run db:init`. Setelah itu buka `/login` dan pilih akun.

**Password semua akun demo:** `Demo1234!`

| Peran | Email | Aktor fiktif |
|---|---|---|
| Pembeli | `buyer@demo.panenbridge.id` | Nusantara Fresh Export |
| Pemasok | `tani.makmur@demo.panenbridge.id` | Tani Makmur |
| Pemasok | `sejahtera@demo.panenbridge.id` | Kelompok Tani Sejahtera |
| Pemasok | `agro.mandiri@demo.panenbridge.id` | Koperasi Agro Mandiri |
| Mitra layanan | `qc@demo.panenbridge.id` | FreshCheck QC Services |
| Mitra layanan | `hub@demo.panenbridge.id` | AgroHub Collection Center |
| Mitra layanan | `logistik@demo.panenbridge.id` | CV Logistik Tani |
| Mitra layanan | `pengering@demo.panenbridge.id` | CV Pengering Nusantara |
| Admin | `admin@demo.panenbridge.id` | Admin PanenBridge (ketik manual, tidak ada di daftar) |

> Kredensial ini publik dan **hanya untuk development**. Aplikasi belum memiliki pengaman yang menolak akun demo di production. Jangan jalankan seed pada server production.

**Data contoh:** 3 permintaan cabai merah (satu skenario aktif 2.000 kg dengan 1.820 kg lolos mutu), 6 penawaran pemasok, 5 batch, 5 inspeksi, 3 booking layanan, group chat, dan rating.

**Yang bisa dicoba**

1. Masuk sebagai pembeli, buka permintaan 2.000 kg, lihat kontribusi, bukti mutu, layanan, dan chat.
2. Untuk mencoba alur pemasok dari awal, **buat permintaan baru** sebagai pembeli. Seed tidak menyediakan permintaan yang masih menerima kontribusi.
3. Masuk sebagai pemasok, ajukan kontribusi, lalu setujui sebagai pembeli dan konfirmasi komitmen sebagai pemasok.
4. Masuk sebagai mitra yang dipilih pada permintaan, kirim penawaran harga, lalu jalankan booking setelah disetujui.

**Keterbatasan demo**

- Tanggal pada seed tetap (sekitar Desember 2026), sehingga agenda dan tenggat bisa terlihat sudah lewat.
- Pilihan wilayah membutuhkan koneksi internet ke wilayah.id.
- Tidak ada pembayaran, pendaftaran akun, atau input inspeksi lewat UI.
- Untuk mengulang dari awal, jalankan `npm run db:init` lagi.

## Roadmap

### Implemented

- Login berbasis peran dan sesi server
- Permintaan pembeli, PanenPool, penawaran, dan komitmen pemasok
- Pencarian dan filter permintaan menurut judul, wilayah, dan jumlah
- Direktori mitra, penawaran harga layanan, booking, dan laporan
- Group chat, riwayat, rating, notifikasi dalam aplikasi, ringkasan admin

### In Progress (sebagian tersedia)

- Batch dan inspeksi: API tersedia, halaman input belum ada
- Transparansi harga: rentang target dan harga per kg ada, pembanding harga pasar belum
- Profil: tampilan tersedia, penyimpanan perubahan belum
- Form "Join": tampilan tersedia, pengiriman belum

### Planned

- Pendaftaran dan verifikasi akun
- Pencarian berbasis lokasi dan jarak
- Supply-demand matching
- Manajemen pesanan dan pembelian massal berulang
- Koordinasi dan pelacakan logistik
- Dashboard analitik
- Konfigurasi deployment production dan pengaman akun demo

## Dokumentasi & Kontribusi

| Dokumen | Isi |
|---|---|
| [Spesifikasi produk](docs/PANENBRIDGE_PRODUCT_SPEC.md) | Definisi produk dan MVP: apa yang dibangun dan aturannya |
| [Roadmap MVP](docs/PANENBRIDGE_MVP_ROADMAP.md) | Rencana implementasi per fase, changelog, dan progres |
| [Menjalankan dengan Docker](docs/RUN_LOCAL.md) | Panduan menjalankan app dan MySQL lewat Docker Compose |

- Copy landing page berada di `src/content/landing.ts`, token warna di `src/styles/tokens.css`.
- Jangan commit `.env`, `.env.docker`, atau kredensial.
- Sebelum mengirim perubahan: `npm run typecheck && npm test && npm run build`.

## License

[MIT](LICENSE)
