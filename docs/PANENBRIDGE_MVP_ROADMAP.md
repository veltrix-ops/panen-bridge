# PanenBridge â€” MVP Implementation Roadmap

> **Dokumen kerja untuk implementa  si MVP dan kolaborasi tim**
>
> Versi: 1.0  
> Tanggal: 21 Desember 2026  
> Status: Implementation roadmap  
> Produk: PanenBridge  
> Acuan produk: `PANENBRIDGE_PRODUCT_SPEC.md`

---

## 1. Tujuan Dokumen

Dokumen ini menerjemahkan spesifikasi lengkap PanenBridge menjadi ruang lingkup **Minimum Viable Product (MVP)** yang realistis untuk kompetisi Vibe Coding.

Fokusnya bukan membangun seluruh platform produksi, melainkan menghasilkan demo produk yang:

1. Mempertahankan landing page Vue yang sudah dibuat.
2. Menambahkan area aplikasi/dashboard ke proyek yang sama.
3. Memperlihatkan alur utama Buyer â†’ Supplier â†’ PanenPool â†’ PanenProof.
4. Memperlihatkan alur dasar PanenPartner untuk mencari dan memilih penyedia layanan.
5. Memiliki interaksi yang dapat didemokan dengan data contoh yang konsisten.
6. Dapat dikerjakan bertahap, diuji, dan dibagi ke beberapa anggota tim.

Dokumen ini adalah **scope implementasi MVP**, bukan pengganti spesifikasi produk lengkap. Jika ada detail yang tidak disebutkan di sini, gunakan spesifikasi lengkap sebagai referensi, tetapi jangan otomatis memasukkan seluruh fiturnya ke MVP.

---

# 2. Prinsip Utama: Pertahankan Proyek Vue yang Sudah Ada

## 2.1 Kondisi awal proyek

- Landing page PanenBridge sudah dibuat menggunakan Vue.
- Implementasi MVP harus melanjutkan repository dan codebase yang sekarang.
- Landing page yang sudah ada tidak boleh dihapus, diganti total, atau dibuat ulang hanya demi menyesuaikan struktur dashboard.
- Penambahan fitur harus dilakukan secara bertahap dengan perubahan sekecil dan seaman mungkin.

## 2.2 Aturan wajib untuk AI coding agent

Sebelum mengubah kode:

- [ ] Periksa struktur folder proyek.
- [ ] Periksa `package.json`, versi Vue, build tool, dan dependency yang sudah terpasang.
- [ ] Periksa router yang sudah digunakan (jika ada).
- [ ] Periksa layout, komponen, CSS, design token, dan asset landing page.
- [ ] Identifikasi halaman/komponen landing page yang harus tetap dipakai.
- [ ] Jalankan aplikasi dan catat kondisi awal.
- [ ] Catat file yang akan dibuat dan file yang perlu diubah.
- [ ] Buat rencana implementasi sebelum mulai coding.

**Dilarang melakukan hal berikut tanpa alasan teknis yang kuat dan persetujuan:**

- Menghapus atau menulis ulang landing page.
- Mengganti Vue dengan framework lain.
- Mengganti build tool atau package manager.
- Menghapus dependency yang sudah dipakai landing page.
- Mengubah styling global sehingga tampilan landing page rusak.
- Memindahkan banyak file sekaligus jika tidak diperlukan.
- Membuat dashboard terpisah sebagai proyek baru jika dashboard dapat ditambahkan ke aplikasi Vue yang ada.

## 2.3 Strategi penambahan aplikasi

Tambahkan area aplikasi di dalam proyek yang sama. Contoh pola route (sesuaikan dengan router yang benar-benar digunakan):

```text
/                       Landing page yang sudah ada
/how-it-works           Halaman publik yang sudah ada/jika tersedia
/login                  Login demo
/app/buyer              Dashboard Buyer
/app/buyer/requests     Daftar RFQ Buyer
/app/buyer/pools/:id    Detail PanenPool
/app/buyer/proof/:id    Detail PanenProof
/app/buyer/partners     Direktori Service Provider
/app/supplier           Dashboard Supplier
/app/supplier/requests  Daftar RFQ yang tersedia
/app/provider           Dashboard Service Provider
```

Route di atas merupakan rancangan. Jangan membuat route baru jika route sejenis sudah tersedia. Pertahankan URL landing page yang sekarang.

Gunakan layout terpisah:

- **PublicLayout** untuk landing page dan halaman publik.
- **AppLayout** untuk dashboard setelah login.

Dashboard boleh memiliki sidebar dan topbar sendiri. Jangan memaksakan sidebar dashboard ke landing page.

## 2.4 Perlindungan landing page

Setiap fase yang menyentuh struktur global wajib memeriksa bahwa:

- [ ] Route `/` tetap membuka landing page lama.
- [ ] Navbar dan footer landing page tetap tampil.
- [ ] Link/CTA landing page tetap berfungsi.
- [ ] Styling dashboard tidak merusak styling landing page.
- [ ] Tidak ada horizontal overflow baru pada landing page.
- [ ] Build proyek tetap berhasil.

Jika perlu membuat CSS dashboard, gunakan namespace/class yang terisolasi, misalnya `.app-layout`, `.dashboard-*`, atau CSS module sesuai pola proyek. Hindari selector global yang terlalu luas.

---

# 3. Definisi MVP PanenBridge

## 3.1 Gambaran produk

PanenBridge adalah platform B2B yang membantu buyer mengumpulkan pasokan dari beberapa supplier, memantau penerimaan dan pemeriksaan kualitas setiap batch, serta menemukan penyedia layanan pascapanen.

Tiga modul utama:

| Modul | Fungsi dalam MVP |
|---|---|
| **PanenPool** | Buyer membuat kebutuhan/RFQ. Beberapa supplier dapat mengajukan kontribusi untuk memenuhi total kebutuhan tersebut. |
| **PanenProof** | Menampilkan catatan batch, jumlah barang diterima, hasil QC, foto bukti, dan asal supplier. |
| **PanenPartner** | Menampilkan direktori penyedia layanan, detail layanan, permintaan quotation sederhana, dan booking demo. |

## 3.2 Role MVP

