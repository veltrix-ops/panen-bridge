# PanenBridge --- Product Requirements & AI Agent Implementation Guide

> **Dokumen utama untuk AI coding agent**\
> Versi: 1.0\
> Tanggal: 18 Desember 2026\
> Status: Product definition / MVP specification\
> Nama produk: **PanenBridge**\
> Tagline: **Connecting Local Harvests to Global Opportunities.**

------------------------------------------------------------------------

## 0. Instruksi utama untuk AI Agent

Dokumen ini adalah sumber kebenaran utama untuk membangun PanenBridge.
Baca seluruh dokumen sebelum mengubah atau membuat kode.

### 0.1 Cara bekerja

1.  **Audit repository terlebih dahulu.** Periksa framework, struktur
    folder, dependency, routing, database, autentikasi, komponen UI, dan
    kode yang sudah ada.
2.  Jangan mengganti stack, menghapus struktur, atau melakukan rewrite
    besar tanpa alasan teknis yang jelas.
3.  Jika repository masih kosong, usulkan stack yang sederhana dan
    konsisten sebelum implementasi. Jangan menambahkan teknologi hanya
    karena terlihat canggih.
4.  Implementasikan secara bertahap berdasarkan prioritas pada
    bagian 17. Selesaikan satu alur end-to-end sebelum berpindah ke
    modul berikutnya.
5.  Sebelum coding, tuliskan rencana singkat: halaman yang dibuat,
    komponen yang dipakai ulang, data yang dibutuhkan, dan file yang
    akan disentuh.
6.  Setelah coding, jalankan pemeriksaan yang tersedia: lint, type
    check, test, build, dan perbaiki error yang disebabkan oleh
    perubahan.
7.  Jangan mengklaim fitur sudah berfungsi jika hanya berupa tampilan
    statis.
8.  Jika backend belum tersedia, gunakan mock data yang realistis dan
    abstraction/service layer agar integrasi backend dapat dilakukan
    kemudian. Tandai dengan jelas fitur yang masih demo.
9.  Jangan membuat tombol dekoratif yang tidak melakukan apa pun. Setiap
    tombol, link, filter, tab, form, menu, dan action harus memiliki
    perilaku yang jelas.
10. Jangan membuat data bisnis palsu seolah-olah data live. Gunakan
    label "Demo data" atau "Sample data" jika sesuai.
11. Pertahankan konsistensi istilah, status, warna, navigasi, dan pola
    interaksi di seluruh aplikasi.
12. Hindari overengineering. Fokus pada alur utama PanenPool,
    PanenProof, dan PanenPartner.

### 0.2 Aturan keputusan produk

-   PanenBridge adalah **platform B2B untuk mempertemukan pembeli hasil
    pertanian, pemasok lokal, dan penyedia layanan pascapanen**.
-   Jangan mengubahnya menjadi marketplace B2C umum.
-   Empat role MVP: `buyer`, `supplier`, `service_provider`, dan
    `admin`.
-   Jangan menambahkan role terpisah untuk QC Inspector atau Hub
    Operator pada MVP. Keduanya merupakan staf/operasi milik Service
    Provider.
-   Buyer adalah pihak yang membuat kebutuhan/RFQ dan menjadi pengambil
    keputusan akhir atas supplier serta service provider.
-   PanenPool dibuat dari Buyer Request/RFQ, bukan dibuat oleh supplier.
-   Jangan menyamakan jumlah komitmen supplier, jumlah barang diterima,
    dan jumlah barang lolos QC.
-   PanenProof adalah catatan inspeksi internal/operasional. Jangan
    menyebutnya sebagai sertifikat ekspor, sertifikat fitosanitari, atau
    jaminan kepatuhan ekspor resmi.
-   Rating dan verifikasi adalah dua hal berbeda.
-   Payment gateway tidak termasuk kebutuhan MVP.
-   Jangan mengimplementasikan fitur yang tidak ada dalam dokumen ini
    tanpa menjelaskan alasan dan meminta persetujuan.

### 0.3 Jika ada informasi yang belum ditentukan

Pilih solusi paling sederhana yang: - menjaga alur bisnis tetap benar; -
mudah dipahami pengguna; - mudah diuji dan didemokan; - tidak mengunci
arsitektur untuk pengembangan berikutnya.

Catat asumsi tersebut di README atau catatan implementasi. Jangan
mengarang aturan bisnis yang berisiko.

------------------------------------------------------------------------

# 1. Ringkasan Produk

## 1.1 Apa itu PanenBridge?

PanenBridge adalah platform B2B Agricultural Supply Chain & Service
Network yang menghubungkan petani, kelompok tani, koperasi, dan pemasok
hasil pertanian dengan buyer berskala lebih besar seperti eksportir,
importir, distributor, pengolah makanan, dan pembeli grosir.

Platform membantu buyer mengumpulkan pasokan dari beberapa supplier,
memantau penerimaan serta kualitas setiap batch, dan menemukan penyedia
layanan seperti Quality Control (QC), collection hub, packing house,
laboratorium, cold storage, serta layanan pascapanen lainnya.

## 1.2 Masalah yang ingin diselesaikan

Masalah berikut merupakan **hipotesis produk** yang perlu divalidasi,
bukan klaim bahwa seluruh petani atau buyer selalu mengalaminya.

1.  **Supply fragmentation** --- pasokan dari supplier kecil tersebar
    sehingga satu supplier mungkin tidak dapat memenuhi volume besar
    sendirian.
2.  **Quality & traceability** --- buyer membutuhkan informasi asal,
    kuantitas, kualitas, dan hasil inspeksi yang dapat ditelusuri per
    batch.
3.  **Operational accessibility** --- proses pengumpulan, pemeriksaan,
    pengemasan, penyimpanan, dan layanan pascapanen memerlukan mitra
    yang tepat di lokasi yang sesuai.

## 1.3 Solusi utama

-   Menggabungkan kontribusi beberapa supplier untuk memenuhi satu
    permintaan buyer melalui **PanenPool**.
-   Mencatat asal, jumlah, dan hasil pemeriksaan setiap batch melalui
    **PanenProof**.
-   Menghubungkan pengguna dengan penyedia layanan pascapanen melalui
    **PanenPartner**.

## 1.4 Target pengguna

### Buyer

-   Eksportir dan importir.
-   Distributor.
-   Pengolah makanan.
-   Pedagang grosir atau institusi yang membeli hasil pertanian dalam
    jumlah besar.

### Supplier

-   Petani individu.
-   Kelompok tani.
-   Koperasi.
-   Pemasok hasil pertanian lokal.

### Service Provider

-   Penyedia Quality Control.
-   Collection hub / aggregation center.
-   Packing house.
-   Laboratorium.
-   Cold storage.
-   Penyedia layanan pascapanen lainnya.

### Administrator

-   Tim pengelola platform yang memeriksa akun, dokumen, listing
    layanan, dan laporan.

------------------------------------------------------------------------

# 2. Tujuan, Batasan, dan Indikator Keberhasilan

## 2.1 Tujuan MVP

1.  Buyer dapat membuat permintaan pasokan/RFQ.
2.  Sistem membuat PanenPool untuk RFQ tersebut.
3.  Supplier dapat menemukan RFQ dan mengirim penawaran kontribusi.
4.  Buyer dapat menerima atau menolak penawaran supplier.
5.  Dashboard dapat membedakan committed, received, dan QC-passed
    quantity.
6.  Batch pasokan dapat dicatat dan diperiksa melalui PanenProof.
7.  Buyer dapat menemukan penyedia layanan, meminta quotation, memilih
    provider, dan melihat status booking.
8.  Setiap role memiliki dashboard dan navigasi yang sesuai.

## 2.2 Bukan tujuan MVP

Jangan prioritaskan hal berikut sebelum alur utama selesai:

-   Payment gateway dan escrow.
-   Otomatisasi logistik end-to-end.
-   Perhitungan harga komoditas real-time.
-   Integrasi bea cukai atau sistem sertifikasi ekspor pemerintah.
-   Penerbitan sertifikat fitosanitari resmi.
-   IoT sensor dan pelacakan kendaraan real-time.
-   AI grading kualitas hasil panen.
-   Algoritma matching berbasis machine learning.
-   Chat real-time kompleks.
-   Aplikasi mobile native.
-   Multi-tenant enterprise dengan permission yang kompleks.

## 2.3 Indikator keberhasilan demo

Demo MVP dianggap berhasil jika skenario berikut dapat dilakukan tanpa
memanipulasi data secara manual di tengah demo:

1.  Buyer membuat RFQ cabai merah sebanyak 2.000 kg.
2.  Tiga supplier mengajukan kontribusi 500 kg, 700 kg, dan 800 kg.
3.  Buyer menerima ketiga penawaran dan total komitmen menjadi 2.000 kg.
4.  Sistem menampilkan committed quantity secara terpisah dari received
    dan QC-passed quantity.
5.  Collection Hub mencatat batch yang diterima.
6.  QC Provider memasukkan hasil pemeriksaan tiap batch.
7.  Dashboard menunjukkan total diterima 2.000 kg, lolos QC 1.820 kg,
    ditolak 180 kg, dan pass rate 91%.
8.  Buyer menemukan service provider dan membuat booking.
9.  Status dan data aktivitas dapat dilihat oleh role yang berwenang.

------------------------------------------------------------------------

# 3. Modul Inti Produk

## 3.1 PanenPool

**Pertanyaan yang dijawab: "Who supplies the demand?"**

