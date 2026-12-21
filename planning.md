# Landing Page PanenBridge — Rencana Eksekusi

> **Dokumen:** `planning.md` (acuan eksekusi utama)
> **Acuan strategi:** `analysis.md` (keputusan **D1–D12**, pertanyaan terbuka **Q1–Q14**, bagian **S01–S12**)
> **Konteks persisten:** `checkpoint.md`
> **Sumber kebenaran produk:** `PANENBRIDGE_PRODUCT_SPEC.md` ("PRD")
> **Status:** Draf untuk persetujuan manusia. **Tidak ada implementasi yang boleh dimulai sebelum tim menyetujui rencana ini.**

Terminologi: **WS-A…WS-D** = empat alur kerja (§8). **P0–P6** = fase pengembangan (§11). Prioritas fitur **P0/P1/P2** (analysis §15.3) berbeda dari fase; fase selalu ditulis "Fase 0…6" dalam prosa.

---

## 1. Tujuan proyek

1. Menghasilkan **landing page publik siap kompetisi** untuk PanenBridge yang meyakinkan pembeli, pemasok, dan penyedia layanan untuk bergabung ke dalam ekosistem.
2. Mengomunikasikan tiga modul (PanenPool, PanenProof, PanenPartner) sebagai **satu alur kerja yang terhubung**, didemonstrasikan dengan skenario ilustratif cabai merah 2.000 kg.
3. Mengonversi minat menjadi **pengiriman formulir "Join PanenBridge" berbasis peran** (analysis D3).
4. Tetap **kredibel**: tanpa bukti rekaan; semua data demo diberi label; PanenProof tidak pernah disajikan sebagai sertifikat.
5. Memungkinkan **empat orang bekerja secara paralel** tanpa inkonsistensi visual atau copy.

**Keberhasilan = ** semua daftar periksa evaluasi di §17 dan §18 lolos.

## 2. Batas cakupan

| Dalam cakupan | Di luar cakupan |
|---|---|
| Situs landing page satu halaman, bagian S01–S12 | Autentikasi, registrasi, login |
| Navigasi anchor, tata letak responsif | Dasbor Buyer/Supplier/Provider/Admin (hanya mockup statis yang diberi tag) |
| Data demo pusat + walkthrough interaktif (state frontend) | Logika RFQ, penawaran, pool, batch, pemesanan |
| Mockup ilustratif (diberi tag) | Basis data, logika bisnis backend, admin |
| FAQ, tab audiens, bagian trust | Pembayaran, peta, logistik, penilaian AI, pencarian |
| Formulir minat yang tervalidasi (pengiriman sesuai Q4) | Rute/halaman tambahan (kecuali disetujui) |
| Aksesibilitas, performa, QA, paket presentasi | Metrik, logo, testimoni, sertifikasi rekaan |

Setiap perubahan cakupan memerlukan permintaan perubahan tertulis yang disetujui koordinator dan dicatat di `checkpoint.md`.

---

## 3. Sitemap / struktur bagian landing page final

Satu URL `/` dengan anchor berikut (final, sesuai analysis §13):

| ID | Bagian | Anchor | Prioritas fitur | Label nav |
|---|---|---|---|---|
| S01 | Navbar | — (sticky) | P0 | — |
| S02 | Hero | `#top` | P0 | — |
| S03 | Problem | `#problem` | P0 | Problem |
| S04 | Ecosystem (3 modul) | `#ecosystem` | P0 | Modules |
| S05 | How It Works (walkthrough) | `#how-it-works` | P0 | How It Works |
| S06 | Product Preview (mockup) | `#preview` | P1 (sangat direkomendasikan) | Preview |
| S07 | Audiences (tab) | `#audiences` | P0 | Who It's For |
| S08 | Trust & Transparency | `#trust` | P0 | Trust |
| S09 | Commodities | `#commodities` | P1 | — (tidak di nav) |
| S10 | FAQ | `#faq` | P0 | FAQ |
| S11 | Final CTA + formulir Join | `#join` | P0 | **Join PanenBridge** (tombol) |
| S12 | Footer | `#contact` (blok kontak) | P0 | — |

**Item navbar (maks 6 + CTA):** Modules · How It Works · Who It's For · Trust · FAQ · **Join PanenBridge**. Tanpa Login.
Id anchor harus persis sesuai tabel ini; id tersebut merupakan bagian dari kontrak integrasi (§16).

---

## 4. Matriks implementasi fitur

| Fitur | Prioritas | Alur kerja (utama) | Bagian | Perilaku nyata diperlukan? | Sumber data |
|---|---|---|---|---|---|
| Navbar sticky + menu mobile | P0 | WS-D | S01 | Ya | content |
| Hero (copy, CTA, visual) | P0 | WS-C | S02 | CTA melakukan scroll | content |
| Kartu problem | P0 | WS-C | S03 | Tidak | content |
| Kartu modul + konektor | P0 | WS-C | S04 | Tidak (tautan melakukan scroll) | content |
| Stepper walkthrough + metrik | P0 | WS-D | S05 | **Ya (state)** | demoData |
| Mockup Product Preview | P1 | WS-B (desain) + WS-C (build) | S06 | Tidak — statis, diberi tag | demoData |
| Tab audiens + CTA peran | P0 | WS-D | S07 | **Ya** (tab, pemilihan peran awal) | content |
| Kartu trust + panel Is/Is-not | P0 | WS-C | S08 | Tidak | content |
| Strip komoditas | P1 | WS-C | S09 | Tidak | content (Q5) |
| Akordeon FAQ | P0 | WS-D | S10 | **Ya** | content |
| Formulir Join | P0 | WS-D | S11 | **Ya** validasi; pengiriman sesuai Q4 | content + config |
| Footer | P0 | WS-C | S12 | Tautan melakukan scroll | content |
| Scroll-to-anchor + reduced-motion | P0 | WS-D | global | Ya | — |
| Scrollspy nav aktif | P1 | WS-D | S01 | Ya | — |
| Animasi scroll-reveal | P1 | WS-D | global | Ya, minimal | — |
| Transisi metrik | P1 | WS-D | S05 | Ya | — |
| Komponen tag demo | P0 | WS-C | S05,S06,S02 | Statis | content |

**Aturan:** tombol/tautan/tab/akordeon/kolom formulir harus memiliki perilaku yang bermakna atau tidak dirender. Mockup berupa gambar atau markup non-interaktif (`aria-hidden` jika dekoratif; tanpa tombol palsu yang dapat difokuskan).

---

## 5. Spesifikasi design system

**Sumber kebenaran tunggal:** file token dalam kode (path ditentukan di Fase 4, mis. `src/styles/tokens.*`) **plus** `design/design-system.md` (dimiliki WS-B). Tidak ada orang lain yang menambahkan warna, ukuran, radius, bayangan, atau font. Kebutuhan baru → permintaan perubahan ke WS-B.

> Tidak ada template referensi `design.md` yang diberikan. Struktur ini diturunkan dari PRD (§8, §9) dan rencana ini, bukan dari template eksternal mana pun.

### 5.1 Token warna

| Token | Hex | Penggunaan | Catatan |
|---|---|---|---|
| `--color-primary` | `#166534` | CTA utama, nav aktif, tautan | ≈7:1 pada putih |
| `--color-primary-hover` *(ditambahkan)* | `#14532D` | Hover tombol, latar footer | Nuansa lebih gelap dari Primary Forest |
| `--color-primary-soft` *(ditambahkan)* | `#DCFCE7` | Latar tint, tab terpilih, chip | |
| `--color-accent` | `#16A34A` | Ikon, aksen, isian progres, sukses | ≈3,3:1 pada putih — **bukan untuk teks kecil** |
| `--color-bg` | `#F8FAF7` | Latar halaman | |
| `--color-surface` | `#FFFFFF` | Kartu, panel, mockup | |
| `--color-text` | `#1E293B` | Teks utama | |
| `--color-muted` | `#64748B` | Teks sekunder ≥14px | ≈4,5:1 — borderline |
| `--color-muted-strong` *(ditambahkan)* | `#475569` | Teks sekunder kecil, keterangan | Kontras lebih aman |
| `--color-border` | `#E2E8F0` | Border, pemisah | |
| `--color-warning` | `#F59E0B` | Isian pending/perhatian | Gunakan dengan teks gelap + ikon; jangan pernah sebagai teks pada putih |
| `--color-warning-soft` *(ditambahkan)* | `#FEF3C7` | Latar pending | |
| `--color-danger` | `#DC2626` | Ditolak/galat | |
| `--color-danger-soft` *(ditambahkan)* | `#FEE2E2` | Latar ditolak | |
| `--color-on-primary` *(ditambahkan)* | `#FFFFFF` | Teks pada primary | |

Alasan penyempurnaan: penambahan berupa tint/nuansa dari rona yang sudah ada, diperlukan untuk status hover, badge status, dan teks kecil yang aksesibel; nilai PRD yang ada tidak diubah. **Semua rasio kontras bersifat perkiraan; WS-B harus memverifikasinya dengan pemeriksa kontras dan mencatat hasilnya di `design/design-system.md`.**

Pemetaan status (satu gaya badge, label + ikon + warna): *Passed* = accent/primary-soft; *Partially passed / Pending* = warning-soft; *Rejected* = danger-soft; *Demo* = border netral dengan label.

### 5.2 Tipografi
- Maksimum **dua** keluarga font (PRD §9.3). Direkomendasikan: sans humanis untuk heading + sans netral untuk isi, keduanya dengan fallback stack yang kuat; WS-B memfinalkan di Fase 3 (kandidat pasangan: Plus Jakarta Sans + Inter — hanya rekomendasi, tunduk pada lisensi/performa).
- Skala (desktop / mobile, ukuran px/line-height): Display 48/56 · 36/44 — H2 36/44 · 28/36 — H3 22/30 · 20/28 — H4 18/26 — Body 16/26 — Small 14/22 — Caption 12/18 (hanya untuk tag/label).
- Bobot: heading 700 (H2/H3 600 diizinkan), isi 400, penekanan 500/600. Panjang baris maks ≈ 65–75 karakter untuk paragraf.
- Eyebrow: 12–13px, huruf kapital, letter-spacing 0,06em, `--color-primary`.