Gunakan empat role dari spesifikasi produk:

1. **Buyer** â€” membuat RFQ, mengevaluasi kontribusi supplier, melihat PanenPool dan PanenProof, serta memilih service provider.
2. **Supplier** â€” mencari RFQ, mengirim penawaran jumlah pasokan, mengonfirmasi komitmen, dan melihat batch miliknya.
3. **Service Provider** â€” menampilkan layanan, menerima permintaan layanan, mengirim quotation, dan memperbarui status booking.
4. **Admin** â€” cukup sebagai akun demo/akses pengelolaan dasar jika waktu memungkinkan. Admin bukan fokus alur demo utama.

Tidak perlu membuat role baru untuk QC Inspector atau Hub Operator. Aktivitas QC dan collection hub direpresentasikan sebagai bagian dari pekerjaan Service Provider.

## 3.3 Skenario demo utama

Gunakan satu skenario yang sama di seluruh dashboard agar data saling terhubung.

**Buyer membutuhkan 2.000 kg cabai merah.**

| Supplier | Kontribusi yang ditawarkan |
|---|---:|
| Supplier A | 500 kg |
| Supplier B | 700 kg |
| Supplier C | 800 kg |
| **Total** | **2.000 kg** |

Buyer menerima ketiga penawaran. Sistem menampilkan:

- Committed quantity: 2.000 kg.
- Received quantity: 2.000 kg.
- QC-passed quantity: 1.820 kg.
- Rejected quantity: 180 kg.
- QC pass rate: 91%.

Rincian per batch:

| Batch | Supplier | Received | Passed | Rejected |
|---|---|---:|---:|---:|
| PB-001 | Supplier A | 500 kg | 470 kg | 30 kg |
| PB-002 | Supplier B | 700 kg | 700 kg | 0 kg |
| PB-003 | Supplier C | 800 kg | 650 kg | 150 kg |
| **Total** | | **2.000 kg** | **1.820 kg** | **180 kg** |

Angka di atas adalah **sample/demo data**, bukan transaksi aktual.

## 3.4 Batasan penting pada logika produk

- RFQ dibuat oleh Buyer, bukan Supplier.
- Satu RFQ membuat satu PanenPool pada MVP.
- Penawaran yang masih pending tidak dihitung sebagai committed quantity.
- Committed, received, dan QC-passed adalah tiga metrik berbeda.
- Setiap supplier tetap memiliki batch dan asal pasokan masing-masing.
- PanenProof adalah catatan operasional/inspeksi, bukan sertifikat ekspor atau sertifikat fitosanitari resmi.
- Buyer menjadi pengambil keputusan akhir untuk menerima offer dan memilih provider.
- Payment gateway tidak termasuk MVP.

---

# 4. Batasan Fitur MVP

## 4.1 P0 â€” Wajib selesai

### Public website

- [x] Landing page Vue yang sudah ada dipertahankan.
- [ ] CTA landing page menuju login/demo dashboard.
- [ ] Navigasi publik yang sudah ada tetap berfungsi.
- [ ] Responsive check untuk landing page setelah integrasi.

### Authentication demo

- [ ] Halaman login demo.
- [ ] Pilihan/akun demo untuk Buyer, Supplier, dan Service Provider.
- [ ] Redirect ke dashboard sesuai role.
- [ ] Logout atau kembali ke halaman login.
- [ ] Route dashboard tidak dapat dibuka sebagai role yang salah (minimal pada level frontend demo).

> Untuk MVP kompetisi, autentikasi boleh disimulasikan jika backend belum dibuat. Jangan menyebutnya autentikasi produksi. Tampilkan dengan jelas bahwa ini adalah demo login.

### Buyer

- [ ] Buyer dashboard.
- [ ] Daftar RFQ milik Buyer.
- [ ] Form membuat RFQ sederhana.
- [ ] Detail RFQ.
- [ ] Daftar penawaran supplier.
- [ ] Action menerima/menolak penawaran.
- [ ] Detail PanenPool dengan tiga metrik kuantitas terpisah.
- [ ] Detail PanenProof per batch.
- [ ] Direktori Service Provider.
- [ ] Detail provider dan action request/select service sederhana.

### Supplier

- [ ] Supplier dashboard.
- [ ] Daftar RFQ yang tersedia.
- [ ] Detail RFQ.
- [ ] Form submit offer/kontribusi.
- [ ] Daftar kontribusi milik Supplier.
- [ ] Detail kontribusi dan statusnya.
- [ ] Daftar batch dan hasil QC milik Supplier.

### Service Provider

- [ ] Provider dashboard.
- [ ] Daftar layanan yang ditawarkan (cukup sample data atau form sederhana).
- [ ] Daftar service request.
- [ ] Detail service request.
- [ ] Form quotation sederhana.
- [ ] Daftar booking.
- [ ] Update status booking demo.
- [ ] Form/catatan laporan layanan sederhana.

### Data dan interaksi
  
- [ ] Satu sumber data demo terpusat.
- [ ] Buyer, Supplier, dan Provider melihat data yang saling terhubung.
- [ ] Action penting mengubah state aplikasi, bukan hanya tombol dekoratif.
- [ ] Perubahan data demo tetap konsisten ketika berpindah halaman/role.
- [ ] Label `Demo Data` atau `Sample Data` terlihat pada area yang menggunakan data contoh.

## 4.2 P1 â€” Dikerjakan hanya jika P0 stabil

- [ ] Admin dashboard sederhana.
- [ ] Verifikasi akun.
- [ ] Search dan filter lanjutan.
- [ ] Rating dan review.
- [ ] Notifikasi dalam aplikasi.
- [ ] Export laporan.
- [ ] Supplier directory yang lebih lengkap.
- [ ] Pengelolaan lokasi provider lebih lengkap.
- [ ] Bilingual Indonesia/English.

## 4.3 P2 â€” Tidak dikerjakan untuk MVP kompetisi