PanenPool mengumpulkan kontribusi dari beberapa supplier untuk memenuhi
satu kebutuhan buyer.

Fitur: - Dibuat otomatis ketika Buyer Request dibuat. - Daftar RFQ yang
tersedia untuk supplier. - Supplier mengirim offer/kontribusi
kuantitas. - Buyer menerima atau menolak offer. - Progress committed
quantity. - Progress received quantity. - Progress QC-passed quantity. -
Status intake/pool. - Pool dapat dibuka kembali jika terjadi kekurangan
pasokan.

## 3.2 PanenProof

**Pertanyaan yang dijawab: "Can the supply meet the standard?"**

PanenProof menyimpan informasi asal dan hasil pemeriksaan setiap supply
batch.

Fitur: - Batch ID unik. - Identitas supplier dan pool terkait. -
Kuantitas diterima. - Tanggal dan waktu penerimaan. - Foto kondisi
produk/kemasan. - Inspector/provider yang melakukan pemeriksaan. -
Standar kualitas dari RFQ. - Kuantitas lolos dan ditolak. - Grade,
catatan, dan laporan pemeriksaan. - Riwayat inspeksi jika dilakukan
pemeriksaan ulang.

## 3.3 PanenPartner

**Pertanyaan yang dijawab: "Who helps fulfill the demand?"**

PanenPartner menghubungkan buyer/supplier dengan perusahaan penyedia
layanan pascapanen.

Fitur: - Direktori service provider. - Filter tipe layanan, area,
komoditas, kapasitas, ketersediaan, dan kualifikasi. - Detail provider
dan service offering. - Request quotation. - Provider mengirim
quotation. - Buyer memilih/menyetujui provider. - Booking dan status
pekerjaan. - Laporan layanan.

Satu PanenPool dapat menggunakan beberapa provider. Satu perusahaan
provider dapat menawarkan beberapa jenis layanan.

------------------------------------------------------------------------

# 4. Role, Permission, dan Akses

Gunakan empat role berikut secara konsisten.

  -----------------------------------------------------------------------
  Role                                Tanggung jawab utama
  ----------------------------------- -----------------------------------
  `buyer`                             Membuat RFQ, memilih supplier,
                                      memantau pool, memilih provider,
                                      menerima hasil

  `supplier`                          Mengelola komoditas, mencari RFQ,
                                      mengirim offer, mengelola
                                      kontribusi dan batch

  `service_provider`                  Mengelola layanan/lokasi, menerima
                                      request, mengirim quotation,
                                      menjalankan booking, mengunggah
                                      laporan

  `admin`                             Verifikasi, moderasi, pengelolaan
                                      pengguna, dan monitoring platform
  -----------------------------------------------------------------------

## 4.1 Aturan akses umum

-   Pengguna yang belum login hanya dapat mengakses public website dan
    halaman autentikasi.
-   Pengguna login hanya dapat mengakses dashboard sesuai role.
-   Buyer tidak boleh mengubah data internal inspeksi yang dimasukkan
    provider, tetapi dapat melihat dan memberi respons terhadap laporan.
-   Supplier hanya dapat mengubah data offer miliknya sesuai status.
-   Service Provider hanya dapat mengelola request, booking, dan laporan
    yang ditujukan kepadanya.
-   Admin memiliki akses pengelolaan platform sesuai kebutuhan MVP.
-   Validasi permission wajib dilakukan di backend, bukan hanya
    menyembunyikan tombol di frontend.

## 4.2 Verifikasi

Status verifikasi akun: - `unverified` - `pending` - `verified` -
`rejected`

Verifikasi akun tidak sama dengan rating transaksi.

Untuk QC provider, informasi akreditasi/kualifikasi harus terpisah: -
Nama akreditasi/kualifikasi. - Ruang lingkup. - Nomor dokumen jika
ada. - Masa berlaku. - Status pemeriksaan admin.

Jangan menampilkan provider sebagai "terakreditasi" hanya karena
ratingnya tinggi.

------------------------------------------------------------------------

# 5. Alur Bisnis End-to-End

Contoh utama demo: buyer membutuhkan **2.000 kg cabai merah** untuk
tujuan pengiriman Singapura.

## 5.1 Buyer membuat RFQ

Buyer mengisi: - Commodity: Red Chili / Cabai Merah. - Quantity: 2.000
kg. - Target price: opsional. - Quality specification / grade. -
Deadline pemenuhan. - Destination: Singapore. - Delivery/collection
preference. - Required services: QC, collection hub, packing, dan/atau
layanan lain. - Notes dan dokumen pendukung jika ada.

Setelah RFQ berhasil dibuat, sistem membuat satu PanenPool yang
terhubung dengan RFQ tersebut.

## 5.2 Supplier mengajukan offer

Contoh: - Supplier A menawarkan 500 kg. - Supplier B menawarkan 700
kg. - Supplier C menawarkan 800 kg.

Offer yang masih `pending` tidak dihitung sebagai committed quantity.

Buyer dapat menerima atau menolak setiap offer. Setelah diterima dan
supplier mengonfirmasi komitmen, kuantitas masuk ke committed quantity.

## 5.3 Perhitungan kuantitas

Wajib memisahkan tiga angka berikut:

-   **Committed Quantity:** jumlah yang telah disetujui buyer dan
    dikonfirmasi supplier.
-   **Received Quantity:** jumlah barang yang benar-benar diterima di
    collection hub.
-   **QC Passed Quantity:** jumlah barang yang dinyatakan lolos
    pemeriksaan.

Jangan pernah menganggap committed 100% berarti barang sudah diterima
atau lolos QC.

Contoh: - Committed: 2.000 kg. - Received: 2.000 kg. - QC Passed: 1.820
kg. - Rejected: 180 kg. - Pass rate: 91%.

Rumus: -
`commitment_progress = committed_quantity / target_quantity * 100` -
`received_progress = received_quantity / target_quantity * 100` -
`qc_pass_rate = passed_quantity / inspected_quantity * 100`

Tangani pembagian dengan nol. Batasi atau beri penanda jika angka
melebihi target karena buyer menyetujui kelebihan pasokan.

## 5.4 Penerimaan dan inspeksi batch

Setiap kontribusi supplier harus dapat dilacak sebagai satu atau lebih
Supply Batch. Jangan hanya menyimpan total gabungan pool.

Contoh hasil: - Batch A / Supplier A: 500 kg diterima, 470 kg lolos, 30
kg ditolak. - Batch B / Supplier B: 700 kg diterima, 700 kg lolos, 0 kg
ditolak. - Batch C / Supplier C: 800 kg diterima, 650 kg lolos, 150 kg
ditolak.

Total: - Received: 2.000 kg. - Passed: 1.820 kg. - Rejected: 180 kg. -
QC pass rate: 91%.

## 5.5 Pemilihan Service Provider

Setelah lokasi supplier diketahui, sistem dapat membantu buyer menemukan
provider berdasarkan: 1. Jenis layanan. 2. Area layanan. 3. Kemampuan
menangani komoditas. 4. Kapasitas. 5. Ketersediaan. 6.
Kualifikasi/akreditasi jika relevan.

Setelah filter wajib terpenuhi, kandidat dapat diurutkan berdasarkan
harga, jarak, jadwal, kapasitas, dan reputasi. Buyer tetap menjadi
pengambil keputusan akhir.

Satu pool dapat memiliki beberapa provider. Contoh: Provider A menangani
supplier A dan B, Provider B menangani supplier C.

## 5.6 Penyelesaian

Setelah layanan dan penerimaan selesai: - Provider mengunggah laporan. -
Buyer meninjau dan menerima laporan. - Booking ditandai selesai. -
Aktivitas yang selesai dapat diberi rating oleh pihak terkait. - Buyer
dapat meminta pool dibuka kembali jika pasokan lolos QC belum mencukupi.

------------------------------------------------------------------------

# 6. Status dan Aturan Bisnis

Gunakan enum/status yang konsisten di database, API, dan UI.

## 6.1 Buyer Request / RFQ

Rekomendasi status: - `draft` - `open` - `partially_fulfilled` -
`fulfilled` - `closed` - `cancelled`

Aturan: - RFQ yang `open` dapat menerima offer. - RFQ `closed` atau
`cancelled` tidak menerima offer baru. - Buyer dapat menutup RFQ. -
Status `fulfilled` tidak boleh hanya didasarkan pada committed quantity;
definisikan pemenuhan berdasarkan kebutuhan operasional yang disetujui
buyer.

## 6.2 PanenPool

Rekomendasi status: - `open` - `target_reached` - `intake_closed` -
`in_collection` - `quality_check` - `completed` - `reopened` -
`cancelled`

Aturan: - Pool dibuat otomatis dari RFQ. - Pending offer tidak
dihitung. - Intake dapat ditutup ketika target komitmen tercapai. -
Jangan otomatis menyatakan pool selesai saat target komitmen tercapai. -
Buyer/admin dapat membuka kembali intake jika ada pembatalan atau
kekurangan setelah QC. - Kelebihan komitmen memerlukan persetujuan
buyer.

## 6.3 Supplier Offer

Status: - `submitted` - `pending_approval` - `accepted` - `rejected` -
`committed` - `harvesting` - `ready_for_pickup` - `partially_received` -
`received` - `cancelled` - `failed`

Aturan: - Offer dibuat oleh supplier. - Buyer menerima/menolak. -
Setelah diterima, supplier mengonfirmasi komitmen. - Perubahan kuantitas
setelah diterima harus tercatat. - Offer yang dibatalkan tidak dihitung
sebagai komitmen aktif.