### 5.3 Spasi, tata letak, bentuk
- **Skala spasi (basis 4px):** 4, 8, 12, 16, 24, 32, 48, 64, 96. Gunakan hanya ini.
- **Padding vertikal bagian:** 64 (mobile) / 96 (≥lg). Jarak heading-bagian ke konten: 32–48.
- **Kontainer:** maks 1200px; padding horizontal 16 / 24 / 32 (mobile / md / lg).
- **Grid:** 4 kolom (mobile), 8 kolom (md), 12 kolom (lg+); gutter 16 / 24.
- **Breakpoint:** sm 640 · md 768 · lg 1024 · xl 1280. Lebar uji wajib: 360–390, 768, 1280–1440 (PRD §9.5).
- **Radius:** sm 6 (tag) · md 8 (tombol, input) · lg 12 (kartu, bingkai mockup) · full (badge/pill). Tidak lebih besar.
- **Bayangan (hanya dua):** `sm` = `0 1px 2px rgba(15,23,42,.06)`; `md` = `0 4px 12px rgba(15,23,42,.08)` (bingkai mockup, hover). Utamakan border daripada bayangan.
- **Gradien:** tidak ada, kecuali paling banyak satu wash latar halus di hero (keputusan WS-B).
- **Gerak:** 150–250ms ease-out; fade/translate ≤ 16px; semuanya dinonaktifkan di bawah `prefers-reduced-motion`.

### 5.4 Ikon dan citra
- Satu set ikon outline (gaya Lucide, grid 24px, stroke 1,75, `currentColor`). Tanpa campuran pustaka ikon, tanpa emoji sebagai ikon.
- Citra sesuai PRD §9.4: pertanian, pengumpulan, pengemasan, QC yang autentik. Rasio crop konsisten (16:9 hero/mockup, 4:3 kartu), terkompresi, teks `alt` pada gambar informatif. Komponen placeholder netral untuk gambar yang hilang. **Gambar tidak pernah membawa informasi yang tidak juga ada dalam teks.** Lisensi dicatat (Q7).

### 5.5 Aturan konsistensi desain
1. Satu gaya kartu (surface, border 1px, radius lg, padding 24, tanpa bayangan) dengan varian hanya seperti yang tercantum di §6.
2. Satu sistem tombol (§6.2). Satu sistem badge. Satu tag demo.
3. Pola yang sama untuk konten yang sama: set tiga item → grid kartu; berurutan → stepper; Q&A → akordeon; data → tabel/kartu metrik.
4. Tanpa spasi, font, warna, gradien, radius, atau animasi sekali pakai yang sembarangan.
5. Hindari pola marketplace konsumen (keranjang, baris bintang, chip harga, banner promo).

---

## 6. Spesifikasi komponen yang dapat digunakan ulang

Format per komponen: **Tujuan · Struktur · Varian · Hierarki konten · Perilaku · Responsif · Aturan penggunaan ulang.**

### 6.1 Navbar (S01)
- **Tujuan:** orientasi + CTA utama yang persisten.
- **Struktur:** logo/wordmark (kiri) · tautan anchor · tombol utama (kanan). Mobile: logo + tombol menu (+ CTA di dalam menu dan opsional terlihat).
- **Varian:** atas (transparan/bg) dan ter-scroll (surface + border-bottom).
- **Hierarki:** logo > CTA > tautan.
- **Perilaku:** sticky; smooth scroll ke anchor (instan di bawah reduced-motion); scrollspy mengatur `aria-current="location"` (P1); menu mobile adalah disclosure dengan Esc untuk menutup, manajemen fokus, menutup saat tautan diklik.
- **Responsif:** tautan runtuh < lg ke dalam menu; target ≥44px.
- **Penggunaan ulang:** instans tunggal.

### 6.2 Tombol
- **Primary** (terisi `--color-primary`, teks putih, hover `--color-primary-hover`), **Secondary** (border 1px primary, transparan), **Ghost/Text** (teks + panah). Ukuran: md (44px), lg (52px hero/CTA).
- Status: default, hover, focus-visible (ring 2px + offset 2px), active, disabled, loading (formulir).
- Aturan: ≤1 primary per viewport; label berupa kata kerja; label primary yang sama di mana-mana: **"Join PanenBridge"**.

### 6.3 Hero (S02)
- **Struktur:** eyebrow (tagline brand) · H1 · subheadline · grup CTA · microcopy · visual (kanan di desktop, di bawah di mobile).
- **Varian:** tidak ada. Visual = panel produk tersusun dengan tag demo *atau* foto berlisensi + overlay panel (keputusan Fase 3).
- **Perilaku:** CTA melakukan scroll. Tanpa media yang diputar otomatis.
- **Responsif:** satu kolom < lg; H1 diskalakan 36→48.

### 6.4 Heading bagian
- Eyebrow + H2 + lead (≤ 2 baris). Rata kiri secara default; varian rata tengah hanya untuk S03/S04/S11. Digunakan seragam di semua bagian.

### 6.5 Kartu fitur (S03, S08)
- Ikon · judul (H3) · isi (≤ 140 karakter) · catatan opsional. Varian: *problem*, *principle*. Tanpa tautan kecuali diperlukan. Tinggi sama dalam satu baris; 3-kolom → 1-kolom di mobile.

### 6.6 Kartu modul (S04)
- Nama modul · **baris pertanyaan** ("Who supplies the demand?") · deskripsi · 2–3 poin kunci · panah konektor ke kartu berikutnya (desktop) / panah ke bawah (mobile). Aksen visual per modul hanya lewat ikon (sistem warna yang sama). Tautan teks opsional "See it in the walkthrough" → `#how-it-works`.

### 6.7 Kartu audiens / tab (S07)
- Daftar tab (Buyers · Suppliers · Service Partners) + panel: headline · 3–4 poin manfaat dengan ikon · langkah singkat "apa yang Anda lakukan di PanenBridge" · CTA peran **"Join as {Role}"**.
- Perilaku: ARIA tabs (tombol panah, Home/End), URL tidak berubah; CTA melakukan scroll ke `#join` dan memilih peran sebelumnya. Mobile: tab menjadi pill yang dapat di-scroll horizontal atau akordeon (WS-B memutuskan; jaga ARIA tetap benar).

### 6.8 Kartu statistik / metrik kuantitas (S05, S06)
- Label (Committed / Received / QC-Passed) · nilai (kg) · bilah (nilai/target) · keterangan. **Ketiganya selalu berdampingan atau bertumpuk; tidak pernah digabung.** Varian: *neutral*, *pending* (arsir/outline), *complete*. Menyertakan nilai teks sehingga warna tidak pernah menjadi satu-satunya petunjuk. Format angka: `2,000 kg` (Inggris). Pembagian dengan nol dijaga.

### 6.9 Tabel (batch / kontribusi) (S05, S06)
- Baris header, ≤ 6 kolom: Supplier/Batch · Received · Passed · Rejected · badge Result. Baris total dicetak tebal. Mobile: tata letak kartu-per-baris atau scroll horizontal dalam kontainer (halaman itu sendiri tidak pernah ter-scroll ke samping). `<table>` semantik dengan `<caption>` (tersembunyi secara visual tidak apa-apa).

### 6.10 Stepper alur kerja (S05)
- 5 langkah; masing-masing = nomor · judul · deskripsi satu baris. Status: active/complete/upcoming. Klik/keyboard memilih; kontrol "Previous/Next". Panel metrik yang terhubung diperbarui dari `demoData`. Mobile: stepper/timeline vertikal; panel metrik sticky di bawah atau bertumpuk di bawah langkah aktif.
- Live region mengumumkan perubahan langkah (`aria-live="polite"`).

### 6.11 Timeline (varian)
- Rendering vertikal dari stepper yang sama untuk mobile; data yang sama, label yang sama. Bukan komponen terpisah dengan kontennya sendiri.

### 6.12 Bingkai mockup produk (S02/S06)
- Bingkai browser/aplikasi netral (radius lg, border, bayangan md) berisi **panel statis yang didesain**; **tag persisten "Illustrative preview — demo data"** di kanan atas; `role="img"` + alt deskriptif, atau `aria-hidden` jika duplikat dalam teks. Tanpa elemen yang dapat difokuskan di dalamnya.
- Varian: Pool (3 bilah + tabel) · Proof (tabel batch + chip penafian) · Partner (kartu penyedia).

### 6.13 Tag demo / chip penafian
- Pill kecil: "Demo data" / "Illustrative preview — demo data". Border netral, teks muted-strong, ikon info. Wajib di mana pun angka demo muncul.

### 6.14 Banner CTA (S11)
- Heading · isi · tombol utama · tautan teks sekunder opsional, kemudian formulir (6.15) baik di dalam maupun di sampingnya. Varian latar gelap/primary diizinkan satu kali.

### 6.15 Formulir Join (S11)
- Kolom: Name · Organisation · Work email · Role (kartu radio: Buyer / Supplier / Service Partner dengan deskripsi satu baris) · "What do you work with?" · Message (opsional).
- Perilaku: label terikat ke input; galat inline di dekat kolom; validasi wajib + format email; submit menonaktifkan saat mengirim; status sukses dan galat; honeypot atau yang setara sebagai penjaga spam jika endpoint nyata ada; peran dipilih sebelumnya dari CTA audiens; **tidak berpura-pura terkirim dalam mode demo** (pesan "Demo mode" yang eksplisit).

### 6.16 Akordeon FAQ (S10)
- Tombol dengan `aria-expanded`/`aria-controls`; satu-atau-banyak terbuka (putuskan sekali); dapat dioperasikan keyboard; item pertama terbuka opsional; jawaban ≤ 80 kata; dapat menautkan ke anchor.

### 6.17 Footer (S12)
- Logo + tagline · tautan anchor · blok kontak (**hanya kanal yang dikonfirmasi, Q3**) · catatan "contoh ilustratif" · hak cipta. Latar `--color-primary-hover` dengan teks terang, atau surface; WS-B memutuskan.

### 6.18 Badge status & bilah progres
- Badge: ikon + teks + warna, pill. Progres: nilai/target dengan persentase tekstual; pola arsir untuk "pending".