- Payment gateway/escrow.
- Integrasi logistik nyata.
- Pelacakan kendaraan real-time.
- Harga komoditas real-time.
- Integrasi bea cukai atau sertifikasi pemerintah.
- Penerbitan sertifikat fitosanitari resmi.
- AI quality grading.
- IoT sensor.
- Matching berbasis machine learning.
- Chat real-time kompleks.
- Aplikasi mobile native.
- Peta interaktif dan perhitungan jarak otomatis.
- Multi-user staff account untuk satu perusahaan.

**Aturan scope:** Jangan mulai P1 sebelum semua acceptance criteria P0 terpenuhi.

---

# 5. Daftar Halaman MVP

Jumlah halaman dibuat sengaja terbatas. Gunakan komponen dan layout yang dapat dipakai ulang.

## 5.1 Public

| Halaman | Route | Status |
|---|---|---|
| Landing page existing | `/` | Pertahankan |
| Login demo | `/login` | P0 |
| (Opsional) How It Works | `/how-it-works` | Gunakan yang sudah ada; jangan duplikasi |

## 5.2 Buyer

| Halaman | Route contoh | Fitur minimum |
|---|---|---|
| Buyer Dashboard | `/app/buyer` | KPI, RFQ aktif, progress pool, aktivitas terbaru |
| My Requests | `/app/buyer/requests` | Daftar RFQ dan status |
| Create Request | `/app/buyer/requests/create` | Form membuat RFQ |
| Request Detail | `/app/buyer/requests/:id` | Spesifikasi dan daftar offer; accept/reject |
| PanenPool Detail | `/app/buyer/pools/:id` | Progress committed/received/passed dan kontribusi supplier |
| PanenProof Detail | `/app/buyer/proof/:id` | Daftar batch, hasil QC, foto, catatan |
| PanenPartner | `/app/buyer/partners` | Direktori dan filter dasar provider |
| Provider Detail | `/app/buyer/partners/:id` | Detail layanan dan request/select provider |

## 5.3 Supplier

| Halaman | Route contoh | Fitur minimum |
|---|---|---|
| Supplier Dashboard | `/app/supplier` | Kontribusi aktif, jumlah komitmen, RFQ yang relevan |
| Find Requests | `/app/supplier/requests` | Daftar RFQ open |
| Request Detail | `/app/supplier/requests/:id` | Detail kebutuhan dan submit offer |
| My Contributions | `/app/supplier/contributions` | Daftar offer dan status |
| Contribution Detail | `/app/supplier/contributions/:id` | Detail offer, komitmen, batch, QC |

## 5.4 Service Provider

| Halaman | Route contoh | Fitur minimum |
|---|---|---|
| Provider Dashboard | `/app/provider` | Request masuk, quotation pending, booking aktif |
| Service Requests | `/app/provider/requests` | Daftar request layanan |
| Request Detail | `/app/provider/requests/:id` | Detail kebutuhan dan submit quotation |
| My Bookings | `/app/provider/bookings` | Daftar booking dan status |
| Booking Detail | `/app/provider/bookings/:id` | Update status dan catatan laporan |

## 5.5 Admin

Admin bukan fokus demo P0. Jika waktu cukup, buat satu halaman ringkasan sederhana:

| Halaman | Route contoh | Fitur minimum |
|---|---|---|
| Admin Overview | `/app/admin` | Ringkasan user, RFQ, pool, dan aktivitas |

---

# 6. Roadmap Implementasi per Fase

> **Cara tracking:** centang task hanya setelah perubahan sudah masuk ke repository, dapat dijalankan, dan lolos pemeriksaan yang relevan. Jangan menandai task selesai hanya karena desainnya sudah dibuat.

## Phase 0 â€” Audit dan pengamanan codebase

**Tujuan:** memahami proyek Vue yang sudah ada dan memastikan landing page aman sebelum penambahan fitur.

### Tasks

- [x] P0.1 Periksa struktur folder dan entry point aplikasi.
- [x] P0.2 Periksa `package.json`, dependency, script dev/build/lint.
- [x] P0.3 Identifikasi versi Vue dan build tool.
- [x] P0.4 Periksa apakah Vue Router sudah digunakan.
- [x] P0.5 Periksa struktur halaman dan komponen landing page.
- [x] P0.6 Identifikasi CSS global, font, warna, dan design token yang sudah ada.
- [x] P0.7 Jalankan landing page dan catat kondisi awal.
- [x] P0.8 Catat route dan komponen yang tidak boleh dihapus.
- [x] P0.9 Buat rencana struktur penambahan dashboard.
- [x] P0.10 Buat baseline commit Git sebelum perubahan.

### Deliverable

- Catatan audit repository.
- Daftar file yang akan ditambah/diubah.
- Screenshot atau catatan kondisi landing page sebelum perubahan.
- Baseline commit yang dapat digunakan untuk rollback.

### Acceptance criteria

- [ ] Landing page lama masih berjalan.
- [ ] Tim memahami struktur proyek.
- [ ] Tidak ada perubahan destruktif pada fase audit.

---

## Phase 1 â€” App foundation dan dashboard shell

**Tujuan:** menambahkan kerangka dashboard tanpa mengganggu public website.

### Tasks

- [x] P1.1 Tambahkan route dashboard menggunakan router yang sudah ada. Jika belum ada router, usulkan penambahan yang paling sederhana sebelum mengubah struktur.
- [x] P1.2 Pastikan route `/` tetap menuju landing page lama.
- [x] P1.3 Buat `AppLayout` terpisah dari layout landing page.
- [x] P1.4 Buat sidebar dashboard.
- [x] P1.5 Buat topbar/dashboard header.
- [x] P1.6 Buat komponen reusable: Button, Input, Select, StatusBadge, StatCard, Table, EmptyState.
- [x] P1.7 Terapkan style dashboard tanpa mengubah style landing page.
- [x] P1.8 Buat route placeholder untuk Buyer, Supplier, dan Provider.
- [x] P1.9 Buat navigasi role-aware.
- [x] P1.10 Uji desktop dan mobile.

### Deliverable

Dashboard shell yang dapat dibuka melalui route aplikasi, dengan layout publik dan dashboard terpisah.

### Acceptance criteria

- [ ] `/` tetap menampilkan landing page lama.
- [ ] Dashboard memiliki sidebar/topbar.
- [ ] Navigasi antar route placeholder berfungsi.
- [ ] Style dashboard tidak merusak landing page.
- [ ] Layout responsif.