## 6.4 Supply Batch

Status: - `expected` - `received` - `inspection_pending` -
`partially_passed` - `passed` - `rejected` - `reinspection_required`

## 6.5 Quality Inspection

Status: - `draft` - `submitted` - `reviewed` - `reinspection_required` -
`voided`

Hasil: - `passed` - `partially_passed` - `rejected`

Validasi: - Passed quantity + rejected quantity tidak boleh melebihi
received quantity. - Simpan inspector, waktu, standar yang digunakan,
dan riwayat perubahan. - Inspeksi ulang sebaiknya membuat record baru,
bukan menghapus hasil lama.

## 6.6 Service Request / Booking

Service request: - `requested` - `quoted` - `accepted` - `declined` -
`cancelled`

Booking/workflow: - `scheduled` - `in_progress` - `report_submitted` -
`accepted_by_client` - `completed` - `disputed` - `cancelled`

## 6.7 Rating

-   Hanya transaksi/booking yang selesai yang dapat diberi rating.
-   Satu pihak hanya dapat memberi satu review per aktivitas yang
    memenuhi syarat.
-   Rating supplier dan service provider dipisah.
-   Rating dapat dimoderasi admin.
-   Tampilkan jumlah review bersama nilai rata-rata.

------------------------------------------------------------------------

# 7. Sitemap dan Daftar Halaman Lengkap

Aplikasi terdiri dari dua area utama: 1. **Public Website** --- halaman
sebelum login. 2. **Application Dashboard** --- aplikasi setelah login
dengan navigasi sesuai role.

Daftar route di bawah adalah rancangan. Sesuaikan konvensi routing
dengan framework yang sudah digunakan, tetapi jangan menghilangkan
kebutuhan halaman dan alur.

## 7.1 Public Website

  -----------------------------------------------------------------------
  Route                   Halaman                 Tujuan
  ----------------------- ----------------------- -----------------------
  `/`                     Home                    Menjelaskan produk dan
                                                  mengarahkan pengguna
                                                  untuk bergabung

  `/how-it-works`         How It Works            Menjelaskan alur dari
                                                  RFQ sampai QC dan
                                                  layanan

  `/buyers`               For Buyers              Menjelaskan manfaat
                                                  bagi buyer

  `/suppliers`            For Suppliers           Menjelaskan manfaat
                                                  bagi petani/supplier

  `/partners`             For Service Partners    Mengajak perusahaan
                                                  layanan bergabung

  `/commodities`          Commodities             Menampilkan kategori
                                                  komoditas yang didukung

  `/about`                About                   Misi, visi, dan latar
                                                  belakang produk

  `/contact`              Contact                 Kontak dan formulir
                                                  pertanyaan
  -----------------------------------------------------------------------

### 7.1.1 Home `/`

Bagian halaman: 1. **Navbar** - Logo PanenBridge. - Link: How It Works,
Buyers, Suppliers, Partners, Commodities, About. - Tombol Login. -
Tombol CTA "Join PanenBridge". - Mobile navigation menu. 2. **Hero** -
Headline: "Connecting Local Harvests to Global Opportunities." -
Deskripsi singkat tentang penggabungan pasokan, transparansi kualitas,
dan jaringan layanan. - CTA utama: "Explore How It Works". - CTA kedua:
"Join as a Partner" atau "Get Started". - Visual hasil pertanian dan
jaringan supply chain. 3. **Problem** - Supply fragmentation. - Quality
transparency. - Access to post-harvest services. 4. **Solution / Value
Proposition** - Collective sourcing. - Batch-level traceability. -
Service provider network. 5. **Three Core Modules** - PanenPool. -
PanenProof. - PanenPartner. - Masing-masing berisi penjelasan dan link
ke penjelasan detail. 6. **How It Works** - Buyer posts request. -
Suppliers contribute. - Services support fulfillment. - Batches are
inspected. - Buyer reviews results. 7. **For Each Audience** - Buyer. -
Supplier. - Service Provider. 8. **Example / Impact Illustration** -
Contoh satu permintaan 2.000 kg yang dipenuhi tiga supplier. - Tandai
sebagai ilustrasi/demo, bukan statistik aktual. 9. **Supported
Commodities** - Kartu kategori komoditas. 10. **Trust & Transparency** -
Verifikasi profil. - Catatan batch. - Hasil QC. - Jelaskan bahwa
PanenProof bukan sertifikasi ekspor resmi. 11. **FAQ** 12. **Final CTA**
13. **Footer** - Navigasi, kontak, legal links jika tersedia, copyright.

### 7.1.2 How It Works `/how-it-works`

-   Ringkasan workflow.
-   Diagram atau stepper alur buyer.
-   Alur supplier.
-   Alur service provider.
-   Penjelasan tiga metrik kuantitas.
-   Contoh data 2.000 kg.
-   CTA daftar.

### 7.1.3 For Buyers `/buyers`

-   Hero untuk buyer B2B.
-   Tantangan mencari pasokan dalam volume besar.
-   Cara membuat RFQ.
-   Cara PanenPool mengumpulkan supplier.
-   Cara PanenProof menyajikan hasil QC.
-   Cara PanenPartner menemukan layanan.
-   Contoh dashboard buyer.
-   CTA register sebagai buyer.

### 7.1.4 For Suppliers `/suppliers`

-   Hero untuk petani/supplier.
-   Cara menemukan permintaan buyer.
-   Cara mengajukan kontribusi.
-   Cara memantau status offer dan batch.
-   Penjelasan profil, verifikasi, dan reputasi.
-   CTA register sebagai supplier.

### 7.1.5 For Service Partners `/partners`

-   Hero untuk penyedia layanan.
-   Jenis layanan yang dapat ditawarkan.
-   Cara menerima service request.
-   Cara mengirim quotation.
-   Cara mengelola booking dan laporan.
-   Informasi kualifikasi/akreditasi yang dapat ditampilkan.
-   CTA register sebagai service provider.

### 7.1.6 Commodities `/commodities`

-   Katalog kategori komoditas.
-   Search dan filter kategori jika jumlah data cukup.
-   Kartu komoditas: nama, kategori, deskripsi singkat, foto.
-   Jangan membuat harga real-time jika belum ada sumber data.
-   Jangan menampilkan stok seolah live jika hanya sample data.

### 7.1.7 About `/about`

-   Misi.
-   Visi.
-   Mengapa PanenBridge dibangun.
-   Prinsip: collaboration, transparency, accessibility.
-   Jangan membuat klaim dampak sosial/ekonomi yang belum terbukti.

### 7.1.8 Contact `/contact`

-   Email/kanal kontak hanya jika sudah ditentukan.
-   Form: name, email, subject, message.
-   Validasi input.
-   Success/error state.
-   Jika backend belum tersedia, gunakan demo submission yang diberi
    label jelas; jangan berpura-pura pesan benar-benar terkirim.

## 7.2 Authentication

  Route                 Halaman
  --------------------- ---------------------------------------------
  `/login`              Login
  `/register`           Pilih role / mulai registrasi
  `/register/role`      Role selection
  `/register/profile`   Form profil sesuai role
  `/forgot-password`    Permintaan reset password
  `/reset-password`     Form password baru, jika mekanisme tersedia

### Login

-   Email dan password.
-   Show/hide password.
-   Validasi required dan format email.
-   Loading, error, dan success state.
-   Redirect berdasarkan role.
-   Link forgot password dan register.

### Registration

Role selection: - Buyer. - Supplier. - Service Provider.

Form profil buyer: - Company name. - Country. - Business type. - Contact
person. - Phone. - Business address. - Optional company documents.

Form profil supplier: - Farmer/group/cooperative name. - Supplier
type. - Location. - Commodities. - Estimated capacity. - Contact
person. - Phone. - Optional supporting documents.

Form profil service provider: - Company name. - Service types. -
Coverage area. - Commodity capability. - Capacity. - Contact person. -
Phone. - Qualifications/accreditations if relevant. - Optional
supporting documents.

Admin tidak dapat mendaftar melalui public registration. Akun admin
dibuat melalui mekanisme internal/seed yang aman.

## 7.3 Buyer Dashboard Routes

  Route                      Halaman
  -------------------------- ----------------------------
  `/buyer/dashboard`         Buyer Dashboard
  `/buyer/requests/create`   Create Request
  `/buyer/requests`          My Requests
  `/buyer/requests/:id`      Request Detail
  `/buyer/pools/:id`         PanenPool Detail
  `/buyer/suppliers`         Supplier Directory
  `/buyer/proof/:id`         PanenProof Detail
  `/buyer/partners`          Service Provider Directory
  `/buyer/bookings/:id`      Booking Detail
  `/buyer/reviews`           Reviews
  `/buyer/profile`           Profile & Settings

### 7.3.1 Buyer Dashboard `/buyer/dashboard`

Komponen: - Greeting dan ringkasan akun. - KPI cards: - Active
Requests. - Total Committed Quantity. - Total Received Quantity. - QC
Passed Quantity. - Active Service Bookings. - Request status overview. -
PanenPool progress list. - Recent supplier offers. - Recent
QC/inspection updates. - Service booking status. - Quick actions: Create
Request, View Pools, Find Partners. - Empty state jika belum ada
request. - Semua angka harus berasal dari data yang sama dengan halaman
detail.

### 7.3.2 Create Request `/buyer/requests/create`