---
EOF
wc -l /mnt/user-data/outputs/planning.id.md 
## 7. Persyaratan serah terima konten dan copywriting

WS-A menyerahkan copy sebagai **satu sumber konten terstruktur** (mis. `content/landing.*`, format ditentukan di Fase 4 oleh stack; sampai saat itu `content/landing.md` dengan key yang stabil). Aturan:

1. **Key per bagian:** `S02.eyebrow`, `S02.h1`, `S02.sub`, `S02.cta.primary`, … Setiap string yang terlihat memiliki key. Tidak ada copy yang ditulis langsung di komponen (kecuali simbol yang murni dekoratif).
2. **Batas panjang:** H1 ≤ 80 karakter · H2 ≤ 60 · lead ≤ 160 · judul kartu ≤ 40 · isi kartu ≤ 140 · label CTA ≤ 24 · jawaban FAQ ≤ 80 kata · microcopy tombol/label ≤ 3 kata jika memungkinkan.
3. **Istilah kanonik (jangan divariasikan):** PanenPool, PanenProof, PanenPartner · "request" (padanan: RFQ — Request for Quotation) · "contribution" (porsi yang ditawarkan pemasok) · "batch" · "service partner" (dalam copy publik; `service_provider` hanya dalam data) · "Committed / Received / QC-Passed quantity" · "illustrative / demo data".
4. **Pernyataan wajib dan redaksi persis:** PanenProof — "PanenProof records are operational inspection records. They are not export certificates or phytosanitary certification." · Tag demo — "Illustrative preview — demo data" · Verifikasi vs rating — "Verification status and ratings are separate."
5. **Dilarang:** statistik, nama pelanggan/mitra, testimoni, "dipercaya oleh", "tersertifikasi/dijamin/pemasok terverifikasi" sebagai fakta saat ini, janji akses ekspor, klaim pendapatan/dampak, harga, klaim data real-time.
6. **File data demo** (`demoData`, sumber tunggal): target 2.000 kg; penawaran A/B/C = 500/700/800; received/passed/rejected per batch = (500/470/30), (700/700/0), (800/650/150); total 2.000 / 1.820 / 180; tingkat kelulusan 91%; tabel status langkah walkthrough (analysis §13.2). Semua angka diturunkan dalam kode atau diperiksa keras oleh tes; diberi label demo.
7. **Tinjauan:** setiap key copy memiliki `status: draft | reviewed | approved`; persetujuan koordinator menjadi gerbang "copy freeze" (§11).
8. **Catatan serah terima:** daftar item copy yang belum terselesaikan, pertanyaan terbuka yang tersentuh, dan klaim apa pun yang memerlukan validasi manusia.

---

## 8. Rincian alur kerja empat orang

Orang tidak disebutkan namanya; koordinator yang menugaskan. Alur kerja didefinisikan menurut **kepemilikan artefak**, bukan orang, sehingga satu orang dapat memegang lebih dari satu jika tim kekurangan tenaga.

### WS-A — Strategi Bisnis, Konten & Copywriting
1. **Tanggung jawab:** menjaga konsistensi strategi; memiliki seluruh copy, nilai data demo, FAQ, microcopy, tinjauan klaim; memelihara `analysis.md`.
2. **Tugas:** A1–A8 (§12).
3. **Keluaran yang diharapkan:** `content/landing.*`, spesifikasi `demoData`, FAQ, pustaka microcopy, log risiko klaim, narasi presentasi (Fase 6).
4. **Ketergantungan:** persetujuan D1–D12; jawaban atas Q1, Q3–Q5, Q7, Q9.
5. **Memiliki:** `docs/analysis.md`, `content/*`, `src/data/demoData*` (nilai), `docs/claims-log.md`.
6. **Kolaborasi:** memberi WS-B batas panjang & istilah kanonik; menerima kendala tata letak; menyediakan pesan validasi untuk WS-D.
7. **Definisi Selesai:** setiap key terisi dan disetujui; tidak ada klaim terlarang; angka demo konsisten; bahasa konsisten; semua copy yang bergantung pada Q diberi tanda.
8. **Risiko tumpang tindih:** copy diedit langsung di komponen oleh orang lain → dilarang; kirim permintaan perubahan.
9. **Serah terima:** file konten + changelog + daftar string yang berubah sejak serah terima terakhir.

### WS-B — Desain UI/UX & Design System
1. **Tanggung jawab:** token desain, spesifikasi komponen, tata letak bagian, mockup (panel S06), aset, desain aksesibilitas.
2. **Tugas:** B1–B9.
3. **Keluaran yang diharapkan:** `design/design-system.md`, token, spesifikasi tata letak/wireframe bagian (S01–S12) pada tiga breakpoint, desain panel mockup, set ikon/gambar, laporan kontras.
4. **Ketergantungan:** IA dari Fase 2; batas panjang copy dari WS-A.
5. **Memiliki:** `design/*`, file token (otoritas persetujuan), `public/assets/*` (dengan log lisensi).
6. **Kolaborasi:** meninjau keluaran WS-C/WS-D terhadap spesifikasi pada setiap siklus integrasi (QA desain).
7. **Definisi Selesai:** setiap komponen di §6 dispesifikasikan dengan status dan aturan responsif; token dibekukan dan diberi versi; mockup final; kontras terverifikasi; aset dioptimalkan dan berlisensi.
8. **Risiko tumpang tindih:** desainer dan pembangun sama-sama menyesuaikan gaya → **token/komponen berubah hanya melalui permintaan perubahan yang disetujui WS-B**.
9. **Serah terima:** `design-system.md` berversi (tag versi token mis. `tokens v1.0`) + spesifikasi per bagian + manifes aset.

### WS-C — Arsitektur Halaman & Komponen yang Dapat Digunakan Ulang
1. **Tanggung jawab:** audit/penyiapan repositori, struktur proyek, implementasi token, primitif UI, komposisi bagian statis S01–S12, pengaitan konten.
2. **Tugas:** C1–C9.
3. **Keluaran yang diharapkan:** halaman berjalan dengan semua bagian statis dan responsif; pustaka primitif; rendering berbasis konten.
4. **Ketergantungan:** pembekuan token Fase 3; konten v1.
5. **Memiliki:** `src/components/ui/*`, `src/components/sections/*`, layout, routing/anchor, konfigurasi build.
6. **Kolaborasi:** mengekspos slot/props untuk komponen interaktif WS-D; hanya mengonsumsi key konten.
7. **Definisi Selesai:** semua bagian P0 dirender dari konten; sesuai spesifikasi desain; tanpa copy/warna yang ditulis langsung; lint/type/build bersih.
8. **Risiko tumpang tindih:** mengedit komponen interaktif milik WS-D → gunakan placeholder yang disepakati.
9. **Serah terima:** branch/PR dengan daftar komponen, dokumentasi props, celah yang diketahui.

### WS-D — Interaksi, Integrasi, Optimasi Responsif & QA
1. **Tanggung jawab:** komponen interaktif, logika formulir, perilaku scroll, perilaku aksesibilitas, penyetelan responsif, pemilik integrasi, QA, performa, kesiapan presentasi, pembaruan `checkpoint.md` setelah merge.
2. **Tugas:** D1–D10.
3. **Keluaran yang diharapkan:** stepper, tab, akordeon, menu mobile, formulir, scrollspy, reveal, laporan QA, build final, dukungan skrip demo.
4. **Ketergantungan:** kerangka WS-C; spesifikasi WS-B; copy/data demo WS-A.
5. **Memiliki:** `src/components/interactive/*`, `src/lib/*` (validasi formulir, scroll), `qa/*`, branch integrasi, pembaruan status `docs/checkpoint.md`.
6. **Kolaborasi:** menjalankan checkpoint integrasi; mengajukan isu QA desain dan QA copy ke pemiliknya.
7. **Definisi Selesai:** setiap elemen interaktif berfungsi dengan keyboard + sentuh; nol galat konsol; daftar periksa QA (§17) lolos; build dapat di-deploy.
8. **Risiko tumpang tindih:** mengerjakan ulang tata letak bagian milik WS-C → minta perubahan melalui isu.
9. **Serah terima:** laporan QA, daftar isu yang diketahui, catatan deployment.

---

## 9. Matriks tanggung jawab dan kepemilikan

**A = Accountable/menyetujui · R = Responsible/mengedit · C = Consulted · I = Informed**

| Artefak | WS-A | WS-B | WS-C | WS-D |
|---|---|---|---|---|
| `analysis.md` | A/R | C | I | I |
| `planning.md` | C | C | C | C (**Koordinator menyetujui**) |
| `checkpoint.md` | C | C | C | R (memperbarui) / **Koordinator A** |
| Copy / `content/*` | A/R | C | I | I |
| Nilai data demo | A/R | C | C | C |
| Token desain | C | A/R (nilai) | R (impl. kode) | I |
| `design/design-system.md`, spesifikasi | C | A/R | C | C |
| Aset (gambar/ikon) | C | A/R | C | I |
| Primitif UI | I | A (tinjauan) | R | C |
| Bagian statis S01–S12 | C | A (tinjauan) | R | C |
| Komponen interaktif | C | C | C | A/R |
| Logika & validasi formulir | C (pesan) | C | I | A/R |
| Laporan QA | C | C | C | A/R |
| Branch/rilis integrasi | I | I | C | A/R (merge), **Koordinator menyetujui** |

---

## 10. Ketergantungan

```
Persetujuan rencana (manusia)
   ├─► Fase 1 (copy)            ─┐
   ├─► Fase 2 (IA/journey)       ├─► Copy v1 + IA ─► Fase 3b (spesifikasi komponen) ─┐
   └─► Fase 3a (PEMBEKUAN TOKEN) ─┘                                                ├─► Fase 4 (implementasi)
                                                                                   │        │
                                                              Copy freeze ◄────────┘        ▼
                                                                                      Fase 5 (interaksi + responsif)
                                                                                            │
                                                                                            ▼
                                                                                      Fase 6 (QA + persiapan kompetisi)
```