---

## Phase 2 â€” Demo login dan role switching

**Tujuan:** juri dapat mencoba aplikasi sebagai beberapa role tanpa membutuhkan sistem akun produksi.

### Tasks

- [x] P2.1 Buat halaman login demo.
- [x] P2.2 Sediakan akun/opsi masuk sebagai Buyer.
- [x] P2.3 Sediakan akun/opsi masuk sebagai Supplier.
- [x] P2.4 Sediakan akun/opsi masuk sebagai Service Provider.
- [x] P2.5 Simpan role/session demo dengan mekanisme sederhana yang sesuai codebase.
- [x] P2.6 Redirect user ke dashboard role masing-masing.
- [x] P2.7 Batasi route dashboard berdasarkan role di frontend.
- [x] P2.8 Buat logout dan kembali ke landing page/login.
- [x] P2.9 Tambahkan label bahwa akun dan autentikasi adalah mode demo.

### Deliverable

Juri dapat berpindah role dan membuka dashboard masing-masing.

### Acceptance criteria

- [ ] Login demo setiap role berhasil.
- [ ] Redirect sesuai role.
- [ ] Role yang salah tidak dapat membuka halaman role lain melalui navigasi normal.
- [ ] Logout berfungsi.
- [ ] Landing page tetap dapat diakses.

---

## Phase 3 â€” Data demo terpusat dan konsisten

**Tujuan:** semua dashboard menggunakan sumber data yang sama, bukan angka hardcoded yang berbeda-beda di setiap halaman.

### Tasks

- [x] P3.1 Buat folder data/mock sesuai konvensi proyek.
- [x] P3.2 Buat sample users untuk Buyer, Supplier A/B/C, dan Service Provider.
- [x] P3.3 Buat sample commodity cabai merah.
- [x] P3.4 Buat sample RFQ dengan target 2.000 kg.
- [x] P3.5 Buat sample PanenPool yang terhubung ke RFQ.
- [x] P3.6 Buat tiga sample supplier offers: 500 kg, 700 kg, dan 800 kg.
- [x] P3.7 Buat tiga sample supply batches.
- [x] P3.8 Buat sample inspection results: 1.820 kg passed dan 180 kg rejected.
- [x] P3.9 Buat sample service providers dan service offerings.
- [x] P3.10 Buat sample service request, quotation, dan booking.
- [x] P3.11 Buat service/repository layer agar komponen tidak mengakses data mock secara tersebar.
- [x] P3.12 Pastikan KPI dan detail menggunakan sumber data yang sama.
- [x] P3.13 Beri label `Demo Data` pada halaman yang relevan.

### Deliverable

Satu dataset demo PanenBridge yang konsisten untuk seluruh role.

### Acceptance criteria

- [ ] Buyer, Supplier, dan Provider melihat data yang saling berhubungan.
- [ ] Total kuantitas konsisten dengan rincian batch.
- [ ] Tidak ada data sample yang ditampilkan sebagai data live.
- [ ] Tidak ada angka KPI yang ditulis terpisah dari sumber data tanpa alasan.

---

## Phase 4 â€” PanenPool: alur Buyer dan Supplier

**Tujuan:** menyelesaikan alur bisnis utama dari Buyer membuat kebutuhan sampai Supplier mengajukan kontribusi dan Buyer menyetujuinya.

### A. Buyer side

- [ ] P4.1 Buat Buyer Dashboard.
- [ ] P4.2 Buat halaman My Requests.
- [ ] P4.3 Buat form Create Request.
- [ ] P4.4 Validasi komoditas, target quantity, unit, deadline, destination, dan quality specification.
- [ ] P4.5 Saat RFQ dibuat, buat satu PanenPool terkait.
- [ ] P4.6 Buat Request Detail.
- [ ] P4.7 Tampilkan daftar offer dari Supplier.
- [ ] P4.8 Buat action Accept Offer.
- [ ] P4.9 Buat action Reject Offer.
- [ ] P4.10 Tampilkan status offer setelah action.

### B. Supplier side

- [ ] P4.11 Buat Supplier Dashboard.
- [ ] P4.12 Buat Find Requests.
- [ ] P4.13 Buat Request Detail untuk Supplier.
- [ ] P4.14 Buat form Submit Offer.
- [ ] P4.15 Validasi quantity dan availability date.
- [ ] P4.16 Buat My Contributions.
- [ ] P4.17 Buat Contribution Detail.
- [ ] P4.18 Supplier dapat mengonfirmasi komitmen setelah offer diterima Buyer.

### C. Perhitungan dan status

- [ ] P4.19 Pending offer tidak masuk committed quantity.
- [ ] P4.20 Hanya offer yang diterima dan dikonfirmasi yang masuk committed quantity.
- [ ] P4.21 Hitung sisa kebutuhan dari target dikurangi committed quantity.
- [ ] P4.22 Tampilkan status RFQ/Pool secara konsisten.
- [ ] P4.23 Hindari komitmen ganda atau jumlah negatif.
- [ ] P4.24 Tampilkan progress committed, received, dan QC-passed sebagai metrik terpisah.

### Deliverable

Buyer dapat membuat RFQ; Supplier dapat mengajukan offer; Buyer dapat menerima/menolak; progress PanenPool berubah berdasarkan data offer.

### Acceptance criteria

- [ ] RFQ yang dibuat Buyer muncul di daftar Supplier.
- [ ] Supplier dapat mengirim offer.
- [ ] Offer pending belum dihitung sebagai committed.
- [ ] Setelah Buyer menerima dan Supplier mengonfirmasi, committed quantity berubah.
- [ ] Buyer dan Supplier melihat status yang sama.
- [ ] Satu RFQ tidak membuat PanenPool duplikat.

---

## Phase 5 â€” PanenProof: batch dan pemeriksaan kualitas

**Tujuan:** memperlihatkan bahwa pasokan gabungan tetap dapat ditelusuri per supplier/batch.

### Tasks