Form: - Request title. - Commodity selector. - Target quantity. - Unit
(kg, ton, pieces, box, dan lain-lain sesuai dukungan). - Target price /
price range (optional). - Quality specification. - Grade/size/variety
jika relevan. - Packaging requirement. - Harvest/availability date. -
Fulfillment deadline. - Destination country/city. - Collection/delivery
preference. - Required services multi-select. - Additional notes. -
Attachment upload jika didukung.

Perilaku: - Validasi required fields. - Draft/save jika fitur
tersedia. - Preview sebelum submit bila memungkinkan. - Submit membuat
Buyer Request dan satu PanenPool terkait. - Tampilkan confirmation dan
arahkan ke Request Detail. - Cegah submit ganda. - Simpan snapshot
spesifikasi kualitas untuk acuan inspeksi.

### 7.3.3 My Requests `/buyer/requests`

-   Tabel/list seluruh request milik buyer.
-   Search berdasarkan nama/komoditas.
-   Filter status, komoditas, dan tanggal.
-   Sort terbaru, deadline, atau progress.
-   Kolom: Request ID, commodity, target quantity, committed, received,
    QC passed, deadline, status.
-   Action: view detail, edit jika masih draft/open dan diizinkan,
    close/cancel sesuai aturan.
-   Pagination jika data banyak.
-   Empty state dan loading/error state.

### 7.3.4 Request Detail `/buyer/requests/:id`

-   Ringkasan RFQ.
-   Spesifikasi kualitas yang dikunci.
-   Destination dan deadline.
-   Status request.
-   Ringkasan PanenPool.
-   Supplier offers list.
-   Accept/reject offer.
-   Detail supplier.
-   Catatan aktivitas/timeline.
-   Link ke PanenPool Detail.
-   Required services.
-   Edit/cancel hanya sesuai status dan permission.

### 7.3.5 PanenPool Detail `/buyer/pools/:id`

Ini adalah salah satu halaman demo terpenting.

Bagian: - Pool header: ID, komoditas, target, deadline, status. - Three
separate progress cards/bars: 1. Committed Quantity. 2. Received
Quantity. 3. QC Passed Quantity. - Supplier contribution table: -
Supplier. - Offered quantity. - Accepted quantity. - Confirmed
commitment. - Received quantity. - QC passed. - Offer status. - Pending
offers section dengan accept/reject action. - Supplier location
summary. - Pool timeline. - Shortfall/remaining quantity indicator. -
Action reopen intake jika diperbolehkan. - Link PanenProof. - Link
PanenPartner. - Jangan menggunakan satu progress bar untuk mewakili
ketiga metrik. - Pending offer tidak masuk committed total.

### 7.3.6 Supplier Directory `/buyer/suppliers`

-   Search supplier.
-   Filter lokasi, komoditas, kapasitas, verification status.
-   Supplier card/table.
-   Nama, lokasi, komoditas, kapasitas indikatif, status verifikasi,
    rating dan jumlah review.
-   Supplier detail drawer/page jika dibuat.
-   Jangan menyamakan kapasitas indikatif dengan stok aktual.
-   Jangan menampilkan data pribadi yang tidak diperlukan.

### 7.3.7 PanenProof Detail `/buyer/proof/:id`

-   Ringkasan pool/RFQ.
-   Total received, passed, rejected, pass rate.
-   Daftar batch per supplier.
-   Batch ID.
-   Supplier dan lokasi asal.
-   Received quantity.
-   Inspection date.
-   Inspector/provider.
-   Result badge.
-   Passed/rejected quantity.
-   Grade.
-   Foto bukti.
-   Catatan.
-   Inspection report detail.
-   Riwayat inspeksi/re-inspection.
-   Quality standard snapshot dari RFQ.
-   Download/export report jika implementasi memungkinkan.
-   Disclaimer: catatan PanenProof bukan sertifikat ekspor atau
    sertifikasi fitosanitari resmi.

### 7.3.8 PanenPartner Directory `/buyer/partners`

-   Search service provider.
-   Filter service type.
-   Filter coverage area/location.
-   Filter commodity capability.
-   Filter capacity.
-   Filter availability.
-   Filter qualification/accreditation where relevant.
-   Sort by price, distance, schedule, capacity, reputation.
-   Provider cards:
    -   Company name.
    -   Services.
    -   Coverage.
    -   Capacity.
    -   Availability.
    -   Qualification status/scope if relevant.
    -   Rating and review count.
    -   Verification status.
-   Provider detail:
    -   Company profile.
    -   Service offerings.
    -   Service locations.
    -   Capacity and availability.
    -   Pricing/quotation approach.
    -   Qualifications.
    -   Reviews.
-   CTA Request Quotation.
-   Buyer remains final decision-maker.
-   Mandatory filters must be applied before ranking.

### 7.3.9 Booking Detail `/buyer/bookings/:id`

-   Provider and service information.
-   Related PanenPool/RFQ.
-   Service location.
-   Requested schedule.
-   Quotation breakdown.
-   Payer/payment status as simple informational fields only.
-   Booking status timeline.
-   Provider notes.
-   Uploaded service report.
-   Buyer action accept report / request revision / dispute if
    supported.
-   Mark completed only after required conditions.
-   CTA review after completion.

### 7.3.10 Reviews `/buyer/reviews`

-   Reviews received, if buyer rating is implemented.
-   Reviews given to suppliers/providers.
-   Pending review list.
-   Rating form with criteria.
-   Review history.
-   Report review action if available.
-   Only completed activity can be reviewed.

### 7.3.11 Profile `/buyer/profile`

-   Company information.
-   Contact person.
-   Address and country.
-   Business type.
-   Documents and verification status.
-   Account settings.
-   Password change.
-   Notification preferences if implemented.

## 7.4 Supplier Dashboard Routes

  Route                           Halaman
  ------------------------------- ----------------------
  `/supplier/dashboard`           Supplier Dashboard
  `/supplier/commodities`         My Commodities
  `/supplier/requests`            Find Buyer Requests
  `/supplier/requests/:id`        Buyer Request Detail
  `/supplier/contributions`       My Contributions
  `/supplier/contributions/:id`   Contribution Detail
  `/supplier/batches`             My Supply Batches
  `/supplier/proof/:id`           Batch Proof Detail
  `/supplier/partners`            Service Partners
  `/supplier/reviews`             My Reputation
  `/supplier/profile`             Profile & Settings

### 7.4.1 Supplier Dashboard

-   KPI: Active Contributions, Committed Quantity, Received Quantity, QC
    Passed Quantity, Average Rating.
-   New buyer requests matching supplier commodities.
-   Contribution status overview.
-   Upcoming harvest/availability.
-   Recent batch/QC results.
-   Recent reviews.
-   Quick actions: Add Commodity, Find Requests, View Contributions.

### 7.4.2 My Commodities

-   List komoditas yang ditawarkan.
-   Add/edit/archive commodity.
-   Fields: commodity, variety, location, estimated capacity, unit,
    season/availability, description, photos.
-   Kapasitas adalah estimasi, bukan stok real-time kecuali sistem
    inventory dibuat.
-   Validasi angka dan unit.

### 7.4.3 Find Buyer Requests

-   List RFQ berstatus open dan relevan.
-   Search commodity/title.
-   Filter location/destination, quantity range, deadline, required
    services.
-   Card/detail summary: buyer/company (sesuai privacy), commodity,
    target quantity, quality requirements, destination, deadline,
    current committed progress.
-   CTA View Request / Submit Offer.
-   Supplier tidak dapat membuat RFQ atas nama buyer.

### 7.4.4 Buyer Request Detail `/supplier/requests/:id`

-   Informasi kebutuhan buyer.
-   Target quantity dan unit.
-   Quality specifications.
-   Destination.
-   Deadline.
-   Current pool progress (informasi yang boleh dibagikan).
-   Form submit offer:
    -   Offered quantity.
    -   Expected availability/harvest date.
    -   Proposed price (optional).
    -   Notes.
    -   Supporting photos/documents.
-   Validasi quantity dan kapasitas supplier.
-   Confirmation setelah submit.
-   Cegah duplicate active offer jika aturan produk melarangnya.

### 7.4.5 My Contributions

-   Daftar offer/contribution milik supplier.
-   Filter status dan tanggal.
-   Kolom: RFQ, commodity, offered, accepted, committed, received, QC
    passed, status.
-   Action sesuai status: confirm commitment, update permitted details,
    cancel request jika diperbolehkan.

### 7.4.6 Contribution Detail

-   Request/pool information.
-   Offer history.
-   Status timeline.
-   Accepted and committed quantity.
-   Schedule.
-   Linked supply batches.
-   Received and QC results.
-   Buyer notes jika ada.
-   Cancellation/issue reporting jika didukung.

### 7.4.7 My Supply Batches

-   Daftar batch milik supplier.
-   Batch ID, pool, received quantity, date, inspection status,
    passed/rejected.
-   Search/filter.
-   Klik untuk detail batch.
-   Supplier tidak dapat mengubah hasil QC setelah dikirim inspector.

### 7.4.8 Batch Proof Detail

-   Batch identity.
-   Supplier contribution.
-   Received quantity.
-   Inspection result.
-   Passed/rejected quantity.
-   Grade.
-   Photos.
-   Notes.
-   Inspector/provider.
-   Inspection history.
-   Supplier dapat melihat hasil; dispute/correction workflow hanya jika
    tersedia.

### 7.4.9 Service Partners