Aturan ketergantungan kunci:
- **Pembekuan token (Fase 3a) terjadi segera setelah persetujuan rencana**, paralel dengan Fase 1/2, karena token sudah ada dalam PRD. Ini menjamin tidak ada yang menciptakan gaya lebih awal.
- Fase 4 baru dimulai setelah token v1.0, copy v1, dan spesifikasi komponen untuk komponen P0 ada.
- Fase 5 dimulai saat kerangka statis WS-C telah di-merge.
- Pertanyaan terbuka Q1 (bahasa), Q4 (penanganan formulir), Q5 (komoditas) masing-masing menghambat sebagian Fase 1, 4, 5; default di analysis §18.4 berlaku jika manusia tidak menjawab.

---

## 11. Peta jalan pengembangan bertahap

> "Selesai" untuk sebuah fase memerlukan: kriteria penerimaan terpenuhi, catatan serah terima ditulis, `checkpoint.md` diperbarui, tinjauan koordinator lolos.

### Fase 0 — Analisis Produk dan Penguncian Cakupan
- **Tujuan:** memahami PRD, memisahkan landing page dari aplikasi penuh, mengunci cakupan, menghasilkan tiga dokumen perencanaan.
- **Aktivitas:** membaca PRD; analisis; perencanaan; checkpoint; audit repositori (hanya baca) jika repo ada; mengumpulkan keputusan D1–D12 dan pertanyaan Q1–Q14.
- **Alur kerja:** semua (tinjauan); dokumen disusun oleh agen analisis.
- **Ketergantungan:** PRD.
- **Keluaran:** `analysis.md`, `planning.md`, `checkpoint.md`; catatan audit repositori (jika repo ada).
- **Kriteria penerimaan:** pemisahan cakupan eksplisit; D1–D12 terdaftar; Q1–Q14 terdaftar dengan default; dokumen saling konsisten; koordinator menyetujui penguncian cakupan.
- **Potensi hambatan:** Q1/Q2/Q4 belum dijawab; stack tidak diketahui.
- **Checkpoint tinjauan:** **CP0 — Penguncian Cakupan** (persetujuan manusia atas D1–D12, default Q).
- **Status:** analysis/planning/checkpoint dihasilkan; **menunggu CP0**.

### Fase 1 — Strategi Bisnis, Pemasaran dan Copywriting
- **Tujuan:** copy final untuk S01–S12, FAQ, microcopy, spesifikasi data demo, tinjauan keamanan klaim.
- **Aktivitas:** menyempurnakan positioning; menulis semua key copy; pesan khusus audiens; FAQ; log klaim; copy terhadap batas panjang.
- **Alur kerja:** WS-A (pemimpin), WS-B (umpan balik panjang/tata letak).
- **Ketergantungan:** CP0; Q1, Q3, Q5, Q7, Q9 (atau default).
- **Keluaran:** `content/landing.*` (semua key), spesifikasi `demoData`, `claims-log.md`, microcopy.
- **Kriteria penerimaan:** setiap string yang terlihat memiliki key; tidak ada klaim terlarang; terminologi konsisten; angka demo konsisten dengan PRD §15; copy dalam batas; status `reviewed` pada semua key.
- **Potensi hambatan:** keputusan bahasa; daftar komoditas; detail kontak.
- **Checkpoint tinjauan:** **CP1 — Tinjauan Copy v1**; **Copy freeze** sebelum Fase 5.

### Fase 2 — Arsitektur Informasi dan User Journey
- **Tujuan:** mengunci urutan bagian, anchor, journey, dan inventaris interaksi.
- **Aktivitas:** peta journey per audiens; pemetaan bagian-ke-funnel; peta anchor/CTA; inventaris interaksi (apa yang berfungsi vs ilustratif); urutan konten mobile; struktur aksesibilitas (landmark, outline heading).
- **Alur kerja:** WS-B (pemimpin), WS-A, WS-C.
- **Ketergantungan:** CP0.
- **Keluaran:** `design/ia-and-journeys.md`; outline heading; peta anchor/CTA; inventaris interaksi.
- **Kriteria penerimaan:** sesuai §3; setiap CTA memiliki target; setiap elemen interaktif terdaftar dengan perilakunya; hierarki heading valid (satu H1).
- **Potensi hambatan:** perbedaan pendapat tentang urutan bagian.
- **Checkpoint tinjauan:** **CP2 — Persetujuan IA.**

### Fase 3 — Design System dan Spesifikasi UI/UX
- **Tujuan:** token dibekukan; spesifikasi komponen dan bagian; desain mockup; aset.
- **Aktivitas:** (3a) pembekuan token v1.0 termasuk verifikasi kontras; (3b) spesifikasi komponen §6 difinalkan; tata letak bagian pada 3 breakpoint; mockup S06; pemilihan dan lisensi ikon/gambar; pilihan tipografi.
- **Alur kerja:** WS-B (pemimpin), WS-C (kelayakan), WS-A (batas copy).
- **Ketergantungan:** CP0 (3a); CP2 + copy v1 (3b).
- **Keluaran:** `design/design-system.md` (+ file token), spesifikasi tata letak bagian, desain mockup, manifes aset, laporan kontras.
- **Kriteria penerimaan:** semua komponen §6 dispesifikasikan (status, responsif, a11y); token berversi; pasangan teks/latar terverifikasi AA; mockup mengikuti D7 (tiga metrik terpisah) dan membawa tag demo; aset dioptimalkan.
- **Potensi hambatan:** lisensi font; pengadaan gambar.
- **Checkpoint tinjauan:** **CP3a — Pembekuan token**, **CP3b — Persetujuan desain.**

### Fase 4 — Implementasi Landing Page
- **Tujuan:** halaman statis dan responsif dengan semua bagian dibangun dari token, primitif, dan konten.
- **Aktivitas:** audit dan penyiapan repositori; implementasi token; primitif; bagian statis S01–S12; pengaitan konten; slot placeholder untuk komponen interaktif; modul demoData.
- **Alur kerja:** WS-C (pemimpin), WS-D (modul demo data, pustaka validasi formulir, perkakas QA), WS-A/B mendukung.
- **Ketergantungan:** CP3a, CP3b (komponen P0), copy v1.
- **Keluaran:** halaman berjalan; pustaka komponen; rendering berbasis konten; lint/type/build lolos.
- **Kriteria penerimaan:** semua bagian P0 terlihat dan bergaya sesuai spesifikasi; tanpa copy/warna yang ditulis langsung; tanpa overflow horizontal pada 360px; landmark semantik; build/lint/type lolos; tanpa tombol yang tampak berfungsi palsu.
- **Potensi hambatan:** stack tidak diketahui/tidak sesuai; aset hilang.
- **Checkpoint tinjauan:** **CP4 — Tinjauan Kerangka** (QA desain + QA copy).

### Fase 5 — Interaksi dan Optimasi Responsif
- **Tujuan:** membuat halaman berperilaku: walkthrough, tab, akordeon, menu, formulir, scroll; menyetel semua breakpoint.
- **Aktivitas:** komponen interaktif; pengiriman formulir sesuai Q4; scrollspy; animasi reveal/metrik (P1) dengan reduced-motion; perilaku aksesibilitas; performa (gambar, font); pemolesan responsif.
- **Alur kerja:** WS-D (pemimpin), WS-C, WS-B (QA desain).
- **Ketergantungan:** CP4; copy freeze.
- **Keluaran:** halaman interaktif penuh; formulir berfungsi sesuai Q4; responsif terverifikasi.
- **Kriteria penerimaan:** walkthrough menampilkan tiga metrik yang benar per langkah; tab/akordeon/menu dapat diakses keyboard; validasi dan status formulir; CTA memilih peran sebelumnya; reduced-motion dihormati; tanpa galat konsol.
- **Potensi hambatan:** persetujuan endpoint formulir (Q4).
- **Checkpoint tinjauan:** **CP5 — Tinjauan Interaksi.**

### Fase 6 — Quality Assurance dan Persiapan Kompetisi
- **Tujuan:** memverifikasi kualitas, klaim, dan aksesibilitas; menyiapkan presentasi.
- **Aktivitas:** daftar periksa QA (§17); lintas browser/perangkat; audit aksesibilitas; audit performa; audit klaim; deployment; paket presentasi: pitch 60 detik, skrip demo 3–5 menit, Q&A (termasuk hipotesis model pendapatan), cadangan (salinan offline/tangkapan layar).
- **Alur kerja:** WS-D (pemimpin), semua.
- **Ketergantungan:** CP5.
- **Keluaran:** laporan QA, build final/URL ter-deploy, paket presentasi, `checkpoint.md` final.
- **Kriteria penerimaan:** §17 dan §18 lolos; nol cacat P0; persetujuan koordinator.
- **Potensi hambatan:** perubahan konten yang terlambat; hosting.
- **Checkpoint tinjauan:** **CP6 — Persetujuan Rilis.**

---

## 12. Rincian tugas terperinci