- [ ] P5.1 Buat struktur data Supply Batch.
- [ ] P5.2 Hubungkan setiap batch dengan offer, supplier, dan pool.
- [ ] P5.3 Buat halaman PanenProof Detail untuk Buyer.
- [ ] P5.4 Buat halaman batch/hasil QC untuk Supplier.
- [ ] P5.5 Tampilkan batch ID, supplier, asal/lokasi, received quantity, dan tanggal penerimaan.
- [ ] P5.6 Tampilkan foto bukti atau placeholder foto yang diberi label demo.
- [ ] P5.7 Tampilkan inspector/provider.
- [ ] P5.8 Tampilkan passed quantity, rejected quantity, grade, dan catatan.
- [ ] P5.9 Hitung total received, passed, rejected, dan pass rate dari data batch.
- [ ] P5.10 Validasi passed + rejected tidak melebihi received.
- [ ] P5.11 Tampilkan disclaimer bahwa PanenProof adalah catatan operasional, bukan sertifikat resmi.

### Deliverable

Buyer dapat melihat hasil QC total dan detail per batch; Supplier dapat melihat hasil QC batch miliknya.

### Acceptance criteria

- [ ] Batch A/B/C tetap terpisah dan terhubung ke supplier masing-masing.
- [ ] Total received = 2.000 kg.
- [ ] Total passed = 1.820 kg.
- [ ] Total rejected = 180 kg.
- [ ] Pass rate = 91%.
- [ ] Angka ringkasan sama dengan jumlah detail batch.

---

## Phase 6 â€” PanenPartner: direktori dan booking sederhana

**Tujuan:** Buyer dapat menemukan penyedia layanan dan membuat permintaan layanan sederhana.

### Buyer side

- [ ] P6.1 Buat direktori Service Provider.
- [ ] P6.2 Tampilkan nama perusahaan, jenis layanan, coverage area, komoditas yang didukung, kapasitas indikatif, dan status verifikasi demo.
- [ ] P6.3 Buat filter minimum berdasarkan jenis layanan dan area.
- [ ] P6.4 Buat Provider Detail.
- [ ] P6.5 Buat action Request Quotation/Select Service.
- [ ] P6.6 Hubungkan permintaan layanan dengan PanenPool terkait.

### Provider side

- [ ] P6.7 Buat Provider Dashboard.
- [ ] P6.8 Buat Service Requests.
- [ ] P6.9 Buat Service Request Detail.
- [ ] P6.10 Buat form quotation sederhana (harga, scope, jadwal, catatan).
- [ ] P6.11 Buyer dapat menerima atau menolak quotation.
- [ ] P6.12 Jika diterima, buat booking.
- [ ] P6.13 Buat My Bookings.
- [ ] P6.14 Provider dapat memperbarui status booking demo.
- [ ] P6.15 Provider dapat menambahkan catatan/laporan pekerjaan.

### Deliverable

Buyer dapat menemukan provider, meminta quotation, menyetujui quotation, dan melihat booking. Provider dapat memproses request dan memperbarui status.

### Acceptance criteria

- [ ] Direktori provider menampilkan sample data yang jelas.
- [ ] Request layanan terhubung dengan pool/RFQ.
- [ ] Provider dapat mengirim quotation.
- [ ] Buyer dapat menerima quotation.
- [ ] Booking muncul di dashboard Buyer dan Provider.
- [ ] Status booking konsisten pada kedua role.

---

## Phase 7 â€” Integrasi akhir, visual polish, dan rehearsal

**Tujuan:** memastikan seluruh alur dapat didemokan tanpa error dan landing page tetap utuh.

### Tasks

- [ ] P7.1 Periksa seluruh route public dan dashboard.
- [ ] P7.2 Periksa semua CTA dan navigasi.
- [ ] P7.3 Periksa semua form dan validasinya.
- [ ] P7.4 Periksa loading, empty, success, dan error state yang relevan.
- [ ] P7.5 Periksa role access pada setiap dashboard.
- [ ] P7.6 Periksa konsistensi status dan angka lintas halaman.
- [ ] P7.7 Periksa responsive mobile (360â€“390 px).
- [ ] P7.8 Periksa responsive tablet (sekitar 768 px).
- [ ] P7.9 Periksa desktop (1280â€“1440 px).
- [ ] P7.10 Periksa kembali landing page sebelum dan sesudah integrasi.
- [ ] P7.11 Jalankan lint/typecheck/build yang tersedia.
- [ ] P7.12 Perbaiki error yang disebabkan perubahan MVP.
- [ ] P7.13 Siapkan akun demo dan reset data demo.
- [ ] P7.14 Lakukan rehearsal alur demo dari awal sampai akhir.
- [ ] P7.15 Siapkan fallback jika interaksi tertentu gagal saat presentasi.

### Deliverable

MVP stabil, responsive, dan siap dipresentasikan.

### Acceptance criteria

- [ ] Landing page lama tetap utuh.
- [ ] Alur Buyer â†’ Supplier â†’ PanenPool dapat dilakukan.
- [ ] PanenProof menampilkan hasil per batch.
- [ ] PanenPartner menampilkan alur request â†’ quotation â†’ booking.
- [ ] Data antar-role konsisten.
- [ ] Build berhasil.
- [ ] Tidak ada blocker pada alur demo utama.

---

# 7. Alur Demo yang Harus Berhasil

Ini adalah acceptance test end-to-end utama. Gunakan urutan ini saat pengujian dan presentasi.

1. [ ] Buka landing page PanenBridge yang sudah ada.
2. [ ] Klik CTA menuju login/demo.
3. [ ] Login sebagai Buyer.
4. [ ] Buka Buyer Dashboard.
5. [ ] Buat RFQ cabai merah dengan target 2.000 kg.
6. [ ] Pastikan PanenPool dibuat untuk RFQ tersebut.
7. [ ] Logout dan login sebagai Supplier A.
8. [ ] Cari RFQ cabai merah dan kirim offer 500 kg.
9. [ ] Ulangi dengan Supplier B (700 kg) dan Supplier C (800 kg), atau gunakan akun demo yang telah disiapkan.
10. [ ] Login kembali sebagai Buyer.
11. [ ] Terima ketiga offer.
12. [ ] Pastikan committed quantity menjadi 2.000 kg setelah supplier mengonfirmasi komitmen (atau gunakan skenario demo yang mengotomatisasi konfirmasi dengan label yang jelas).
13. [ ] Buka PanenPool Detail dan periksa progress.
14. [ ] Buka PanenProof dan periksa batch A/B/C.
15. [ ] Pastikan received 2.000 kg, passed 1.820 kg, rejected 180 kg, pass rate 91%.
16. [ ] Buka PanenPartner.
17. [ ] Pilih provider QC/logistik dari sample directory.
18. [ ] Buat request layanan dan quotation.
19. [ ] Login sebagai Service Provider.
20. [ ] Kirim quotation dan perbarui status booking.
21. [ ] Login kembali sebagai Buyer dan pastikan status booking ikut berubah.