-   Direktori layanan yang relevan bagi supplier.
-   Filter lokasi dan service type.
-   Provider details.
-   Supplier dapat merekomendasikan provider yang sudah dikenal untuk
    pool, tetapi buyer tetap menyetujui pilihan akhir.

### 7.4.10 My Reputation

-   Average supplier rating.
-   Review count.
-   Breakdown criteria:
    -   Product Quality.
    -   Quantity Accuracy.
    -   On-time Delivery.
    -   Communication.
    -   Consistency.
-   Review list.
-   Reply/report feature hanya jika masuk scope.

### 7.4.11 Supplier Profile

-   Nama petani/kelompok/koperasi.
-   Tipe supplier.
-   Lokasi.
-   Kontak.
-   Komoditas.
-   Estimated capacity.
-   Foto.
-   Dokumen.
-   Verification status.
-   Account settings.

## 7.5 Service Provider Dashboard Routes

  Route                      Halaman
  -------------------------- ------------------------
  `/provider/dashboard`      Provider Dashboard
  `/provider/services`       My Services
  `/provider/locations`      Service Locations
  `/provider/requests`       Service Requests
  `/provider/requests/:id`   Service Request Detail
  `/provider/bookings`       My Bookings
  `/provider/bookings/:id`   Booking Detail
  `/provider/reports`        Service Reports
  `/provider/reviews`        Reviews
  `/provider/profile`        Company Profile

### 7.5.1 Provider Dashboard

-   KPI: New Requests, Pending Quotations, Active Bookings, Completed
    Jobs, Average Rating.
-   Request inbox.
-   Upcoming schedule.
-   Active booking status.
-   Reports awaiting submission.
-   Recent reviews.
-   Quick actions: Add Service, Manage Locations, View Requests.

### 7.5.2 My Services

-   Create/edit/archive service offering.
-   Satu provider dapat memiliki banyak offerings.
-   Fields:
    -   Service type.
    -   Description.
    -   Supported commodities.
    -   Capacity and unit.
    -   Pricing model / indicative price (optional).
    -   Coverage area.
    -   Availability.
    -   Qualification requirements/documents.
-   Contoh service type:
    -   QC Inspection.
    -   Collection Hub.
    -   Packing House.
    -   Laboratory Testing.
    -   Cold Storage.
    -   Post-harvest Handling.

### 7.5.3 Service Locations

-   Daftar lokasi operasional.
-   Add/edit/archive location.
-   Address, city, province, country.
-   Coordinates only if map feature is implemented.
-   Coverage radius/areas.
-   Operating hours.
-   Capacity.
-   Contact information.
-   Jangan mewajibkan peta interaktif untuk MVP.

### 7.5.4 Service Requests

-   Inbox request yang ditujukan kepada provider.
-   Filter status, service type, date.
-   Buyer/request summary.
-   Commodity, quantity, location, requested date.
-   CTA View / Submit Quotation / Decline.

### 7.5.5 Service Request Detail

-   Buyer and pool context.
-   Required service.
-   Commodity and quantity.
-   Location(s).
-   Requested schedule.
-   Special requirements.
-   Form submit quotation:
    -   Price.
    -   Cost breakdown (optional).
    -   Scope of work.
    -   Proposed schedule.
    -   Valid-until date.
    -   Notes.
-   Provider dapat decline dengan alasan opsional.
-   Buyer dapat menerima/menolak quotation.

### 7.5.6 My Bookings

-   Daftar booking.
-   Filter status, schedule, service type.
-   Buyer, service, location, pool, date, status.
-   Action update status sesuai workflow.

### 7.5.7 Booking Detail

-   Booking summary.
-   Accepted quotation.
-   Work scope.
-   Schedule and location.
-   Assigned internal staff (opsional, bukan role platform baru).
-   Progress/status timeline.
-   Notes and attachments.
-   Upload report.
-   Report submission and revision state.
-   Mark in progress / report submitted sesuai permission.

### 7.5.8 Service Reports

-   List laporan.
-   Booking ID.
-   Service type.
-   Completion date.
-   Report status.
-   Report detail: work performed, quantity handled, findings, photos,
    attachments, notes.
-   Buyer acceptance state.
-   Jangan menyebut laporan provider sebagai sertifikat resmi kecuali
    dokumen resmi benar-benar tersedia dan diverifikasi.

### 7.5.9 Reviews

-   Average rating dan review count.
-   Criteria:
    -   Service Quality.
    -   Professionalism.
    -   Timeliness.
    -   Report Accuracy.
    -   Cost Transparency.
-   Review list.

### 7.5.10 Company Profile

-   Company details.
-   Contact person.
-   Service locations.
-   Service offerings.
-   Coverage.
-   Documents and qualifications.
-   Verification status.
-   Account settings.

## 7.6 Admin Dashboard Routes

  Route                    Halaman
  ------------------------ --------------------
  `/admin/dashboard`       Admin Overview
  `/admin/users`           User Management
  `/admin/verifications`   Verification Queue
  `/admin/requests`        Request Management
  `/admin/services`        Service Management
  `/admin/inspections`     QC Monitoring
  `/admin/reviews`         Review Moderation
  `/admin/settings`        Platform Settings

### 7.6.1 Admin Overview

-   KPI: Total Users, Buyers, Suppliers, Service Providers, Active
    Requests, Active Pools, Pending Verifications.
-   Recent registrations.
-   Verification queue summary.
-   Recent platform activity.
-   Flagged content/reviews.
-   Charts only if data is meaningful; avoid decorative charts without
    purpose.

### 7.6.2 User Management

-   Search/filter users by role, status, verification.
-   View user detail.
-   Activate/suspend account.
-   View profile and documents.
-   Record admin action/audit trail.
-   Do not expose password or secrets.

### 7.6.3 Verification Queue

-   Pending buyer/supplier/provider profiles.
-   Document preview/download if supported.
-   Approve/reject.
-   Rejection reason required.
-   Verification history and reviewer.
-   Provider qualifications/accreditations reviewed separately from
    general account verification.

### 7.6.4 Request Management

-   List RFQs.
-   Search/filter by status, commodity, buyer.
-   View request and linked pool.
-   Close/flag request if policy violation.
-   Record reason and admin action.

### 7.6.5 Service Management

-   Review provider offerings.
-   Approve/hide inappropriate listings.
-   Review service categories.
-   Manage reports/complaints.

### 7.6.6 QC Monitoring

-   List inspections and batches.
-   Filter provider, status, commodity, date.
-   View inspection details and evidence.
-   Flag suspicious/incomplete records.
-   Admin monitoring does not mean admin is the inspector.

### 7.6.7 Review Moderation

-   List reported reviews.
-   View context and linked completed activity.
-   Hide/restore review with reason.
-   Preserve audit history.
-   Do not arbitrarily edit a user's rating.

### 7.6.8 Platform Settings

-   Commodity categories.
-   Service categories.
-   Units.
-   Basic platform configuration.
-   Admin account/security settings where appropriate.

------------------------------------------------------------------------

# 8. Komponen UI yang Harus Reusable

Bangun design system dan shared components agar halaman konsisten.

## 8.1 Global components

-   `AppLogo`
-   `PublicNavbar`
-   `PublicFooter`
-   `MobileNavigation`
-   `PageHeader`
-   `Breadcrumbs`
-   `Button`
-   `IconButton`
-   `Input`
-   `Textarea`
-   `Select`
-   `MultiSelect`
-   `DatePicker`
-   `FileUpload`
-   `SearchInput`
-   `FilterBar`
-   `Tabs`
-   `Modal` / `Dialog`
-   `Drawer`
-   `DropdownMenu`
-   `Tooltip`
-   `Toast` / notification
-   `EmptyState`
-   `LoadingState` / skeleton
-   `ErrorState`
-   `ConfirmDialog`
-   `Pagination`

## 8.2 Dashboard components

-   `DashboardLayout`
-   `Sidebar`
-   `SidebarNavigation`
-   `Topbar`
-   `UserMenu`
-   `NotificationMenu`
-   `StatCard`
-   `DataTable`
-   `StatusBadge`
-   `ProgressBar`
-   `Timeline`
-   `ActivityFeed`
-   `DetailSection`
-   `InfoCard`
-   `MetricComparison`
-   `ChartCard` (hanya bila dibutuhkan)

## 8.3 Panen-specific components

-   `RequestCard`
-   `RequestSummary`
-   `SupplierOfferCard`
-   `SupplierOfferTable`
-   `PoolProgress`
-   `QuantityMetric`
-   `ContributionTable`
-   `SupplyBatchCard`
-   `BatchStatus`
-   `InspectionResult`
-   `QualityGradeBadge`
-   `InspectionEvidenceGallery`
-   `ProviderCard`
-   `ServiceOfferingCard`
-   `QuotationCard`
-   `BookingTimeline`
-   `ServiceReportViewer`
-   `RatingSummary`
-   `RatingForm`
-   `VerificationStatus`

## 8.4 Aturan komponen

-   Gunakan komponen yang sama untuk pola yang sama.
-   Jangan membuat komponen generik yang terlalu kompleks hanya demi
    reuse.
-   Komponen menerima data melalui props dan tidak mengakses data global
    secara tersembunyi.
-   State form harus jelas.
-   Komponen tabel memiliki loading, empty, error, dan pagination state
    jika relevan.
-   Status badge menggunakan mapping warna yang konsisten.

------------------------------------------------------------------------

# 9. UI/UX dan Visual Direction

## 9.1 Brand personality

PanenBridge harus terasa: - Professional. - Trustworthy. - Fresh. -
Modern. - Accessible. - B2B-oriented.