| ID | Fase | Tugas | Keluaran | Bergantung pada |
|---|---|---|---|---|
| A1 | 1 | Memfinalkan pernyataan positioning & penggunaan tagline | Teks disetujui | CP0 |
| A2 | 1 | Menulis copy hero, problem, ecosystem | Key konten S02–S04 | A1 |
| A3 | 1 | Menulis copy walkthrough + spesifikasi data demo | Key S05 + demoData | A1 |
| A4 | 1 | Menulis copy audiens (3 peran) | Key S07 | A1 |
| A5 | 1 | Menulis copy trust, komoditas, footer | S08, S09, S12 | Q5, Q9 |
| A6 | 1 | Menulis FAQ + microcopy + pesan formulir | Key S10, S11 | A1 |
| A7 | 1/6 | Log klaim & QA copy | `claims-log.md` | A2–A6 |
| A8 | 6 | Pitch, skrip demo, Q&A | Paket presentasi | CP5 |
| B1 | 3a | Pembekuan token v1.0 + laporan kontras | Token, laporan | CP0 |
| B2 | 2 | Journey, peta anchor/CTA, inventaris interaksi | `ia-and-journeys.md` | CP0 |
| B3 | 3 | Pilihan tipografi + lisensi | Spesifikasi font | B1 |
| B4 | 3 | Spesifikasi komponen (§6) | `design-system.md` | B1, B2 |
| B5 | 3 | Tata letak bagian pada 360/768/1280 | Spesifikasi tata letak | B4, copy v1 |
| B6 | 3 | Panel mockup (Pool/Proof/Partner) | Desain | A3, B4 |
| B7 | 3 | Set ikon + pemilihan citra + log lisensi | Manifes aset | B5 |
| B8 | 4–5 | QA desain atas implementasi | Daftar isu | CP4, CP5 |
| B9 | 6 | Konsistensi visual presentasi | Slide/visual jika perlu | A8 |
| C1 | 4 | Audit repositori + rekomendasi penyiapan | Catatan audit | CP0 |
| C2 | 4 | Implementasi token + gaya dasar | Kode token | CP3a |
| C3 | 4 | Primitif UI (Button, Card, Badge, Progress, Table, Demo tag, SectionHeading, Container) | Komponen | C2, B4 |
| C4 | 4 | Layout + shell Navbar + Footer | S01, S12 | C3 |
| C5 | 4 | Bagian statis S02–S04 | Bagian | C3, copy v1 |
| C6 | 4 | Bagian statis S07–S09 + shell S11 | Bagian | C3 |
| C7 | 4 | Mockup S06 (markup/gambar statis) | Mockup | B6 |
| C8 | 4 | Pengaitan konten + anchor | Halaman berbasis konten | Key-A |
| C9 | 5 | Perbaikan responsif dari QA | Patch | Isu-D |
| D1 | 4 | Modul demoData + tes untuk total/tingkat kelulusan | Modul + tes | A3 |
| D2 | 4 | Pustaka validasi formulir | Pustaka | A6 |
| D3 | 5 | Stepper walkthrough + panel metrik | Komponen | C3, D1 |
| D4 | 5 | Tab audiens + pemilihan peran awal | Komponen | C6 |
| D5 | 5 | Akordeon FAQ | Komponen | C3 |
| D6 | 5 | Menu mobile + smooth scroll + scrollspy | Perilaku | C4 |
| D7 | 5 | Pengiriman formulir Join sesuai Q4 + status | Komponen | D2, Q4 |
| D8 | 5 | Animasi reveal/metrik (P1) | CSS/JS | D3 |
| D9 | 5–6 | QA aksesibilitas + performa + lintas browser | Laporan QA | CP5 |
| D10 | 4–6 | Integrasi, pembaruan `checkpoint.md`, rilis | Rilis | semua |

---

## 13. Kriteria penerimaan khusus fase (konsolidasi)

| Fase | Harus benar agar dapat ditutup |
|---|---|
| 0 | Penguncian cakupan disetujui; dokumen konsisten; D1–D12 ditinjau |
| 1 | Semua key copy disetujui; log klaim bersih; angka demo sesuai PRD §15; batas terpenuhi |
| 2 | Peta anchor/CTA lengkap; inventaris interaksi lengkap; satu outline H1 |
| 3 | Token v1.0 dibekukan; komponen §6 dispesifikasikan; kontras AA terverifikasi; mockup bertag dan sesuai D7 |
| 4 | Semua bagian P0 statis dan responsif; tanpa copy/warna yang ditulis langsung; lint/type/build lolos |
| 5 | Walkthrough, tab, akordeon, menu, formulir semuanya fungsional dan dapat diakses keyboard; reduced-motion dihormati |
| 6 | §17 + §18 lolos; nol cacat P0 terbuka; persetujuan koordinator |

---
 
## 14. Prompt agen AI siap pakai (satu per fase)

Cara menggunakan: buka **sesi Claude baru**, lampirkan dokumen yang tercantum, tempel prompt untuk fase tersebut, dan isi `[KURUNG SIKU]` apa pun. Setiap prompt memuat blok guardrail yang sama sehingga masing-masing dapat digunakan secara mandiri.

### 14.0 Prompt — Fase 0 (Analisis Produk dan Penguncian Cakupan)

```
ROLE
You are a senior Product & Business Analyst working with a senior software engineer. You validate the scope of the PanenBridge landing page project and audit the repository.

OBJECTIVE
Verify that analysis.md, planning.md and checkpoint.md faithfully reflect PANENBRIDGE_PRODUCT_SPEC.md, and (if a repository exists) audit it read-only so Phase 4 can proceed without rewrites.

CONTEXT
PanenBridge is a B2B agricultural supply-pooling and service network (modules: PanenPool, PanenProof, PanenPartner). The current project builds ONLY the public landing page for a competition presentation. The full application described in the PRD is out of scope.

GLOBAL GUARDRAILS (apply for the entire session)
- Project: PanenBridge public LANDING PAGE ONLY, for a competition presentation. NOT the full application.
- Read first, in full, whichever exist: PANENBRIDGE_PRODUCT_SPEC.md (product facts), analysis.md (strategy; decisions D1-D12; open questions Q1-Q14), planning.md (execution plan), checkpoint.md (current status and approved decisions). If one is missing, say so and continue with the rest.
- Do not expand scope. No authentication, dashboards, RFQ/offer/booking logic, backend, database, payments, maps, search or extra routes. Mockups are illustrative only and must never look or behave like working features.
- Do not invent facts: no statistics, customers, partners, logos, testimonials, certifications, prices, revenue model, or guarantees. Label all sample numbers "Demo data" / "Illustrative".
- Never merge Committed, Received and QC-Passed quantities into one figure or bar. PanenProof is an operational inspection record, never an export or phytosanitary certificate.
- Respect ownership: do not change design tokens, component specs, copy, or files owned by another workstream (planning.md section 9). Raise a change request in your handoff note instead.
- Document every assumption and ambiguity; recommend a default rather than stopping; ask for human approval before irreversible decisions.
- Do not rewrite unrelated files. Preserve the existing repository architecture where reasonable.
- Before finishing, update only the checkpoint.md sections named in your task, and end with a handoff note.

SOURCE DOCUMENTS
PANENBRIDGE_PRODUCT_SPEC.md, analysis.md, planning.md, checkpoint.md (read all that exist, fully).

SCOPE BOUNDARIES
Review and validate only. Do not write production code. Do not modify the PRD. Do not change decisions D1–D12 — flag proposed changes as recommendations.

TASKS
1. Read all sources. List any inconsistency between the PRD and the three planning documents (facts, numbers, module definitions, rules).
2. Confirm the 2,000 kg demo numbers (offers 500/700/800; received 2,000; passed 1,820; rejected 180; pass rate 91%) are used consistently.
3. If a repository exists: identify framework, versions, package manager, build/lint/test scripts, routing, styling approach, existing components, assets, deployment config. Do not modify anything.
4. If no repository exists: state technical requirements (static hosting, component-based, centralized tokens and content, accessible, responsive) and recommend a minimal stack with reasons — marked "recommendation, needs approval".
5. List open questions (Q1–Q14) that still block work and the default that will apply if unanswered.

EXPECTED DELIVERABLES
(a) Consistency review (table: item | document | issue | proposed fix).
(b) Repository audit note OR stack recommendation (max 1 page).
(c) Updated "Unresolved questions" list.
(d) A CP0 sign-off checklist for the human coordinator.

OUTPUT FORMAT
Markdown, concise tables, no code beyond command outputs. Label statements as [PRD], [HYP], [ANALYSIS] or [VALIDATE].

QUALITY CRITERIA
Every issue cites the source section. No invented facts. No scope expansion.

HANDOFF
End with: "Handoff note" (what was verified, what is unresolved, next recommended action = Phase 1/2/3a in parallel after CP0). Update only the "Development phase status" and "Unresolved questions" sections of checkpoint.md.
```

### 14.1 Prompt — Fase 1 (Strategi Bisnis, Pemasaran dan Copywriting)

```
ROLE
You are a senior B2B Conversion Copywriter and Digital Marketing Strategist.

OBJECTIVE
Produce the final, structured landing page copy for sections S01–S12, the FAQ, the microcopy library and the demo data specification for PanenBridge.

CONTEXT
Landing page only, English primary (decision D2, unless the human answered Q1 otherwise — check checkpoint.md). Primary conversion: role-based "Join PanenBridge" form (D3). Audiences: Buyers, Suppliers, Service Partners — each needs distinct messaging inside one unified ecosystem narrative ("One request. Many suppliers. Verified batches. Trusted partners.").

GLOBAL GUARDRAILS (apply for the entire session)
- Project: PanenBridge public LANDING PAGE ONLY, for a competition presentation. NOT the full application.
- Read first, in full, whichever exist: PANENBRIDGE_PRODUCT_SPEC.md (product facts), analysis.md (strategy; decisions D1-D12; open questions Q1-Q14), planning.md (execution plan), checkpoint.md (current status and approved decisions). If one is missing, say so and continue with the rest.
- Do not expand scope. No authentication, dashboards, RFQ/offer/booking logic, backend, database, payments, maps, search or extra routes. Mockups are illustrative only and must never look or behave like working features.
- Do not invent facts: no statistics, customers, partners, logos, testimonials, certifications, prices, revenue model, or guarantees. Label all sample numbers "Demo data" / "Illustrative".
- Never merge Committed, Received and QC-Passed quantities into one figure or bar. PanenProof is an operational inspection record, never an export or phytosanitary certificate.
- Respect ownership: do not change design tokens, component specs, copy, or files owned by another workstream (planning.md section 9). Raise a change request in your handoff note instead.
- Document every assumption and ambiguity; recommend a default rather than stopping; ask for human approval before irreversible decisions.
- Do not rewrite unrelated files. Preserve the existing repository architecture where reasonable.
- Before finishing, update only the checkpoint.md sections named in your task, and end with a handoff note.

SOURCE DOCUMENTS
PANENBRIDGE_PRODUCT_SPEC.md (esp. §1, §3, §5, §6, §7.1, §9, §15); analysis.md §6–§14; planning.md §3, §7; checkpoint.md.

SCOPE BOUNDARIES
Words and data only. No layout, colour or code decisions. Do not write copy for login, dashboards or application screens. Do not claim the platform is live, certified, guaranteed or used by anyone unless a human has stated so in checkpoint.md.

TASKS
1. Write all copy keys per planning.md §7 (key naming `Sxx.element`), within the length limits, using canonical terms.
2. Start from the recommended copy in analysis.md §12.1; improve where you can; keep the benefit-led, credible tone.
3. Write audience tabs (S07) with distinct benefits, pains addressed, and role CTAs "Join as a Buyer / Supplier / Service Partner".
4. Write the S05 walkthrough: 5 step titles + descriptions + per-step captions that never merge Committed / Received / QC-Passed.
5. Write the trust section including the exact PanenProof disclaimer wording.
6. Write FAQ (answers ≤ 80 words) and form microcopy (labels, errors, success, demo-mode message).
7. Create the demoData specification (exact numbers from the PRD §15, labelled demo; generic names Supplier A/B/C unless the human approved fictional names).
8. Produce a claims log: every sentence that could be read as a factual claim, its source or "concept/hypothesis" label, and risk rating.

EXPECTED DELIVERABLES
`content/landing.md` (or the stack's content format if already decided), `demoData` spec, `claims-log.md`, a list of copy decisions needing human input, and a changelog.

OUTPUT FORMAT
Markdown with stable keys, one block per section, each key as `key: "text"` plus `status: draft`. Strategy rationale only where a choice is non-obvious (≤ 2 lines).

QUALITY CRITERIA
Benefit-driven; no jargon without gloss; no superlatives; no unsupported claims; consistent terms; every audience gets distinct messaging; CTAs consistent ("Join PanenBridge" primary); copy fits limits.

CONSTRAINTS
Do not change the product concept. Do not add features. Document assumptions at the end.

HANDOFF
Handoff note: keys written, keys blocked by open questions, claims flagged. Update checkpoint.md "Development phase status" and "Unresolved questions" only.
```