Jika waktu demo terbatas, gunakan dataset seed untuk menyediakan tiga supplier. Namun, tetap demonstrasikan setidaknya satu interaksi offer yang benar-benar mengubah state.

---

# 8. Struktur Kerja Tim dan Kolaborasi

## 8.1 Aturan kolaborasi

- Satu orang bertanggung jawab sebagai **integrator/maintainer** yang menjaga struktur proyek dan menggabungkan pekerjaan.
- Setiap anggota mengambil task yang jelas dari checklist fase.
- Jangan membiarkan dua anggota mengubah file yang sama secara bersamaan tanpa koordinasi.
- Sepakati nama route, komponen, data shape, dan status sebelum membagi pekerjaan paralel.
- Integrasikan pekerjaan sedikit demi sedikit; jangan menunggu semua anggota selesai.
- Semua pekerjaan masuk melalui branch dan Pull Request/Merge Request.
- Setiap PR harus menyertakan ringkasan perubahan dan cara mengujinya.
- Jangan commit file environment berisi secret, credential, atau token.

## 8.2 Pembagian area kerja yang disarankan

Pembagian berikut fleksibel. Sesuaikan dengan jumlah anggota dan kemampuan tim.

| Area | Tanggung jawab | Contoh pekerjaan |
|---|---|---|
| Integrator / Core | Audit, routing, layout, shared components, integrasi | Phase 0â€“1, review PR, build |
| Buyer flow | Halaman dan interaksi Buyer | Dashboard, RFQ, accept/reject, PanenPool |
| Supplier flow | Halaman dan interaksi Supplier | Find Requests, submit offer, contributions |
| Proof & Partner flow | PanenProof dan PanenPartner | Batch/QC, provider directory, quotation, booking |
| QA / UI support | Uji tampilan, responsive, konsistensi | Test checklist, visual review, demo rehearsal |

Jika anggota terbatas, satu anggota boleh menangani lebih dari satu area. Jangan membagi pekerjaan terlalu kecil sampai koordinasi lebih berat daripada implementasinya.

## 8.3 Git workflow

Gunakan nama branch yang sederhana dan konsisten:

```text
main
feature/dashboard-shell
feature/demo-auth
feature/mock-data
feature/buyer-rfq
feature/supplier-offers
feature/panenproof
feature/panenpartner
fix/landing-page-regression
```

Alur kerja:

1. Update branch utama.
2. Buat branch untuk satu fitur/task.
3. Kerjakan perubahan dengan scope terfokus.
4. Jalankan pemeriksaan lokal.
5. Commit dengan pesan yang menjelaskan perubahan.
6. Push branch.
7. Buat Pull Request/Merge Request.
8. Integrator memeriksa konflik, UI, dan dampak ke landing page.
9. Merge setelah lolos pemeriksaan.

Contoh commit:

```text
feat: add buyer request form
feat: add supplier offer workflow
feat: add panenproof batch detail
fix: preserve landing page navigation
style: improve dashboard mobile layout
```

## 8.4 Template task untuk issue/board

Gunakan format berikut untuk setiap pekerjaan:

```text
Task ID:
Judul:
Phase:
Priority: P0 / P1 / P2
PIC:
Reviewer:
Dependencies:

Tujuan:
-

Scope:
-
-

File/area yang kemungkinan disentuh:
-

Acceptance criteria:
- [ ] 
- [ ] 

Test:
- [ ] 
- [ ] 

Status: Backlog / Ready / In Progress / Review / Done
Catatan:
```

## 8.5 Status board

Gunakan satu board bersama dengan kolom:

| Status | Arti |
|---|---|
| Backlog | Belum siap dikerjakan |
| Ready | Scope dan dependency sudah jelas |
| In Progress | Sedang dikerjakan satu PIC |
| Review | Menunggu pemeriksaan/integrasi |
| Done | Sudah di-merge dan acceptance criteria terpenuhi |
| Blocked | Terhambat dependency/keputusan |

Satu task sebaiknya memiliki satu PIC utama. Anggota lain dapat membantu, tetapi tanggung jawab penyelesaian tetap jelas.

---

# 9. Kontrak Teknis Antaranggota

Sebelum pekerjaan paralel dimulai, sepakati hal-hal berikut.

## 9.1 Kontrak route

- Public route yang sudah ada tidak boleh berubah tanpa persetujuan integrator.
- Route dashboard memakai prefix yang konsisten, misalnya `/app/...`.
- Nama route dan parameter ID harus disepakati sebelum halaman dibuat.

## 9.2 Kontrak data

Gunakan istilah dan field yang konsisten:

```js
// Contoh bentuk data konseptual, sesuaikan dengan codebase.
{
  id: "offer-001",
  poolId: "pool-001",
  supplierId: "supplier-001",
  offeredQuantity: 500,
  acceptedQuantity: 500,
  committedQuantity: 500,
  unit: "kg",
  status: "committed"
}
```

Jangan membuat setiap halaman memiliki definisi data sendiri. Buat mock data/repository bersama dan gunakan dari seluruh halaman.

## 9.3 Kontrak status

Gunakan status yang sama lintas komponen:

- RFQ: `draft`, `open`, `partially_fulfilled`, `fulfilled`, `closed`, `cancelled`.
- Pool: `open`, `target_reached`, `intake_closed`, `in_collection`, `quality_check`, `completed`, `reopened`, `cancelled`.
- Offer: `submitted`, `pending_approval`, `accepted`, `rejected`, `committed`, `harvesting`, `ready_for_pickup`, `partially_received`, `received`, `cancelled`, `failed`.
- Batch: `expected`, `received`, `inspection_pending`, `partially_passed`, `passed`, `rejected`, `reinspection_required`.
- Booking: `scheduled`, `in_progress`, `report_submitted`, `accepted_by_client`, `completed`, `disputed`, `cancelled`.

Untuk tampilan, buat satu mapping status â†’ label dan warna. Jangan menulis label status berbeda-beda pada setiap halaman.

## 9.4 Kontrak komponen

Komponen bersama sebaiknya menerima data melalui props dan mengirim event/action melalui mekanisme yang konsisten. Hindari komponen yang mengubah data global secara tersembunyi.

Komponen reusable awal:

- `AppLayout`
- `AppSidebar`
- `AppTopbar`
- `PageHeader`
- `StatCard`
- `StatusBadge`
- `DataTable`
- `ProgressBar`
- `RequestCard`
- `OfferCard`
- `BatchCard`
- `ProviderCard`
- `BookingTimeline`
- `ConfirmDialog`
- `EmptyState`

Tidak perlu membuat seluruh komponen sekaligus. Tambahkan saat kebutuhan nyata muncul.

---

# 10. Strategi Data: Demo-first, tetapi Siap Dikembangkan

Karena target saat ini adalah MVP kompetisi dan data dummy diperbolehkan:

1. Mulai dengan mock data terpusat.
2. Gunakan service/repository layer agar halaman tidak bergantung langsung pada file mock.
3. Simulasikan interaksi utama: create RFQ, submit offer, accept/reject, update status, dan create booking.
4. Pastikan perubahan dapat terlihat saat berpindah halaman atau role.
5. Jika membutuhkan persistensi antar-refresh, pilih mekanisme sederhana yang sesuai codebase dan dokumentasikan keterbatasannya.
6. Sediakan fungsi reset demo agar data dapat dikembalikan ke kondisi awal saat presentasi.
7. Tandai seluruh data contoh dengan label `Demo Data`.

**Jangan membuat backend kompleks hanya demi terlihat lengkap.** Jika backend belum tersedia, jangan mengklaim bahwa data tersimpan di server atau transaksi benar-benar terjadi.

---

# 11. Definition of Done

Sebuah task hanya boleh dipindahkan ke `Done` jika:

- [ ] Implementasi sesuai scope task.
- [ ] Tidak menghapus atau merusak landing page.
- [ ] Route dan navigasi yang terkait berfungsi.
- [ ] Action utama benar-benar mengubah state atau memberi feedback yang jujur.
- [ ] Form memiliki validasi yang relevan.
- [ ] Loading/empty/error/success state tersedia jika diperlukan.
- [ ] Data menggunakan sumber bersama atau service layer yang disepakati.
- [ ] Tampilan konsisten dengan design system.
- [ ] Responsive pada ukuran layar yang relevan.
- [ ] Tidak menimbulkan error console/build.
- [ ] Acceptance criteria task lulus.
- [ ] Perubahan sudah di-review dan di-merge.

---

# 12. Instruksi untuk AI Coding Agent

Gunakan prompt ini saat memulai implementasi atau saat berpindah fase.

```text
Kamu adalah AI coding agent untuk proyek PanenBridge.

Baca:
1. PANENBRIDGE_PRODUCT_SPEC.md sebagai spesifikasi produk lengkap.
2. PANENBRIDGE_MVP_ROADMAP.md sebagai scope implementasi MVP dan urutan kerja.

KONDISI PENTING:
- Landing page PanenBridge menggunakan Vue dan sudah dibuat.
- Jangan menghapus, mengganti, atau menulis ulang landing page yang ada.
- Tugasmu adalah melanjutkan repository yang sekarang dan MENAMBAHKAN fitur MVP.
- Jangan mengganti framework, build tool, package manager, atau struktur besar tanpa alasan teknis dan persetujuan.
- Jangan mengasumsikan struktur repository. Audit dahulu.

CARA KERJA:
1. Audit struktur proyek, package.json, router, layout, komponen, styling, dan asset.
2. Jalankan aplikasi untuk memastikan kondisi awal landing page.
3. Laporkan file yang akan dibuat/diubah dan risiko terhadap landing page.
4. Kerjakan hanya satu Phase atau task yang diminta.
5. Jangan melompat ke fase berikutnya sebelum acceptance criteria fase sekarang terpenuhi.
6. Gunakan mock data terpusat/service layer jika backend belum tersedia.
7. Setiap tombol, form, tab, filter, dan navigasi harus memiliki perilaku yang jelas.
8. Jangan menyebut fitur demo sebagai fitur produksi.
9. Setelah perubahan, jalankan lint/typecheck/build yang tersedia.
10. Periksa kembali landing page dan route `/` setelah perubahan.

ATURAN SCOPE:
- Ikuti P0 terlebih dahulu.
- Jangan mengerjakan P1/P2 tanpa diminta.
- Jangan menambahkan fitur di luar dokumen tanpa menjelaskan alasan dan meminta persetujuan.
- PanenPool, PanenProof, dan PanenPartner harus menggunakan data yang saling terhubung.
- Committed, received, dan QC-passed quantity harus tetap dipisahkan.

TASK YANG DIKERJAKAN SEKARANG:
[TULIS PHASE DAN TASK ID DI SINI]

Sebelum coding, berikan:
- Ringkasan pemahaman task.
- File yang akan dibuat/diubah.
- Komponen yang akan digunakan ulang.
- Data/state yang diperlukan.
- Risiko dan cara memastikan landing page tetap aman.
- Acceptance criteria yang akan diuji.

Setelah coding, laporkan:
- File yang berubah.
- Fitur yang selesai.
- Cara menjalankan/menguji.
- Hasil lint/build/test.
- Acceptance criteria yang lulus/belum lulus.
- Catatan pekerjaan lanjutan.
```

---

# 13. Ringkasan Urutan Prioritas