Hindari tampilan yang terlalu childish, terlalu ramai, atau menyerupai
toko online konsumen.

## 9.2 Warna awal

  Token               Hex         Penggunaan
  ------------------- ----------- -----------------------------
  Primary Forest      `#166534`   Primary CTA, navigasi aktif
  Secondary Emerald   `#16A34A`   Aksen dan success
  Background          `#F8FAF7`   Background halaman
  Surface             `#FFFFFF`   Card dan panel
  Text                `#1E293B`   Teks utama
  Muted               `#64748B`   Teks sekunder
  Warning             `#F59E0B`   Pending/attention
  Danger              `#DC2626`   Rejected/error
  Border              `#E2E8F0`   Border dan divider

Gunakan design token/CSS variables bila stack mendukung.

## 9.3 Typography dan layout

-   Gunakan maksimal dua keluarga font.
-   Hierarki heading jelas.
-   Spacing konsisten.
-   Dashboard menggunakan layout SaaS dengan sidebar dan topbar.
-   Public website menggunakan section yang lega dan visual
    produk/pertanian.
-   Hindari terlalu banyak gradient, shadow, dan rounded card yang
    berlebihan.
-   Pastikan kontras teks memadai.

## 9.4 Image direction

-   Gunakan foto hasil pertanian, petani, proses pengumpulan, packing,
    dan pemeriksaan kualitas.
-   Hindari gambar yang tidak relevan dengan supply chain pertanian.
-   Gunakan placeholder konsisten jika gambar belum tersedia.
-   Jangan menggunakan foto sebagai pengganti informasi penting.
-   Optimalkan ukuran gambar.

## 9.5 Responsive behavior

Wajib diuji pada: - Mobile: sekitar 360--390 px. - Tablet: sekitar 768
px. - Desktop: sekitar 1280--1440 px.

Aturan: - Sidebar berubah menjadi drawer/mobile navigation. - Tabel
lebar menggunakan horizontal scroll atau mobile card layout. - Form satu
kolom di mobile. - CTA tetap mudah dijangkau. - Tidak boleh ada
horizontal overflow yang tidak disengaja. - Modal dan dropdown tidak
boleh keluar viewport.

## 9.6 Accessibility

-   Label form terhubung ke input.
-   Semua action dapat diakses dengan keyboard.
-   Focus state terlihat.
-   Jangan hanya mengandalkan warna untuk status.
-   Gambar informatif memiliki alt text.
-   Error form ditampilkan dekat field terkait.
-   Gunakan semantic HTML.

------------------------------------------------------------------------

# 10. Data Model dan Relasi Database

Model berikut adalah rancangan konseptual. Sesuaikan naming dan tipe
data dengan stack. Jangan membuat seluruh tabel sekaligus jika belum
diperlukan oleh tahap MVP.

## 10.1 Entitas utama

### `users`

-   `id`
-   `name`
-   `email` (unique)
-   `password_hash`
-   `role` (`buyer`, `supplier`, `service_provider`, `admin`)
-   `account_status`
-   `email_verified_at`
-   `created_at`
-   `updated_at`

### `buyer_profiles`

-   `id`
-   `user_id` (FK users)
-   `company_name`
-   `country`
-   `business_type`
-   `contact_person`
-   `phone`
-   `address`
-   `verification_status`
-   timestamps

### `supplier_profiles`

-   `id`
-   `user_id` (FK users)
-   `supplier_name`
-   `supplier_type`
-   `location`
-   `contact_person`
-   `phone`
-   `estimated_capacity`
-   `capacity_unit`
-   `verification_status`
-   timestamps

### `service_provider_profiles`

-   `id`
-   `user_id` (FK users)
-   `company_name`
-   `contact_person`
-   `phone`
-   `description`
-   `verification_status`
-   timestamps

### `commodities`

-   `id`
-   `name`
-   `category`
-   `description`
-   `image`
-   `is_active`

### `supplier_commodities`

-   `id`
-   `supplier_profile_id`
-   `commodity_id`
-   `variety`
-   `estimated_capacity`
-   `unit`
-   `availability_start`
-   `availability_end`
-   `location`
-   `description`

### `buyer_requests`

-   `id`
-   `buyer_profile_id`
-   `title`
-   `commodity_id`
-   `target_quantity`
-   `unit`
-   `target_price_min` (nullable)
-   `target_price_max` (nullable)
-   `quality_specification` (structured JSON or normalized fields)
-   `quality_specification_snapshot`
-   `destination`
-   `deadline`
-   `required_services`
-   `notes`
-   `status`
-   timestamps

### `panen_pools`

-   `id`
-   `buyer_request_id` (unique FK)
-   `status`
-   `intake_open`
-   `created_at`
-   `updated_at`

Satu Buyer Request memiliki tepat satu PanenPool pada MVP.

### `supplier_offers`

-   `id`
-   `panen_pool_id`
-   `supplier_profile_id`
-   `offered_quantity`
-   `accepted_quantity` (nullable)
-   `committed_quantity` (default 0)
-   `proposed_price` (nullable)
-   `availability_date`
-   `notes`
-   `status`
-   timestamps

### `supply_batches`

-   `id`
-   `supplier_offer_id`
-   `panen_pool_id`
-   `supplier_profile_id`
-   `batch_code` (unique)
-   `expected_quantity` (nullable)
-   `received_quantity` (default 0)
-   `received_at`
-   `location`
-   `packaging_condition`
-   `photos`
-   `status`
-   timestamps

Satu accepted offer dapat memiliki satu atau beberapa batch.

### `service_provider_profiles`

Profil perusahaan provider. Jangan membuat tabel duplikat dengan nama
sama jika sudah ada di atas.

### `service_offerings`

-   `id`
-   `service_provider_profile_id`
-   `service_type`
-   `name`
-   `description`
-   `supported_commodities`
-   `capacity`
-   `capacity_unit`
-   `coverage_areas`
-   `indicative_price` (nullable)
-   `availability`
-   `qualification_details`
-   `status`
-   timestamps

### `service_locations`

-   `id`
-   `service_provider_profile_id`
-   `name`
-   `address`
-   `city`
-   `province`
-   `country`
-   `latitude` (nullable)
-   `longitude` (nullable)
-   `capacity`
-   `operating_hours`

### `service_requests`

-   `id`
-   `panen_pool_id`
-   `buyer_profile_id`
-   `service_type`
-   `location`
-   `required_schedule`
-   `scope`
-   `status`
-   timestamps

### `service_request_recipients` (opsional)

Jika satu service request ditawarkan ke beberapa provider, gunakan
pivot/recipient table atau desain quotation yang setara.

### `service_quotations`

-   `id`
-   `service_request_id`
-   `service_provider_profile_id`
-   `price`
-   `cost_breakdown`
-   `scope_of_work`
-   `proposed_schedule`
-   `valid_until`
-   `notes`
-   `status`
-   timestamps

### `service_bookings`

-   `id`
-   `service_request_id`
-   `service_quotation_id`
-   `service_provider_profile_id`
-   `buyer_profile_id`
-   `panen_pool_id`
-   `schedule`
-   `status`
-   `payment_status` (informational only)
-   timestamps

### `quality_inspections`

-   `id`
-   `supply_batch_id`
-   `service_booking_id` (nullable)
-   `inspector_user_id`
-   `inspection_date`
-   `standard_snapshot`
-   `passed_quantity`
-   `rejected_quantity`
-   `result`
-   `grade`
-   `photos`
-   `notes`
-   `status`
-   timestamps

Satu batch dapat memiliki beberapa inspection records untuk mendukung
re-inspection. Tentukan record mana yang menjadi hasil terkini tanpa
menghapus histori.

### `service_reports`

-   `id`
-   `service_booking_id`
-   `submitted_by`
-   `report_data`
-   `attachments`
-   `status`
-   `submitted_at`
-   `reviewed_at`

### `ratings`

-   `id`
-   `reviewer_user_id`
-   `reviewed_user_id`
-   `related_booking_id` (nullable)
-   `related_offer_id` (nullable)
-   `review_type` (`supplier`, `service_provider`)
-   `overall_score`
-   `criteria_scores`
-   `comment`
-   `moderation_status`
-   timestamps

### `verification_documents`

-   `id`
-   `user_id`
-   `document_type`
-   `file_path`
-   `status`
-   `reviewed_by`
-   `reviewed_at`
-   `rejection_reason`

### `notifications`

-   `id`
-   `user_id`
-   `type`
-   `title`
-   `message`
-   `read_at`
-   `related_type`
-   `related_id`
-   timestamps

### `audit_logs`

-   `id`
-   `actor_user_id`
-   `action`
-   `entity_type`
-   `entity_id`
-   `before_data`
-   `after_data`
-   `created_at`

## 10.2 Relasi penting

-   User memiliki satu profile sesuai role.
-   Buyer Request memiliki satu PanenPool.
-   PanenPool memiliki banyak Supplier Offers.
-   Supplier Offer dimiliki satu Supplier.
-   Supplier Offer yang diterima dapat menghasilkan satu atau beberapa
    Supply Batches.
-   PanenPool memiliki banyak Service Requests.
-   Service Request menerima banyak Service Quotations.
-   Service Request dapat menghasilkan satu Service Booking yang dipilih
    buyer (atau lebih jika kebutuhan layanan memang terpisah).
-   PanenPool dapat memiliki banyak Service Bookings.
-   Supply Batch memiliki banyak Quality Inspections.
-   Service Booking dapat memiliki Service Report.
-   Rating harus terhubung dengan aktivitas yang telah selesai.