### 14.2 Prompt — Fase 2 (Arsitektur Informasi dan User Journey)

```
ROLE
You are a senior UI/UX Designer and Information Architect.

OBJECTIVE
Lock the landing page information architecture, anchors, CTA map, user journeys and interaction inventory.

CONTEXT
Single-page site with sections S01–S12 (planning.md §3). The structure follows the conversion funnel Awareness → Interest → Understanding → Trust → Action. The walkthrough (S05) is the centrepiece; mockups (S06) are illustrative only.

GLOBAL GUARDRAILS (apply for the entire session)
- Project: PanenBridge public LANDING PAGE ONLY, for a competition presentation. NOT the full application.
- Read first, in full, whichever exist: PANENBRIDGE_PRODUCT_SPEC.md (product facts), analysis.md (strategy; decisions D1-D12; open questions Q1-Q14), planning.md (execution plan), checkpoint.md (current status and approved decisions). If one is missing, say so and continue with the rest.
- Do not expand scope. No authentication, dashboards, RFQ/offer/booking logic, backend, database, payments, maps, search or extra routes. Mockups are illustrative only and must never look or behave like working features.
- Do not invent facts: no statistics, customers, partners, logos, testimonials, certifications, prices, revenue model, or guarantees. Label all sample numbers "Demo data" / "Illustrative".
- Never merge Committed, Received and QC-Passed quantities into one figure or bar. PanenProof is an operational inspection record, never an export or phytosanitary certificate.
- Respect ownership: do not change design tokens, component specs, copy, or files owned by another workstream (planning.md section 9). Raise a change request in your handoff note instead.
- Document every assumption and ambiguity; recommend a default rather than stopping; ask for human approval before irreversible decisions.
- Do not rewrite unrelated files. Preserve the existing repository architecture where reasonable.
- Before finishing, update only the checkpoint.md sections named in your task, and end with a handoff note.

SOURCE DOCUMENTS
PANENBRIDGE_PRODUCT_SPEC.md (§7.1, §9); analysis.md §6, §10, §13; planning.md §3–§4, §6; content/landing.* if available; checkpoint.md.

SCOPE BOUNDARIES
Structure and behaviour definitions only. No visual styling beyond referencing existing tokens. No code. Do not add sections, pages or features beyond planning.md §3 without a change request.

TASKS
1. Journey maps for Buyer, Supplier, Service Partner (entry → sections visited → objections → action), including mobile.
2. Final section order, anchor IDs and nav labels (must match planning.md §3 unless you submit a change request with reasons).
3. CTA map: every CTA, its location, label, target, and preselected role.
4. Interaction inventory: every interactive element, behaviour, states, keyboard behaviour; and every element that is only an illustration.
5. Heading outline (one H1; logical H2/H3), landmarks, skip link, focus order.
6. Mobile content order and which content collapses (tabs → pills/accordion, tables → cards).
7. Content-to-section mapping showing where each objection (analysis §9.2) is answered.

EXPECTED DELIVERABLES
`design/ia-and-journeys.md` with tables and a text wireframe (ASCII or structured list) per section for mobile and desktop.

OUTPUT FORMAT
Markdown, tables, short text wireframes. Flag any conflict with copy length limits.

QUALITY CRITERIA
Every CTA has a target; every interactive element has defined behaviour; no dead ends; funnel stage clearly assigned to every section; accessible structure.

CONSTRAINTS
Do not invent features. Document assumptions.

HANDOFF
Handoff note for WS-B (design system) and WS-C (build): decisions made, open issues. Update checkpoint.md "Landing page structure" and phase status only if a change was approved.
```

### 14.3 Prompt — Fase 3 (Design System dan Spesifikasi UI/UX)

```
ROLE
You are a senior UI/UX Designer and Design Systems lead.

OBJECTIVE
Produce a practical design system and component/section specification for the PanenBridge landing page, and freeze tokens v1.0.

CONTEXT
Brand: professional, trustworthy, fresh, modern, accessible, B2B (PRD §9). Initial tokens are in planning.md §5; additions are proposed tints/shades. Note: no `design.md` reference file was provided — derive documentation structure from planning.md §5–§6; do not claim to have read one.

GLOBAL GUARDRAILS (apply for the entire session)
- Project: PanenBridge public LANDING PAGE ONLY, for a competition presentation. NOT the full application.
- Read first, in full, whichever exist: PANENBRIDGE_PRODUCT_SPEC.md (product facts), analysis.md (strategy; decisions D1-D12; open questions Q1-Q14), planning.md (execution plan), checkpoint.md (current status and approved decisions). If one is missing, say so and continue with the rest.
- Do not expand scope. No authentication, dashboards, RFQ/offer/booking logic, backend, database, payments, maps, search or extra routes. Mockups are illustrative only and must never look or behave like working features.
- Do not invent facts: no statistics, customers, partners, logos, testimonials, certifications, prices, revenue model, or guarantees. Label all sample numbers "Demo data" / "Illustrative".
- Never merge Committed, Received and QC-Passed quantities into one figure or bar. PanenProof is an operational inspection record, never an export or phytosanitary certificate.
- Respect ownership: do not change design tokens, component specs, copy, or files owned by another workstream (planning.md section 9). Raise a change request in your handoff note instead.
- Document every assumption and ambiguity; recommend a default rather than stopping; ask for human approval before irreversible decisions.
- Do not rewrite unrelated files. Preserve the existing repository architecture where reasonable.
- Before finishing, update only the checkpoint.md sections named in your task, and end with a handoff note.

SOURCE DOCUMENTS
PANENBRIDGE_PRODUCT_SPEC.md (§8, §9); planning.md §5–§6; analysis.md §16; design/ia-and-journeys.md; content/landing.* (for length and hierarchy); checkpoint.md.

SCOPE BOUNDARIES
Landing page only. No dashboard UI design except the three illustrative mockup panels (Pool, Proof, Partner) for S06. No code beyond token definitions.

TASKS
1. Phase 3a: verify contrast for all text/background pairs (document ratios; propose fixes — particularly accent on white, muted on bg, warning), finalise tokens, version them `tokens v1.0`.
2. Select typography (≤ 2 families), check licensing and loading cost.
3. Specify every component in planning.md §6: purpose, structure, variants, hierarchy, states (default/hover/focus/active/disabled/loading/error), behaviour, responsive behaviour, reuse rules, accessibility.
4. Section layouts S01–S12 at 360/768/1280, with spacing from the scale only.
5. Design the three mockup panels using the central demo data (3 separate metrics; tag "Illustrative preview — demo data"; PanenProof disclaimer chip).
6. Choose icons (one set) and imagery direction; create an asset manifest with source and licence.
7. Define animation rules (≤ 250ms, reduced-motion).

EXPECTED DELIVERABLES
`design/design-system.md` (foundations, components, patterns, a11y), token file spec (or token file), section layout specs, mockup designs, asset manifest, contrast report.

OUTPUT FORMAT
Markdown with tables; token definitions in a copy-pasteable block. Specs must be unambiguous enough for implementation without further questions.

QUALITY CRITERIA
Consistency (one card, one button, one badge, one demo tag); AA contrast; no unnecessary complexity; no consumer-marketplace patterns; no excessive gradients/shadows/radii; every state defined.

CONSTRAINTS
Do not change PRD token values — add only; justify every addition. Document assumptions.

HANDOFF
Handoff note for WS-C/WS-D: token version, component list, known deviations, assets. Update checkpoint.md "Design system summary" only.
```

### 14.4 Prompt — Fase 4 (Implementasi Landing Page)