| Urutan | Phase | Hasil utama | Prioritas |
|---:|---|---|---|
| 0 | Audit repository | Codebase dipahami dan landing page diamankan | Wajib |
| 1 | App foundation | Dashboard shell ditambahkan | P0 |
| 2 | Demo auth | Bisa masuk sebagai Buyer/Supplier/Provider | P0 |
| 3 | Demo data | Dataset terpusat dan konsisten | P0 |
| 4 | PanenPool | RFQ dan kontribusi supplier end-to-end | P0 |
| 5 | PanenProof | Batch dan QC dapat ditelusuri | P0 |
| 6 | PanenPartner | Provider, quotation, dan booking sederhana | P0 |
| 7 | Polish & QA | MVP stabil untuk presentasi | P0 |
| 8 | Admin/reputation tambahan | Fitur pelengkap | P1 |

**Saran eksekusi:** selesaikan satu alur vertikal yang bisa didemokan sebelum memperluas halaman. Contohnya: Buyer membuat RFQ â†’ Supplier mengirim offer â†’ Buyer menerima offer â†’ PanenPool memperbarui progress. Setelah alur ini stabil, lanjutkan ke PanenProof dan PanenPartner.

---

## 14. Catatan Keputusan yang Belum Boleh Diasumsikan

Hal-hal berikut harus dipastikan melalui audit atau keputusan tim, bukan ditebak oleh AI agent:

- Apakah Vue Router sudah terpasang?
- Apakah proyek menggunakan JavaScript atau TypeScript?
- Apakah sudah ada sistem state management?
- Apakah data demo perlu bertahan setelah browser di-refresh?
- Apakah backend/API sudah tersedia atau MVP sepenuhnya frontend demo?
- Apakah seluruh UI menggunakan Bahasa Indonesia atau English?
- Siapa integrator yang menyetujui perubahan struktur dan dependency?

Jika belum diputuskan, pilih solusi paling sederhana yang tidak merusak codebase saat ini dan tuliskan asumsi tersebut di catatan implementasi.

---

# 15. Progress log implementasi

> **Konvensi ceklis otomatis:** setiap task yang benar-benar selesai diubah dari `- [ ]` menjadi
> `- [x]` dan **wajib** dicatat di tabel ini beserta bukti (file, perintah, atau commit).
> Jangan mencentang task yang belum diverifikasi. Task Fase 4–7 masih `[ ]` karena baru berupa
> struktur file template. Ringkasan status: **Fase 0–3 selesai, Fase 4–7 belum.**

| Tanggal | Fase | Task selesai | Bukti |
|---|---|---|---|
| 21 Des 2026 | 0 | P0.1–P0.10 audit codebase & baseline commit | Baseline `e4a2b1f`; strukur proyek, stack, token, dan landing page tercatat di `docs/checkpoint.md` |
| 21 Des 2026 | 1 | P1.1–P1.5, P1.7–P1.9 shell dashboard | `src/router/index.ts`, `src/layouts/AppLayout.vue`, `src/layouts/AuthLayout.vue`, `src/app/navigation.ts`; landing tetap di `/` (tes `LandingPage.spec.ts`, `router.spec.ts`) |
| 21 Des 2026 | 2 | P2.1–P2.9 login demo & guard role | `src/pages/LoginPage.vue`, `src/stores/auth.ts`, `server/routes/auth.ts`, `server/middleware/auth.ts`; uji API: login 200, `/api/me` 200, password salah 401, role salah 403, logout 200 |
| 21 Des 2026 | 3 | P3.1–P3.10, P3.13 data demo terpusat & label | `database/schema.sql`, `database/seed.sql` (7 user, 3 offer, 3 batch, 3 inspeksi), `npm run db:init` sukses |
| 21 Des 2026 | 4–7 | Struktur file template (belum diisi) | 19 halaman di `src/pages/{buyer,supplier,provider,admin}` + 9 file stub API di `server/routes/*` (mengembalikan 501 dengan referensi task) |
| 21 Des 2026 | 1 | P1.6, P1.10 komponen reusable & uji responsif | `src/components/ui/AppInput.vue`, `AppSelect.vue`, `EmptyState.vue`; `scripts/ui-check.ts` (Chrome headless) 33/33 lolos di 390/768/1280; bug overflow mobile di `S06ProductPreview.vue` diperbaiki (`grid-cols-1` + `min-w-0`) |
| 21 Des 2026 | 2 | Verifikasi browser P2.6–P2.8 + halaman 403/404 | `scripts/ui-check.ts`: login → `/app/buyer`, role salah → `/403`, logout → `/`, route terproteksi → `/login`; `src/pages/ForbiddenPage.vue`, `src/pages/NotFoundPage.vue`; tes `src/pages/LoginPage.spec.ts`, `src/router/guard.spec.ts` |
| 21 Des 2026 | 3 | P3.11–P3.12 repository & konsistensi data | `server/repositories/poolSummary.ts`, `demoOverview.ts`, `server/routes/demo.ts` (`/api/demo/summary`), `src/services/demo.ts`; `scripts/verify-demo-data.ts` — 28/28 pemeriksaan lolos |

**Verifikasi terakhir (21 Des 2026):**

- `npm run typecheck` — lolos tanpa error.
- `npm run test` — 7 file, 33 tes lolos (landing, router guard, login redirect, domain kuantitas, validasi form, data demo).
- `npm run build` — lolos; landing dan login dipisah per chunk.
- `npm run db:init` — 7 user demo, 3 offer, 3 batch.
- `npm run db:verify` — 28/28 pemeriksaan konsistensi lolos (committed 2.000, received 2.000, passed 1.820, rejected 180, pass rate 91%).
- `npm run ui:check` — 33/33 pemeriksaan UI lolos di 390/768/1280 px memakai Chrome headless: tanpa overflow horizontal, login/redirect role, 403, logout, tanpa error konsol.
- Uji API langsung: `/api/health` 200, login buyer/supplier 200, `/api/me` 200, role salah 403, password salah 401, logout 200, `/api/demo/summary` 200, `/api/buyer/requests` 501 (stub jujur).

**Celah yang belum dicentang (sengaja):**

- Seluruh Fase 4–7 masih template kosong; centang hanya setelah halaman dan endpoint-nya diisi serta diverifikasi.