## 10.3 Integritas data

-   Gunakan foreign key dan constraint.
-   Gunakan transaksi database saat menerima offer dan memperbarui
    komitmen agar tidak terjadi race condition.
-   Pastikan satu buyer request tidak membuat pool ganda.
-   Pastikan offer pending/rejected/cancelled tidak masuk committed
    quantity.
-   Pastikan quantity tidak negatif.
-   Pastikan passed + rejected tidak melebihi received.
-   Gunakan decimal yang sesuai untuk kuantitas dan harga.
-   Simpan timestamp secara konsisten; tampilkan sesuai timezone
    pengguna.
-   Gunakan soft delete hanya jika sesuai kebutuhan audit.
-   Jangan menyimpan password plaintext.

------------------------------------------------------------------------

# 11. API / Service Layer yang Dibutuhkan

Nama endpoint di bawah adalah rekomendasi REST. Sesuaikan konvensi
framework.

## 11.1 Authentication & profile

-   `POST /api/auth/register`
-   `POST /api/auth/login`
-   `POST /api/auth/logout`
-   `GET /api/me`
-   `PATCH /api/me/profile`
-   `POST /api/auth/forgot-password`
-   `POST /api/auth/reset-password`

## 11.2 Buyer Requests

-   `GET /api/buyer/requests`
-   `POST /api/buyer/requests`
-   `GET /api/buyer/requests/{id}`
-   `PATCH /api/buyer/requests/{id}`
-   `POST /api/buyer/requests/{id}/close`

Create request harus membuat PanenPool dalam satu transaksi database.

## 11.3 PanenPool & Offers

-   `GET /api/pools`
-   `GET /api/pools/{id}`
-   `GET /api/pools/{id}/offers`
-   `POST /api/pools/{id}/offers`
-   `POST /api/offers/{id}/accept`
-   `POST /api/offers/{id}/reject`
-   `POST /api/offers/{id}/confirm-commitment`
-   `POST /api/pools/{id}/reopen`

Validasi role, ownership, status, dan quantity di backend.

## 11.4 Batches & PanenProof

-   `GET /api/pools/{id}/batches`
-   `GET /api/batches/{id}`
-   `POST /api/batches`
-   `PATCH /api/batches/{id}/receipt`
-   `POST /api/batches/{id}/inspections`
-   `GET /api/batches/{id}/inspections`
-   `GET /api/pools/{id}/proof`

## 11.5 PanenPartner

-   `GET /api/providers`
-   `GET /api/providers/{id}`
-   `GET /api/providers/{id}/offerings`
-   `POST /api/service-requests`
-   `GET /api/service-requests`
-   `GET /api/service-requests/{id}`
-   `POST /api/service-requests/{id}/quotations`
-   `POST /api/quotations/{id}/accept`
-   `POST /api/quotations/{id}/reject`
-   `GET /api/bookings`
-   `GET /api/bookings/{id}`
-   `PATCH /api/bookings/{id}/status`
-   `POST /api/bookings/{id}/reports`

## 11.6 Reviews

-   `GET /api/reviews`
-   `POST /api/reviews`
-   `POST /api/reviews/{id}/report`

## 11.7 Admin

-   `GET /api/admin/users`
-   `PATCH /api/admin/users/{id}/status`
-   `GET /api/admin/verifications`
-   `POST /api/admin/verifications/{id}/approve`
-   `POST /api/admin/verifications/{id}/reject`
-   `GET /api/admin/inspections`
-   `GET /api/admin/reviews`
-   `PATCH /api/admin/reviews/{id}/moderation`

Jangan membangun semua endpoint sekaligus. Implementasikan sesuai
prioritas dan kebutuhan halaman.

------------------------------------------------------------------------

# 12. Notification Requirements

Notifikasi MVP dapat berupa in-app notification sederhana.

Trigger yang disarankan: - Buyer menerima supplier offer baru. -
Supplier menerima keputusan buyer. - Supplier diminta mengonfirmasi
komitmen. - Batch diterima di hub. - Hasil QC tersedia. - Buyer menerima
quotation provider. - Provider menerima service request. - Quotation
diterima/ditolak. - Booking berubah status. - Service report dikirim. -
Report diterima/diminta revisi. - Verifikasi akun berubah status.

Jika notification center belum selesai, minimal tampilkan feedback
langsung pada alur utama. Jangan membuat sistem real-time kompleks untuk
MVP.

------------------------------------------------------------------------

# 13. Search, Filter, dan Matching

## 13.1 Supplier discovery

Filter: - Commodity. - Location. - Estimated capacity. - Verification
status. - Availability.

## 13.2 RFQ discovery

Filter: - Commodity. - Quantity range. - Destination. - Deadline. -
Required service. - Status.

## 13.3 Service provider matching

Urutan logika: 1. Filter wajib berdasarkan service type. 2. Filter
coverage area. 3. Filter commodity capability. 4. Filter capacity. 5.
Filter availability. 6. Filter qualification/accreditation jika relevan.
7. Urutkan kandidat yang lolos berdasarkan preferensi seperti price,
distance, schedule, capacity, dan reputation.

Jangan biarkan rating tinggi mengalahkan syarat wajib yang tidak
terpenuhi. Jika data lokasi belum tersedia, tampilkan hasil berdasarkan
area teks dan jangan mengarang jarak.

------------------------------------------------------------------------

# 14. Security, Privacy, dan Reliability

-   Hash password dengan mekanisme standar framework.
-   Validasi seluruh input di backend.
-   Otorisasi berbasis role dan ownership.
-   Lindungi upload file: tipe, ukuran, nama file, akses, dan
    penyimpanan.
-   Jangan expose private documents ke publik.
-   Jangan menyimpan secret/API key di frontend atau repository.
-   Gunakan environment variables.
-   Batasi request sensitif jika stack mendukung rate limiting.
-   Gunakan CSRF protection sesuai arsitektur.
-   Escape/sanitize konten pengguna untuk mencegah XSS.
-   Jangan mengandalkan validasi frontend.
-   Catat aksi admin penting dalam audit log.
-   Jangan tampilkan informasi kontak pribadi supplier secara terbuka
    tanpa kebutuhan/izin.
-   Sediakan error state yang tidak membocorkan stack trace atau secret.
-   Gunakan backup dan migration yang dapat diulang untuk database.

------------------------------------------------------------------------

# 15. Demo Data dan Skenario Pengujian

Gunakan sample data konsisten untuk presentasi. Beri label bahwa data
adalah data demo.

## 15.1 Demo actors

-   Buyer: Nusantara Fresh Export.
-   Supplier A: Tani Makmur.
-   Supplier B: Kelompok Tani Sejahtera.
-   Supplier C: Koperasi Agro Mandiri.
-   Provider A: FreshCheck QC Services.
-   Provider B: AgroHub Collection Center.

Nama di atas adalah data fiktif untuk demo.

## 15.2 Demo RFQ

-   Commodity: Red Chili.
-   Target: 2.000 kg.
-   Destination: Singapore.
-   Deadline: tanggal demo yang ditentukan.
-   Required services: QC Inspection, Collection Hub, Packing.
-   Quality specification: gunakan spesifikasi contoh yang jelas diberi
    label demo.

## 15.3 Demo offers

  Supplier                         Offered   Accepted/Committed
  ------------------------- -------------- --------------------
  Tani Makmur                       500 kg               500 kg
  Kelompok Tani Sejahtera           700 kg               700 kg
  Koperasi Agro Mandiri             800 kg               800 kg
  **Total**                   **2.000 kg**         **2.000 kg**

## 15.4 Demo QC

  Supplier                        Received         Passed     Rejected
  ------------------------- -------------- -------------- ------------
  Tani Makmur                       500 kg         470 kg        30 kg
  Kelompok Tani Sejahtera           700 kg         700 kg         0 kg
  Koperasi Agro Mandiri             800 kg         650 kg       150 kg
  **Total**                   **2.000 kg**   **1.820 kg**   **180 kg**

QC pass rate = 1.820 / 2.000 × 100 = **91%**.

## 15.5 Acceptance tests

### Buyer

-   Dapat login sebagai buyer.
-   Dapat membuat RFQ.
-   Sistem membuat satu PanenPool.
-   Dapat melihat offer.
-   Dapat menerima/menolak offer.
-   Dashboard menghitung tiga metrik secara benar.
-   Dapat membuka detail PanenProof.
-   Dapat mencari provider dan meminta quotation.
-   Dapat menerima quotation dan melihat booking.

### Supplier

-   Dapat login sebagai supplier.
-   Dapat menambah komoditas.
-   Dapat mencari RFQ.
-   Dapat mengirim offer.
-   Dapat mengonfirmasi komitmen setelah diterima.
-   Dapat melihat batch dan hasil QC.

### Service Provider

-   Dapat mengelola service offering.
-   Dapat mengelola lokasi.
-   Dapat melihat service request.
-   Dapat mengirim quotation.
-   Dapat memperbarui booking sesuai workflow.
-   Dapat mengunggah service report.

### Admin

-   Dapat melihat ringkasan platform.
-   Dapat memeriksa dan mengubah status verifikasi.
-   Dapat meninjau user, request, inspeksi, dan review.
-   Aksi admin penting tercatat.

### Cross-role/data integrity

-   Supplier A tidak dapat melihat/mengubah data privat Supplier B yang
    tidak relevan.