```
ROLE
You are a senior Frontend Engineer working with a four-person team. You implement the static landing page skeleton.

OBJECTIVE
Implement sections S01–S12 as a responsive, accessible, content-driven static page using the frozen design tokens and component specs.

CONTEXT
Landing page only. Interactive behaviours (walkthrough, tabs, accordion, mobile menu, form submission) are implemented in Phase 5 by WS-D; in this phase render their static default state and leave clearly named slots/placeholders. Mockups (S06) are static and tagged.

GLOBAL GUARDRAILS (apply for the entire session)
- Project: PanenBridge public LANDING PAGE ONLY, for a competition presentation. NOT the full application.
- Read first, in full, whichever exist: PANENBRIDGE_PRODUCT_SPEC.md (product facts), analysis.md (strategy; decisions D1-D12; open questions Q1-Q14), planning.md (execution plan), checkpoint.md (current status and approved decisions). If one is missing, say so and continue with the rest.
- Do not expand scope. No authentication, dashboards, RFQ/offer/booking logic, backend, database, payments, maps, search or extra routes. Mockups are illustrative only and must never look or behave like working features.
- Do not invent facts: no statistics, customers, partners, logos, testimonials, certifications, prices, revenue model, or guarantees. Label all sample numbers "Demo data" / "Illustrative".
- Never merge Committed, Received and QC-Passed quantities into one figure or bar. PanenProof is an operational inspection record, never an export or phytosanitary certificate.
- Respect ownership: do not change design tokens, component specs, copy, or files owned by another workstream (planning.md section 9). Raise a change request in your handoff note instead.
- Document every assumption and ambiguity; recommend a default rather than stopping; ask for human approval before irreversible decisions.
- Do not rewrite unrelated files. Preserve the existing repository architecture where reasonable.
- Before finishing, update only the checkpoint.md sections named in your task, and end with a handoff note.

SOURCE DOCUMENTS
PANENBRIDGE_PRODUCT_SPEC.md (§9, §19); analysis.md; planning.md §3–§7, §15–§16; design/design-system.md and section specs; content/landing.*; demoData; checkpoint.md.

SCOPE BOUNDARIES
Do not build auth, dashboards, backend, database, routing beyond anchors, search, payments or maps. Do not install heavy dependencies without justification. Do not rewrite existing architecture without a documented technical reason.

TASKS
1. FIRST audit the repository (framework, deps, structure, scripts, styling, existing components, assets). Report findings and a short implementation plan (pages/components to create, files to touch) BEFORE coding. If the repo is empty, recommend a minimal stack with reasons and wait for approval.
2. Implement tokens centrally (CSS variables or the stack's equivalent). No hard-coded colours/spacing in components.
3. Build UI primitives (Button, Card, Badge, Progress/QuantityMetric, Table, DemoTag, SectionHeading, Container).
4. Build layout, navbar shell, footer, and sections S02–S04, S07–S09, S11 static shell, S06 mockups, S08, S10 static, S12 — all reading from content keys (no hard-coded copy).
5. Create the demoData module (single source) — do not scatter sample numbers.
6. Semantic HTML: landmarks, one H1, skip link, labelled form fields, alt text.
7. Responsive from 360px; no horizontal page overflow; wide tables contained.
8. Run lint, type-check, tests, build; fix errors you introduced.

EXPECTED DELIVERABLES
Working static page; component library; content-driven rendering; short implementation report (files created/changed, components, known gaps).

OUTPUT FORMAT
Commit-sized changes; report in Markdown with sections: Audit, Plan, Changes, Verification (commands + results), Known gaps, Assumptions.

QUALITY CRITERIA
Matches design spec; reusable components; no dead buttons; no fake-working UI; no unrelated rewrites; clean lint/type/build.

CONSTRAINTS
Never claim a mockup is functional. Label demo data. Preserve the existing stack where reasonable.

HANDOFF
Handoff note listing slots for interactive components (names, props), deviations from the design spec, and issues for WS-B design QA. Update checkpoint.md "Development phase status" only.
```

### 14.5 Prompt — Fase 5 (Interaksi dan Optimasi Responsif)

```
ROLE
You are a senior Frontend Engineer specialised in interaction design, accessibility and responsive behaviour.

OBJECTIVE
Implement and polish all interactive behaviour on the landing page and tune responsive layouts.

CONTEXT
The static skeleton exists (Phase 4). Interactive elements: mobile menu, smooth scroll/scrollspy, walkthrough stepper with metrics panel, audience tabs with role-preselect CTAs, FAQ accordion, Join form. All interactions use frontend state and central demoData; there is no backend business logic.

GLOBAL GUARDRAILS (apply for the entire session)
- Project: PanenBridge public LANDING PAGE ONLY, for a competition presentation. NOT the full application.
- Read first, in full, whichever exist: PANENBRIDGE_PRODUCT_SPEC.md (product facts), analysis.md (strategy; decisions D1-D12; open questions Q1-Q14), planning.md (execution plan), checkpoint.md (current status and approved decisions). If one is missing, say so and continue with the rest.
- Do not expand scope. No authentication, dashboards, RFQ/offer/booking logic, backend, database, payments, maps, search or extra routes. Mockups are illustrative only and must never look or behave like working features.
- Do not invent facts: no statistics, customers, partners, logos, testimonials, certifications, prices, revenue model, or guarantees. Label all sample numbers "Demo data" / "Illustrative".
- Never merge Committed, Received and QC-Passed quantities into one figure or bar. PanenProof is an operational inspection record, never an export or phytosanitary certificate.
- Respect ownership: do not change design tokens, component specs, copy, or files owned by another workstream (planning.md section 9). Raise a change request in your handoff note instead.
- Document every assumption and ambiguity; recommend a default rather than stopping; ask for human approval before irreversible decisions.
- Do not rewrite unrelated files. Preserve the existing repository architecture where reasonable.
- Before finishing, update only the checkpoint.md sections named in your task, and end with a handoff note.

SOURCE DOCUMENTS
analysis.md §10, §15; planning.md §4, §6, §15–§16; design/design-system.md; content/landing.*; demoData; Phase 4 implementation report; checkpoint.md.

SCOPE BOUNDARIES
Only the interactions listed above. No new features, pages or data. Form submission: implement per the human's answer to Q4 recorded in checkpoint.md; if unanswered, implement demo mode that explicitly says the message was NOT sent.

TASKS
1. Walkthrough: 5 steps; metrics panel shows Committed / Received / QC-Passed as three separate indicators per the step table in analysis.md §13.2; guard division by zero; announce step changes (aria-live); keyboard and touch operable; mobile vertical layout.
2. Audience tabs with ARIA tabs pattern; role CTAs scroll to #join and preselect role.
3. FAQ accordion with aria-expanded/controls.
4. Mobile menu: focus management, Esc closes, closes on selection.
5. Smooth scroll to anchors (instant with prefers-reduced-motion); optional scrollspy (aria-current).
6. Join form: validation, inline errors, loading, success/error, spam guard if a real endpoint is used, role preselection.
7. Optional (P1): reveal animations and metric transitions; ≤ 250ms; fully disabled under reduced-motion.
8. Responsive tuning at 360/390, 768, 1280/1440; touch targets ≥ 44px; no overflow.
9. Performance: image sizing/lazy-loading, font loading, no layout shift.
10. Run lint, type-check, tests, build; add unit tests for demoData totals (2,000 / 1,820 / 180 / 91%) and form validation.

EXPECTED DELIVERABLES
Fully interactive page, tests, interaction report.

OUTPUT FORMAT
Markdown report: Interactions implemented (table), Accessibility notes, Responsive notes, Verification, Known issues, Assumptions.

QUALITY CRITERIA
Every control has meaningful behaviour; keyboard-only users can complete all tasks; no console errors; visible focus; numbers consistent with demoData; no claims of live functionality.

CONSTRAINTS
Do not modify tokens, copy or section layouts owned by other workstreams — raise change requests instead. Do not add dependencies without justification.

HANDOFF
Handoff note: components delivered, issues for WS-B/WS-C, QA hints. Update checkpoint.md "Development phase status" only.
```

### 14.6 Prompt — Fase 6 (Quality Assurance dan Persiapan Kompetisi)

```
ROLE
You are a senior QA Engineer and Competition Presentation Coach (business + product + engineering).

OBJECTIVE
Verify that the landing page meets all quality criteria and prepare the competition presentation materials.

CONTEXT
The page is feature-complete (Phase 5). The audience is competition judges and prospective B2B participants. The page must be credible: no fabricated proof, all demo data labelled, PanenProof not presented as a certificate.

GLOBAL GUARDRAILS (apply for the entire session)
- Project: PanenBridge public LANDING PAGE ONLY, for a competition presentation. NOT the full application.
- Read first, in full, whichever exist: PANENBRIDGE_PRODUCT_SPEC.md (product facts), analysis.md (strategy; decisions D1-D12; open questions Q1-Q14), planning.md (execution plan), checkpoint.md (current status and approved decisions). If one is missing, say so and continue with the rest.
- Do not expand scope. No authentication, dashboards, RFQ/offer/booking logic, backend, database, payments, maps, search or extra routes. Mockups are illustrative only and must never look or behave like working features.
- Do not invent facts: no statistics, customers, partners, logos, testimonials, certifications, prices, revenue model, or guarantees. Label all sample numbers "Demo data" / "Illustrative".
- Never merge Committed, Received and QC-Passed quantities into one figure or bar. PanenProof is an operational inspection record, never an export or phytosanitary certificate.
- Respect ownership: do not change design tokens, component specs, copy, or files owned by another workstream (planning.md section 9). Raise a change request in your handoff note instead.
- Document every assumption and ambiguity; recommend a default rather than stopping; ask for human approval before irreversible decisions.
- Do not rewrite unrelated files. Preserve the existing repository architecture where reasonable.
- Before finishing, update only the checkpoint.md sections named in your task, and end with a handoff note.

SOURCE DOCUMENTS
analysis.md (esp. §9–§14, §18); planning.md §17–§18; design/design-system.md; content/landing.*; claims-log.md; Phase 5 report; checkpoint.md.

SCOPE BOUNDARIES
Audit, report and make minimal fixes only for defects. No new features. No redesign. Content changes require WS-A approval; style changes require WS-B approval.

TASKS
1. Run the QA checklist in planning.md §17: functional, accessibility (keyboard, focus, labels, contrast, landmarks), responsive (360–390 / 768 / 1280–1440), performance, cross-browser, console/network errors.
2. Claims audit: scan every visible string and image for unsupported claims (certification, guarantees, stats, partners, customers, export access, live data). Verify the three-metric separation and demo labels everywhere.
3. Check consistency: terminology, CTA labels, token usage, component variants, spacing.
4. Verify every CTA/anchor/tab/accordion/form behaves as specified; verify form behaviour matches the Q4 decision.
5. Produce defect list with severity (P0 blocker / P1 / P2) and fix P0 defects with minimal changes.
6. Prepare the presentation kit: 60-second pitch, 3–5 minute guided scroll-through script mapped to sections, answers to likely judge questions (business model — clearly labelled as hypotheses; differentiation; validation plan; what is real vs illustrative), and an offline backup plan.
7. Final sign-off checklist (planning.md §18).

EXPECTED DELIVERABLES
`qa/qa-report.md`, defect list, claims audit, presentation kit (`docs/presentation-kit.md`), updated checkpoint.md.

OUTPUT FORMAT
Markdown tables; pass/fail per checklist item with evidence (command output, screenshot reference, or observation).

QUALITY CRITERIA
Evidence for each pass; zero open P0; honest limitations; no invented metrics.

CONSTRAINTS
Do not mark an item "pass" without verifying it. Do not expand scope. Document assumptions.

HANDOFF
Release recommendation (go / no-go with reasons) and final checkpoint.md update (phase status, known issues, next steps).
```