-   Buyer A tidak dapat mengubah request Buyer B.
-   Provider tidak dapat mengubah booking provider lain.
-   Offer pending tidak masuk committed quantity.
-   Rejected offer tidak masuk committed quantity.
-   Received quantity tidak otomatis berubah hanya karena offer
    diterima.
-   QC passed quantity tidak otomatis sama dengan received quantity.
-   Passed + rejected tidak melebihi received.
-   Satu RFQ tidak menghasilkan pool duplikat.

------------------------------------------------------------------------

# 16. Prioritas Implementasi

## P0 --- Wajib untuk MVP

1.  Project foundation dan design system.
2.  Public Home page yang kuat dan responsive.
3.  Authentication dan role-based routing.
4.  Buyer dashboard.
5.  Create Request / RFQ.
6.  PanenPool otomatis dari RFQ.
7.  Supplier dashboard dan Find Requests.
8.  Supplier submit offer.
9.  Buyer accept/reject offer.
10. PanenPool progress dengan committed/received/QC-passed terpisah.
11. Supply Batch records.
12. PanenProof input dan detail QC.
13. Service Provider Directory.
14. Service Request, quotation, dan booking sederhana.
15. Provider dashboard dan workflow dasar.
16. Demo data dan end-to-end demo scenario.

## P1 --- Penting jika waktu cukup

-   Admin verification.
-   Supplier directory lebih lengkap.
-   Service locations lebih lengkap.
-   Ratings & Reviews.
-   In-app notifications.
-   Search/filter/pagination yang lebih lengkap.
-   Export/download laporan.
-   Bilingual UI (Indonesia/English).

## P2 --- Setelah MVP

-   Payment gateway.
-   Advanced location matching.
-   Map view.
-   Logistics integration.
-   Automated notifications/email.
-   Advanced analytics.
-   Multi-user staff accounts per provider company.
-   Mobile app.
-   AI quality grading.

------------------------------------------------------------------------

# 17. Urutan Kerja yang Direkomendasikan untuk AI Agent

Jangan mengerjakan seluruh halaman secara acak. Ikuti urutan ini.

## Phase 0 --- Repository audit

-   Identifikasi framework dan versi.
-   Periksa package/dependencies.
-   Periksa routing dan layout.
-   Periksa database dan auth.
-   Identifikasi komponen yang dapat digunakan ulang.
-   Laporkan gap terhadap dokumen ini.
-   Berikan rencana implementasi dan file yang akan dibuat/diubah.

**Deliverable:** audit singkat dan implementation plan.

## Phase 1 --- Foundation

-   Setup design tokens.
-   Setup typography dan spacing.
-   Setup public layout.
-   Setup dashboard layout.
-   Setup reusable components.
-   Setup route guards/role navigation sesuai stack.
-   Setup form validation dan feedback pattern.

**Deliverable:** kerangka aplikasi yang konsisten.

## Phase 2 --- Public website

-   Home.
-   How It Works.
-   Buyers, Suppliers, Partners.
-   Commodities.
-   About dan Contact jika waktu memungkinkan.
-   Responsive navbar/footer.

**Deliverable:** public website yang siap dipresentasikan.

## Phase 3 --- Authentication & profiles

-   Login.
-   Register role selection.
-   Role-specific profile form.
-   Role-based redirect.
-   Profile pages dasar.
-   Seed demo users dengan role berbeda.

**Deliverable:** setiap role dapat masuk ke dashboard masing-masing.

## Phase 4 --- PanenPool core flow

-   Buyer create RFQ.
-   Create pool atomically.
-   Supplier find requests.
-   Supplier submit offer.
-   Buyer accept/reject.
-   Supplier confirm commitment.
-   Progress calculation.
-   Pool detail.

**Deliverable:** alur buyer-supplier end-to-end.

## Phase 5 --- PanenProof

-   Create batch record.
-   Record received quantity.
-   Upload evidence.
-   Submit inspection.
-   Calculate passed/rejected.
-   Display batch-level traceability.
-   Reinspection history jika memungkinkan.

**Deliverable:** QC dan traceability end-to-end.

## Phase 6 --- PanenPartner

-   Provider profile and offerings.
-   Provider directory.
-   Search/filter.
-   Service request.
-   Provider quotation.
-   Buyer selection.
-   Booking status.
-   Service report.

**Deliverable:** service network workflow end-to-end.

## Phase 7 --- Admin & reputation

-   User management.
-   Verification queue.
-   QC monitoring.
-   Review moderation.
-   Ratings/reviews.
-   Audit log.

**Deliverable:** administrasi dasar platform.

## Phase 8 --- Polish & validation

-   Responsive testing.
-   Accessibility check.
-   Loading/empty/error states.
-   Form validation.
-   Permission tests.
-   Data integrity tests.
-   Build/lint/typecheck.
-   Demo seed data.
-   End-to-end rehearsal.

**Deliverable:** MVP stabil untuk demonstrasi.

------------------------------------------------------------------------

# 18. Definition of Done

Sebuah halaman/fitur baru dianggap selesai jika:

-   [ ] Route dapat dibuka oleh role yang benar.
-   [ ] Layout konsisten dengan design system.
-   [ ] Responsive pada mobile, tablet, dan desktop.
-   [ ] Semua action utama berfungsi.
-   [ ] Form memiliki validasi.
-   [ ] Loading, empty, success, dan error state tersedia sesuai
    kebutuhan.
-   [ ] Data berasal dari API/backend atau mock service yang jelas.
-   [ ] Tidak ada data sensitif yang bocor.
-   [ ] Permission dicek di backend jika backend tersedia.
-   [ ] Tidak ada error console/build yang diperkenalkan.
-   [ ] Fitur terkait tidak rusak.
-   [ ] Acceptance test relevan lulus.

------------------------------------------------------------------------

# 19. Catatan Implementasi Penting

## 19.1 Jangan membuat 60 desain berbeda

Jumlah route yang banyak tidak berarti harus membuat puluhan layout
unik. Gunakan: - Satu public layout. - Satu dashboard layout dengan
sidebar berdasarkan role. - Shared table/detail/form patterns. - Shared
request, offer, batch, provider, dan booking components.

Detail page dapat memakai template yang sama dengan data dan action
berbeda sesuai role.

## 19.2 Mock data vs backend

Jika backend belum tersedia: - Buat mock data terpusat. - Buat
service/repository layer. - Jangan menyebar hardcoded sample data di
setiap komponen. - Simulasikan loading dan error jika relevan. - Simpan
state demo dengan cara yang konsisten. - Tampilkan label demo. - Rancang
interface agar sumber data dapat diganti API.

Jangan membuat tombol "Save" yang hanya mengubah teks sementara tanpa
menjelaskan bahwa itu demo.

## 19.3 Bahasa aplikasi

Produk dapat menggunakan Bahasa Indonesia dan English. Untuk MVP: -
Pilih satu bahasa utama agar konsisten. - Jika bilingual dibuat, gunakan
dictionary/i18n; jangan menulis terjemahan acak di banyak komponen. -
Istilah modul tetap: PanenPool, PanenProof, PanenPartner. - Label teknis
seperti RFQ dapat diberi penjelasan singkat.

## 19.4 Currency dan unit

-   Jangan mengasumsikan semua transaksi menggunakan satu mata uang.
-   Simpan currency code bersama nilai harga jika fitur harga digunakan.
-   Simpan unit kuantitas secara eksplisit.
-   Jangan menjumlahkan quantity dengan unit berbeda tanpa konversi yang
    benar.

## 19.5 Peta dan lokasi

Peta bukan syarat P0. Gunakan alamat/area terlebih dahulu. Jangan
mengarang koordinat, jarak, atau estimasi waktu. Jika peta ditambahkan,
gunakan data lokasi yang benar-benar tersedia.

------------------------------------------------------------------------

# 20. Prompt Singkat untuk Memulai AI Agent

Gunakan instruksi berikut setelah dokumen ini ditambahkan ke repository
sebagai `PANENBRIDGE_PRODUCT_SPEC.md`:

> Baca seluruh `PANENBRIDGE_PRODUCT_SPEC.md` dan jadikan dokumen
> tersebut product source of truth. Audit repository yang ada terlebih
> dahulu: framework, folder structure, routing, database, auth,
> dependencies, dan komponen UI. Jangan langsung membuat semua halaman.
> Laporkan kondisi repository, gap terhadap spesifikasi, dan rencana
> implementasi bertahap. Setelah rencana disetujui, mulai dari Phase 0
> dan Phase 1. Pertahankan stack yang sudah ada, hindari
> overengineering, gunakan reusable components, dan pastikan setiap
> interaksi memiliki perilaku nyata. Jangan mengklaim mock data sebagai
> data live. Prioritaskan alur demo Buyer RFQ → PanenPool → Supplier
> Offers → Batch Receipt → PanenProof QC → PanenPartner Quotation →
> Booking. Setelah setiap fase, jalankan lint/test/build yang tersedia
> dan laporkan file yang berubah, fitur yang selesai, keterbatasan,
> serta langkah berikutnya.

------------------------------------------------------------------------

## Penutup

PanenBridge harus dibangun sebagai satu alur bisnis yang saling
terhubung, bukan sekadar kumpulan halaman dashboard. Prioritas utama
adalah membuktikan bahwa buyer dapat mengumpulkan pasokan dari beberapa
supplier, melihat status penerimaan dan kualitas per batch, lalu
mengakses layanan pendukung yang dibutuhkan.

**Prinsip utama:** build the complete core workflow before expanding
secondary features.