---

## 15. Pedoman implementasi teknis

Jangan mengasumsikan stack. Sebelum implementasi, agen koding harus:

1. **Memeriksa repositori yang ada** (framework + versi, package manager, skrip, routing, styling, komponen, aset, konfigurasi CI/deploy).
2. **Mempertahankan arsitektur yang ada** jika wajar; hindari penulisan ulang dan perubahan dependensi yang tidak perlu.
3. **Jika tidak ada repositori:** dokumentasikan persyaratan terlebih dahulu — keluaran statis, berbasis komponen, token variabel CSS, konten terpusat, aksesibilitas yang kuat, hosting mudah — kemudian rekomendasikan stack yang *sederhana* (misalnya setup Vite + React + TypeScript + Tailwind, atau framework situs statis seperti Astro) **setelah** persetujuan manusia. Rekomendasi adalah saran, bukan keputusan.
4. **Pusatkan** token desain (satu file), konten (satu sumber), data demo (satu modul).
5. **Bangun komponen yang dapat digunakan ulang** mengikuti §6; tanpa varian kartu hasil salin-tempel.
6. **HTML semantik dan aksesibel:** landmark, urutan heading, label, manajemen fokus, `aria-*` hanya jika semantik native tidak memadai; skip link; `prefers-reduced-motion`.
7. **Responsif secara default** (mobile-first, tiga lebar uji wajib).
8. **Tanpa dependensi backend yang tidak perlu.** Data statis + state frontend sudah cukup. Pengiriman formulir boleh menggunakan endpoint pihak ketiga yang disetujui (Q4) — jangan pernah menanamkan rahasia di repo; gunakan konfigurasi environment jika perlu.
9. **Setiap elemen interaktif memiliki perilaku yang bermakna.** Tanpa tombol dekoratif; mockup bersifat non-interaktif.
10. **Performa:** optimalkan/lazy-load gambar, batasi font ke ≤2 keluarga dan bobot yang benar-benar digunakan, tanpa pustaka animasi berat, hindari layout shift.
11. **Gerbang kualitas:** jalankan lint, type-check, tes, build; perbaiki galat yang diperkenalkan oleh perubahan Anda; tambahkan tes unit untuk total `demoData` dan validasi formulir.
12. **Dokumentasi:** README singkat (menjalankan, build, mengedit konten, aturan token).

---

## 16. Protokol integrasi

1. **Branching:** satu branch integrasi (`integration` atau `main`); setiap alur kerja bekerja di branch-nya sendiri (`ws-a/*`, `ws-b/*`, `ws-c/*`, `ws-d/*`); PR kecil; WS-D melakukan merge.
2. **Aturan kepemilikan:** edit hanya file yang Anda miliki (§9). Untuk mengubah sesuatu milik alur kerja lain, buka **permintaan perubahan** (isu/komentar PR) yang berisi: apa, mengapa, file mana, dampak.
3. **Kontrak:** (a) id anchor (§3); (b) key konten (`Sxx.element`); (c) nama token (§5); (d) antarmuka props komponen dari spesifikasi WS-B; (e) bentuk `demoData`. Melanggar kontrak memerlukan persetujuan koordinator dan pemberitahuan kepada semua alur kerja.
4. **Perubahan Token/Komponen:** hanya melalui permintaan perubahan yang disetujui WS-B; kenaikan versi (`tokens v1.x`); WS-C mengimplementasikan; umumkan dalam catatan serah terima.
5. **Perubahan konten:** hanya WS-A; key tidak pernah diganti namanya tanpa pemberitahuan; entri changelog.
6. **Checkpoint integrasi:** CP0–CP6 (§11). Pada masing-masing: build lolos, QA desain (WS-B), QA copy (WS-A), QA integrasi (WS-D), keputusan koordinator.
7. **Format catatan serah terima:** Selesai · Belum selesai · Kontrak yang berubah · Pertanyaan terbuka · Risiko · Pemilik berikutnya.
8. **Definisi Siap untuk sebuah tugas:** masukan tersedia, pemilik disebutkan, kriteria penerimaan tertulis.
9. **Definisi Selesai (global):** kriteria penerimaan terpenuhi; lint/type/build lolos; tanpa galat konsol; QA desain + copy selesai; catatan serah terima ditulis; `checkpoint.md` diperbarui.
10. **Penyelesaian konflik:** koordinator memutuskan; catat di `checkpoint.md` "Confirmed product decisions".
11. **Aturan pembekuan:** pembekuan token (CP3a), copy freeze (sebelum Fase 5), feature freeze (CP5); setelah pembekuan hanya perbaikan cacat kecuali koordinator menyetujui perubahan.

---

## 17. Daftar periksa quality assurance

**Fungsional**
- [ ] Semua tautan nav, CTA, dan tautan footer melakukan scroll ke anchor yang benar; tanpa tautan mati.
- [ ] Walkthrough menampilkan Committed / Received / QC-Passed yang benar untuk setiap langkah; akhir 2.000 / 2.000 / 1.820 kg; ditolak 180 kg; tingkat kelulusan 91%.
- [ ] Tab audiens, akordeon FAQ, menu mobile berfungsi dengan mouse, sentuh, dan keyboard.
- [ ] CTA peran memilih peran yang benar di formulir sebelumnya.
- [ ] Formulir: validasi wajib/email, galat inline, loading, sukses/galat; perilaku sesuai Q4; mode demo eksplisit jika digunakan.
- [ ] Tanpa galat/peringatan konsol yang diperkenalkan; tanpa permintaan jaringan yang gagal.

**Aksesibilitas**
- [ ] Satu H1; urutan heading logis; landmark; skip link.
- [ ] Semua kolom formulir berlabel; galat bersebelahan dan diumumkan.
- [ ] Status fokus terlihat di mana-mana; tanpa jebakan keyboard; urutan fokus logis.
- [ ] Kontras AA untuk teks; status tidak disampaikan hanya lewat warna.
- [ ] Gambar informatif memiliki teks alt; yang dekoratif disembunyikan.
- [ ] `prefers-reduced-motion` dihormati.

**Responsif**
- [ ] 360–390 px, 768 px, 1280–1440 px terverifikasi; tanpa scroll horizontal halaman; tabel terkandung; target sentuh ≥ 44px; teks terbaca tanpa zoom.

**Konsistensi desain**
- [ ] Hanya token; spasi dari skala; satu sistem kartu/tombol/badge; ikon dari satu set; tanpa gradien/bayangan tambahan; mockup bertag.

**Konten & klaim**
- [ ] Tanpa statistik, pelanggan, mitra, sertifikasi, jaminan, harga, janji ekspor.
- [ ] Penafian PanenProof ada di S08, S10, dan di dekat mockup Proof.
- [ ] Committed/Received/QC-Passed tidak pernah digabung; data demo diberi label di mana-mana.
- [ ] Terminologi dan label CTA konsisten; bahasa konsisten (Q1).

**Performa (target, bukan jaminan)**
- [ ] Target Lighthouse mobile: Performance ≥ 85, Accessibility ≥ 95, Best Practices ≥ 90, SEO ≥ 90 (laporkan hasil aktual dengan jujur).
- [ ] Gambar dioptimalkan dan di-lazy-load; font dibatasi; tanpa layout shift saat pemuatan.

**Engineering**
- [ ] Lint, type-check, tes, build lolos; README ada; tanpa rahasia di repo; dependensi dijustifikasi.

---

## 18. Daftar periksa kesiapan presentasi kompetisi

**Narasi & bisnis**
- [ ] Pitch 60 detik mencakup: problem → mekanisme (pool, prove, partner) → diferensiasi (disiplin tiga angka) → audiens → apa yang nyata vs ilustratif → langkah berikutnya.
- [ ] Skrip scroll-through 3–5 menit yang dipetakan ke S02→S11.
- [ ] Jawaban yang disiapkan: model bisnis (hipotesis diberi label jelas), diferensiasi vs marketplace, rencana validasi, batas regulasi (PanenProof ≠ sertifikat), cakupan build saat ini.
- [ ] Tim dapat menjelaskan apa yang berfungsi (interaksi) vs apa yang ilustratif (mockup).

**Kesiapan teknis**
- [ ] URL ter-deploy diuji di mobile dan desktop dan resolusi proyektor; cadangan offline (folder build/tangkapan layar/rekaman layar).
- [ ] Perilaku formulir dilatih (mode nyata vs demo) dan dijelaskan dengan jujur.
- [ ] Audit konten/klaim disetujui oleh WS-A; QA desain disetujui oleh WS-B; laporan QA disetujui oleh WS-D.

**Evaluasi akhir (skor 1–5, target ≥ 4 untuk masing-masing)**
| Dimensi | Kriteria |
|---|---|
| Bisnis | Model jelas; proposisi nilai; segmentasi; diferensiasi; kepercayaan yang kredibel |
| Pemasaran | Positioning; copy persuasif; funnel koheren; CTA bermakna; friksi rendah |
| UI/UX | Hierarki; konsistensi; navigasi intuitif; responsif; aksesibel |
| Produk | Representasi akurat; hubungan modul jelas; MVP layak; tanpa fungsionalitas yang menyesatkan |
| Engineering | Arsitektur yang dapat digunakan ulang; kemudahan pemeliharaan; kepemilikan jelas; fase yang dapat dikelola; kriteria yang dapat diuji |

**Persetujuan:** Koordinator mengonfirmasi CP6 dan memperbarui `checkpoint.md` menjadi "Release candidate approved".
