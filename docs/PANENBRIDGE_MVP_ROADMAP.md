# PanenBridge â€” MVP Implementation Roadmap

> **Dokumen kerja untuk implementa  si MVP dan kolaborasi tim**
>
> Versi: 1.2
> Tanggal: 24 Desember 2026
> Status: Implementation roadmap  
> Produk: PanenBridge  
> Acuan produk: `PANENBRIDGE_PRODUCT_SPEC.md`
>
> **Changelog v1.1 (23 Des 2026):**
>
> - Menambahkan Group Chat Buyer-Supplier (opsional) beserta menu Chat di dashboard.
> - Menjadikan Service Provider opsional pada pembuatan request, dengan pemilihan perusahaan per kategori layanan.
> - Menambahkan Minimum Request Quantity pada request Buyer.
> - Menambahkan informasi wilayah bertingkat (Provinsi/Kabupaten-Kota/Kecamatan) pada request Buyer.
> - Menambahkan filter dan pencarian request untuk Supplier.
> - Menambahkan catatan integrasi & konflik pada bagian 16. Seluruh fitur dan progres v1.0 tetap dipertahankan.
>
> **Changelog v1.2 (24 Des 2026):**
>
> - Menambahkan riwayat transaksi tertutup untuk Buyer, Supplier, dan Provider. Transaksi `completed` dan `cancelled` tetap tampil; yang dibatalkan diberi badge **Dibatalkan** dan tidak dapat dirating.
> - Menambahkan rating opsional bintang 1-5 + pesan opsional. Rating hanya untuk transaksi `completed`, satu rating per counterparty per aktivitas, dan dapat dilihat semua pengguna yang login.
> - Menambahkan profil pengguna non-admin. Rating selalu ditampilkan di depan (rating-first) sebelum detail profil pada preview, dialog keputusan, dan halaman profil.
> - Menambahkan aturan privasi: kontak dan alamat detail hanya tampil jika ada hubungan transaksi atau untuk profil sendiri; email tidak pernah tampil publik; admin tidak memiliki profil publik.
> - Multi-kriteria rating, auto-prefill dari PanenProof, pembobotan pool, dan moderasi admin **tidak** termasuk v1.2.
> - Seluruh fitur dan progres v1.1 tetap dipertahankan. Chat real-time tetap P2.
>
> **Ekstensi chat Phase 4.5 (29 Des 2026):**
>
> - Memisahkan daftar Chat Grup dan Chat Pribadi untuk Buyer, Supplier, dan Provider.
> - Mengizinkan Buyer pemilik request menambahkan Supplier dengan offer aktif ke group chat yang sudah ada, termasuk offer yang masuk setelah group dibuat.
> - Menambahkan DM bebas dan grup bebas dari profil pengguna non-admin; keduanya tidak membutuhkan group/request bersama.
> - Tetap menyediakan migrasi aditif `npm run db:migrate:chat`; QA API/UI mutatif tetap dijalankan pada database QA terpisah, lihat bagian 15.
>
> **Pembaruan antarmuka Phase 4.5 (29 Des 2026):**
>
> - Tombol Chat dan Buat grup saja ditambahkan pada profil pengguna lain.
> - DM/grup bebas didukung tanpa request atau group bersama; migrasi mempertahankan percakapan yang sudah ada.
> - Detail DM menampilkan avatar dan nama lawan bicara berdampingan; bubble pesan lawan bicara dibedakan dengan warna netral.
> - Daftar anggota grup diringkas satu baris dan membuka dialog berisi seluruh anggota.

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
7. Menyediakan komunikasi opsional Buyer-Supplier melalui Group Chat yang terhubung ke transaksi.
8. Memperluas request Buyer dengan minimum quantity, wilayah target, dan pilihan Service Provider opsional.
9. Memudahkan Supplier menemukan request yang relevan melalui filter wilayah dan kuantitas.
10. Menyediakan riwayat transaksi tertutup yang dapat dilihat setiap pelaku transaksi sesuai perannya.
11. Menyediakan rating opsional bintang 1-5 + pesan yang dapat dilihat semua pengguna login.
12. Menyediakan profil pengguna non-admin dengan rating yang ditampilkan sebelum detail profil.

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
/app/buyer/chats        Daftar Group Chat Buyer (v1.1)
/app/buyer/chats/:id    Percakapan Group Chat Buyer (v1.1)
/app/buyer/chats/private Daftar Chat Pribadi Buyer (Phase 4.5)
/app/buyer/chats/private/:id Percakapan pribadi Buyer (Phase 4.5)
/app/supplier           Dashboard Supplier
/app/supplier/requests  Daftar RFQ yang tersedia + filter wilayah/kuantitas (v1.1)
/app/supplier/chats     Daftar Group Chat Supplier (v1.1)
/app/supplier/chats/:id Percakapan Group Chat Supplier (v1.1)
/app/supplier/chats/private Daftar Chat Pribadi Supplier (Phase 4.5)
/app/supplier/chats/private/:id Percakapan pribadi Supplier (Phase 4.5)
/app/buyer/history      Riwayat transaksi Buyer (v1.2)
/app/supplier/history   Riwayat transaksi Supplier (v1.2)
/app/provider/history   Riwayat transaksi Provider (v1.2)
/app/profile            Profil pengguna sendiri (v1.2)
/app/profile/:userId    Profil pengguna lain non-admin (v1.2)
/app/provider           Dashboard Service Provider
/app/provider/chats     Daftar Group Chat Provider
/app/provider/chats/:id Percakapan Group Chat Provider
/app/provider/chats/private Daftar Chat Pribadi Provider (Phase 4.5)
/app/provider/chats/private/:id Percakapan pribadi Provider (Phase 4.5)
```

Route chat dibuat role-scoped agar tetap memakai guard dan `AppLayout` yang sudah ada. Jangan membuat layout atau prefix route baru untuk chat.
Chat Pribadi dapat dimulai dari profil pengguna lain tanpa group bersama; bila dimulai dari anggota group, konteks group dicatat bila belum ada DM sebelumnya. Grup bebas dapat dibuat dari profil dan hanya dapat dibuka anggotanya. Group yang terhubung ke request tetap mengikuti otorisasi lama, termasuk penambahan Supplier oleh Buyer pemilik request berdasarkan offer aktif.

Route riwayat dibuat role-scoped. Route profil bersifat lintas role (semua pengguna login non-admin dapat membuka profil pengguna lain), tetap memakai `AppLayout`, dan tidak membuka profil admin. Profil orang lain hanya dapat dibuka jika pengguna login; jangan membuat route profil publik tanpa autentikasi.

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
3. **Service Provider** â€” bersifat **opsional**: menampilkan layanan, menerima permintaan/penugasan layanan dari request Buyer, mengirim quotation, dan memperbarui status booking. Service Provider bukan perantara wajib dalam transaksi.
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

**Ekstensi skenario demo v1.1 (tetap memakai skenario 2.000 kg di atas):**

| Elemen | Nilai demo |
|---|---|
| Minimum request quantity | 500 kg (sama dengan kontribusi Supplier A) |
| Wilayah target | Provinsi DI Yogyakarta -> Kabupaten Sleman -> Kecamatan Depok |
| Service Provider terpilih | Quality Control: FreshCheck QC Services; Transportasi & Logistik: CV Logistik Tani (akun demo baru, P3.17) |
| Group Chat demo | Terhubung ke request/Pool demo 2.000 kg |
| Anggota Group Chat | `buyer@demo.panenbridge.id` dan `tani.makmur@demo.panenbridge.id` |
| Isi chat | 3-4 pesan contoh (kualitas, jadwal panen, pengiriman batch) |

**Ekstensi skenario demo v1.2 (skenario utama 2.000 kg tidak diubah):**

| Elemen | Nilai demo |
|---|---|
| Transaksi tertutup selesai | Satu request/pool tambahan berstatus `completed` dengan 2 supplier, batch/QC, dan 1 booking provider `completed` |
| Transaksi tertutup batal | Satu request/pool tambahan berstatus `cancelled` dengan 1 offer `cancelled`, tanpa rating |
| Riwayat Buyer | Tab PanenPool dan tab Layanan menampilkan transaksi `completed` dan `cancelled` |
| Riwayat Supplier | Kontribusi pada transaksi tertutup beserta hasil batch/QC miliknya |
| Riwayat Provider | Booking `completed` beserta laporan layanan |
| Rating demo | Buyer menilai 2 supplier dan 1 provider; supplier menilai buyer. Minimal satu counterparty dibiarkan belum dinilai untuk membuktikan rating opsional |
| Tampilan rating | Rata-rata bintang + jumlah rating, contoh `4.5 (2 rating)` |
| Profil demo | Profil Buyer, 3 Supplier, dan 4 Provider; admin tidak memiliki profil publik |
| Rating-first preview | Preview buyer di detail request Supplier; preview supplier di daftar offer dan dialog accept/reject Buyer; preview provider di picker dan direktori PanenPartner |

Transaksi tertutup tambahan dibuat terpisah dari skenario utama agar alur live 2.000 kg tetap dapat didemokan. Jangan mengubah status skenario utama menjadi `completed` hanya untuk mendemokan riwayat.

AgroHub Collection Center tetap menjadi provider demo untuk layanan Collection Hub/Packing yang sudah ada. Perusahaan baru hanya ditambahkan untuk kategori yang belum tercakup (Transportasi & Logistik, Pengeringan).

Nama perusahaan mengikuti akun demo yang benar-benar ada di database. Tambahan akun provider untuk kategori yang belum tersedia dilakukan pada Phase 3 extension, bukan daftar hardcoded.

## 3.4 Batasan penting pada logika produk

- RFQ dibuat oleh Buyer, bukan Supplier.
- Satu RFQ membuat satu PanenPool pada MVP.
- Penawaran yang masih pending tidak dihitung sebagai committed quantity.
- Committed, received, dan QC-passed adalah tiga metrik berbeda.
- Setiap supplier tetap memiliki batch dan asal pasokan masing-masing.
- PanenProof adalah catatan operasional/inspeksi, bukan sertifikat ekspor atau sertifikat fitosanitari resmi.
- Buyer menjadi pengambil keputusan akhir untuk menerima offer dan memilih provider.
- Minimum request quantity tidak boleh melebihi target quantity; offer di bawah minimum ditolak validasi.
- Wilayah target (provinsi/kabupaten/kecamatan) adalah area pencarian Supplier dan berbeda dari `destination` (tujuan pengiriman).
- Service Provider bersifat opsional dan bukan perantara wajib; biaya layanan dicatat terpisah dari harga hasil panen.
- Group Chat bersifat opsional, dapat terhubung ke request atau dibuat bebas dari profil pengguna lain, dan pada MVP bersifat asynchronous (polling), bukan real-time.
- Group yang terhubung ke request dapat berjumlah banyak dan hanya dapat diakses anggotanya; grup bebas hanya dapat diakses anggotanya.
- Grup bebas dan DM dapat dimulai antar pengguna aktif non-admin tanpa hubungan transaksi; endpoint tetap membatasi akses detail/pesan kepada anggota atau dua peserta.
- (v1.2) Transaksi tertutup adalah pool/booking berstatus `completed` atau `cancelled` dan memiliki `closed_at`. Riwayat dihitung dari data operasional (proyeksi), bukan tabel snapshot duplikat.
- (v1.2) Transaksi `cancelled` tetap tampil di riwayat dengan badge **Dibatalkan**, bersifat read-only, dan tidak dapat dirating.
- (v1.2) Rating hanya untuk transaksi `completed`, bersifat opsional (boleh skip), berbentuk bintang 1-5 + pesan opsional, satu rating per counterparty per aktivitas, dan immutable setelah dikirim.
- (v1.2) Reputasi hanya berupa rata-rata bintang + jumlah rating + daftar rating. Tidak ada multi-kriteria, skor performa PanenProof, pembobotan pool, atau badge/level.
- (v1.2) Rating dan profil dapat dilihat semua pengguna yang login; landing page publik tidak menampilkan rating.
- (v1.2) Setiap pengguna non-admin memiliki profil. Admin tidak memiliki profil publik.
- (v1.2) Kontak (`contact_person`, `phone`) dan alamat detail hanya tampil jika ada hubungan transaksi atau untuk profil sendiri; email tidak pernah tampil publik.
- (v1.2) Rating tidak pernah menjadi syarat wajib transaksi atau menggantikan status verifikasi.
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
- [ ] (v1.1) Form membuat RFQ memuat minimum request quantity.
- [ ] (v1.1) Form membuat RFQ memuat wilayah target bertingkat: provinsi, kabupaten/kota, kecamatan.
- [ ] (v1.1) Form membuat RFQ memuat pilihan penggunaan Service Provider (ya/tidak).
- [ ] (v1.1) Jika Service Provider dipilih, Buyer memilih perusahaan terdaftar per kategori layanan.
- [ ] (v1.1) Tombol opsional "Buat Group Chat" pada panel persetujuan transaksi.
- [ ] (v1.1) Menu Chat pada dashboard Buyer: daftar chat dan percakapan.

### Supplier

- [ ] Supplier dashboard.
- [ ] Daftar RFQ yang tersedia.
- [ ] Detail RFQ.
- [ ] Form submit offer/kontribusi.
- [ ] Daftar kontribusi milik Supplier.
- [ ] Detail kontribusi dan statusnya.
- [ ] Daftar batch dan hasil QC milik Supplier.
- [ ] (v1.1) Filter request berdasarkan provinsi, kabupaten/kota, dan kecamatan.
- [ ] (v1.1) Filter request berdasarkan minimum quantity dan total quantity.
- [ ] (v1.1) Pencarian request, kombinasi filter, dan tombol reset filter.
- [ ] (v1.1) Minimum quantity dan wilayah tampil pada daftar dan detail request.
- [ ] (v1.1) Menu Chat pada dashboard Supplier: daftar chat dan percakapan.

### Service Provider

- [ ] Provider dashboard.
- [ ] Daftar layanan yang ditawarkan (cukup sample data atau form sederhana).
- [ ] Daftar service request.
- [ ] Detail service request.
- [ ] Form quotation sederhana.
- [ ] Daftar booking.
- [ ] Update status booking demo.
- [ ] Form/catatan laporan layanan sederhana.
- [ ] (v1.1) Daftar request Buyer yang memilih layanan perusahaan.
- [ ] (v1.1) Detail penugasan layanan yang berkaitan dengan perusahaan.

### Data dan interaksi
  
- [ ] Satu sumber data demo terpusat.
- [ ] Buyer, Supplier, dan Provider melihat data yang saling terhubung.
- [ ] Action penting mengubah state aplikasi, bukan hanya tombol dekoratif.
- [ ] Perubahan data demo tetap konsisten ketika berpindah halaman/role.
- [ ] Label `Demo Data` atau `Sample Data` terlihat pada area yang menggunakan data contoh.
- [ ] (v1.1) Data referensi wilayah Indonesia tersedia sebagai seed.
- [ ] (v1.1) Satu Group Chat demo beserta pesan contoh tersedia sebagai seed.
- [ ] (v1.1) Akun demo Service Provider mencakup kategori layanan yang didemokan.

### Riwayat, rating, dan profil (v1.2)

- [x] Transaksi tertutup (`completed`/`cancelled`) tampil di riwayat Buyer, Supplier, dan Provider sesuai perannya.
- [x] Transaksi `cancelled` tetap tampil dengan badge **Dibatalkan**, read-only, tanpa rating.
- [x] Buyer memiliki halaman riwayat dengan tab PanenPool dan Layanan.
- [x] Supplier dan Provider memiliki halaman riwayat dengan hasil akhir transaksi sesuai perannya.
- [x] Rating opsional bintang 1-5 + pesan opsional tersedia untuk transaksi `completed`.
- [x] Rating dapat dilihat semua pengguna yang login, menampilkan rata-rata bintang + jumlah rating + daftar rating.
- [x] Setiap pengguna non-admin memiliki halaman profil.
- [x] Preview counterparty menampilkan rating di depan sebelum tombol/detail profil.
- [x] Profil Buyer dapat dibuka dari request oleh Supplier; profil Supplier dapat dibuka dari offer/dialog accept-reject oleh Buyer; profil Provider dapat dibuka dari picker/direktori oleh Buyer.
- [x] Kontak dan alamat detail digate berdasarkan hubungan transaksi; email tidak pernah tampil publik; admin tidak memiliki profil publik.
- [x] (v1.2) Seed transaksi tertutup `completed` dan `cancelled` beserta rating demo tersedia.
- [x] (v1.2) Minimal satu counterparty demo belum memiliki rating untuk menunjukkan sifat opsional.

## 4.2 P1 â€” Dikerjakan hanya jika P0 stabil

- [x] Admin dashboard sederhana (ringkasan user/RFQ/pool/aktivitas; fitur P1 lain belum).
- [ ] Verifikasi akun.
- [ ] Search dan filter lanjutan untuk area lain (filter request Supplier sudah masuk P0 v1.1).
- [ ] Rating dan review lanjutan: moderasi admin dan multi-kriteria (rating dasar bintang 1-5 + pesan sudah masuk v1.2).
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
- Chat real-time kompleks (WebSocket/presence). Group Chat async polling v1.1 bukan bagian dari item ini.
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
| My Requests | `/app/buyer/requests` | Daftar RFQ dan status, termasuk wilayah dan minimum quantity (v1.1) |
| Create Request | `/app/buyer/requests/create` | Form membuat RFQ + minimum quantity, wilayah bertingkat, dan pilihan Service Provider (v1.1) |
| Request Detail | `/app/buyer/requests/:id` | Spesifikasi dan daftar offer; accept/reject; tombol opsional Buat Group Chat (v1.1) |
| PanenPool Detail | `/app/buyer/pools/:id` | Progress committed/received/passed dan kontribusi supplier |
| PanenProof Detail | `/app/buyer/proof/:id` | Daftar batch, hasil QC, foto, catatan |
| PanenPartner | `/app/buyer/partners` | Direktori dan filter dasar provider; menampilkan provider terpilih pada request (v1.1) |
| Provider Detail | `/app/buyer/partners/:id` | Detail layanan dan request/select provider |
| Chat Grup | `/app/buyer/chats` | Daftar Group Chat; Buyer pemilik request dapat menambah Supplier eligible dan anggota dapat memulai DM |
| Chat Grup Detail | `/app/buyer/chats/:id` | Riwayat pesan, tambah anggota untuk group terkait request, mulai chat pribadi; hanya anggota chat |
| Chat Pribadi | `/app/buyer/chats/private` | Daftar percakapan satu lawan satu yang terpisah dari group |
| Chat Pribadi Detail | `/app/buyer/chats/private/:id` | Pesan pribadi dengan konteks group opsional; hanya dua peserta |
| History | `/app/buyer/history` | Tab PanenPool dan Layanan; transaksi `completed`/`cancelled`, hasil akhir, rating, CTA menilai mitra (v1.2) |

## 5.3 Supplier

| Halaman | Route contoh | Fitur minimum |
|---|---|---|
| Supplier Dashboard | `/app/supplier` | Kontribusi aktif, jumlah komitmen, RFQ yang relevan |
| Find Requests | `/app/supplier/requests` | Daftar RFQ open + filter wilayah, minimum quantity, total quantity, dan pencarian (v1.1) |
| Request Detail | `/app/supplier/requests/:id` | Detail kebutuhan (termasuk wilayah, minimum quantity, provider opsional) dan submit offer |
| My Contributions | `/app/supplier/contributions` | Daftar offer dan status |
| Contribution Detail | `/app/supplier/contributions/:id` | Detail offer, komitmen, batch, QC |
| Chat Grup | `/app/supplier/chats` | Daftar Group Chat yang melibatkan Supplier |
| Chat Grup Detail | `/app/supplier/chats/:id` | Riwayat pesan; hanya anggota chat |
| Chat Pribadi | `/app/supplier/chats/private` | Daftar percakapan satu lawan satu terpisah |
| Chat Pribadi Detail | `/app/supplier/chats/private/:id` | Pesan pribadi dengan konteks group opsional; hanya dua peserta |
| History | `/app/supplier/history` | Kontribusi pada transaksi tertutup, hasil batch/QC miliknya, rating diterima, CTA menilai Buyer (v1.2) |

## 5.4 Service Provider

| Halaman | Route contoh | Fitur minimum |
|---|---|---|
| Provider Dashboard | `/app/provider` | Request masuk, penugasan dari request Buyer (v1.1), quotation pending, booking aktif |
| Service Requests | `/app/provider/requests` | Daftar request layanan + penugasan yang berkaitan dengan perusahaan (v1.1) |
| Request Detail | `/app/provider/requests/:id` | Detail kebutuhan/penugasan dan submit quotation |
| My Bookings | `/app/provider/bookings` | Daftar booking dan status |
| Booking Detail | `/app/provider/bookings/:id` | Update status dan catatan laporan |
| Chat Grup | `/app/provider/chats` | Daftar Group Chat yang melibatkan Provider |
| Chat Grup Detail | `/app/provider/chats/:id` | Riwayat pesan; hanya anggota chat |
| Chat Pribadi | `/app/provider/chats/private` | Daftar percakapan satu lawan satu terpisah |
| Chat Pribadi Detail | `/app/provider/chats/private/:id` | Pesan pribadi dengan konteks group opsional; hanya dua peserta |
| History | `/app/provider/history` | Booking `completed`/`cancelled`, laporan, rating diterima dari Buyer (v1.2) |

Halaman provider wajib menyaring data berdasarkan perusahaan yang login. Penugasan milik provider lain tidak boleh tampil, dan akses langsung ke ID penugasan lain harus ditolak.

## 5.5 Admin

Admin bukan fokus demo P0. Jika waktu cukup, buat satu halaman ringkasan sederhana:

| Halaman | Route contoh | Fitur minimum |
|---|---|---|
| Admin Overview | `/app/admin` | Ringkasan user, RFQ, pool, dan aktivitas |

## 5.6 Shared (v1.2)

| Halaman | Route | Fitur minimum |
|---|---|---|
| Profil sendiri | `/app/profile` | Profil role-aware, rating di bagian paling atas, kontak lengkap milik sendiri |
| Profil pengguna lain | `/app/profile/:userId` | Profil non-admin, rating (rata-rata + jumlah + daftar) sebelum detail profil, kontak digate hubungan transaksi |
| Preview counterparty (komponen) | dipakai di halaman existing | `ProfilePreviewCard`: nama, role, verifikasi, rating di depan, ringkasan, tombol Lihat profil |

Profil admin (`/app/profile/:idAdmin`) harus mengembalikan 404. Pengunjung tanpa login tidak dapat membuka profil atau daftar rating.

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
- [x] (v1.1) P3.14 Tambah tabel referensi wilayah (`regions`) dan seed provinsi/kabupaten/kecamatan yang dipakai skenario demo.
- [x] (v1.1) P3.15 Tambah kolom `min_request_quantity`, `use_service_provider`, dan kode wilayah pada `buyer_requests`, lalu backfill data demo.
- [x] (v1.1) P3.16 Buat tabel `request_service_assignments` dan seed penugasan layanan untuk request demo.
- [x] (v1.1) P3.17 Tambah akun demo Service Provider untuk kategori Transportasi & Logistik dan Pengeringan tanpa menghapus 7 akun demo yang ada.
- [x] (v1.1) P3.18 Buat tabel `group_chats`, `group_chat_members`, `group_chat_messages` dan seed satu Group Chat demo + 3-4 pesan.
- [x] (v1.1) P3.19 Perbarui `scripts/verify-demo-data.ts` untuk memeriksa data seed baru tanpa menghapus pemeriksaan lama.

### Deliverable

Satu dataset demo PanenBridge yang konsisten untuk seluruh role, termasuk data wilayah, penugasan provider, dan Group Chat demo (v1.1).

### Acceptance criteria

- [ ] Buyer, Supplier, dan Provider melihat data yang saling berhubungan.
- [ ] Total kuantitas konsisten dengan rincian batch.
- [ ] Tidak ada data sample yang ditampilkan sebagai data live.
- [ ] Tidak ada angka KPI yang ditulis terpisah dari sumber data tanpa alasan.
- [x] (v1.1) Data wilayah, minimum quantity, penugasan provider, dan Group Chat demo tersedia setelah `npm run db:init`.
- [x] (v1.1) Group Chat demo dapat diakses oleh akun Buyer dan Supplier demo yang menjadi anggotanya.
- [x] (v1.1) Pemeriksaan konsistensi lama (committed 2.000, received 2.000, passed 1.820, rejected 180, pass rate 91%) tetap lolos.

---

## Phase 4 â€” PanenPool: alur Buyer dan Supplier

**Tujuan:** menyelesaikan alur bisnis utama dari Buyer membuat kebutuhan sampai Supplier mengajukan kontribusi dan Buyer menyetujuinya.

### A. Buyer side

- [x] P4.1 Buat Buyer Dashboard.
- [x] P4.2 Buat halaman My Requests.
- [x] P4.3 Buat form Create Request. Form harus memuat field v1.1 (minimum quantity, wilayah, pilihan Service Provider) sesuai P4.25-P4.50.
- [x] P4.4 Validasi komoditas, target quantity, unit, tenggat, destination, quality specification, minimum quantity, dan wilayah target.
- [x] P4.5 Saat RFQ dibuat, buat satu PanenPool terkait.
- [x] P4.6 Buat Request Detail.
- [x] P4.7 Tampilkan daftar offer dari Supplier.
- [x] P4.8 Buat action Accept Offer. (Happy-path API diuji pada DB uji 24 Des 2026; verifikasi UI browser belum.)
- [x] P4.9 Buat action Reject Offer. (Happy-path API diuji pada DB uji 24 Des 2026; verifikasi UI browser belum.)
- [x] P4.10 Tampilkan status offer setelah action.

### B. Supplier side

- [x] P4.11 Buat Supplier Dashboard.
- [x] P4.12 Buat Find Requests. Tambahkan filter wilayah, minimum quantity, total quantity, dan pencarian sesuai P4.45-P4.49.
- [x] P4.13 Buat Request Detail untuk Supplier. Tampilkan wilayah target, minimum quantity, dan status penggunaan Service Provider.
- [x] P4.14 Buat form Submit Offer.
- [x] P4.15 Validasi quantity (`>= minimum request quantity` dan `<= sisa kebutuhan request`) dan availability date.
- [x] P4.16 Buat My Contributions.
- [x] P4.17 Buat Contribution Detail.
- [x] P4.18 Supplier dapat mengonfirmasi komitmen setelah offer diterima Buyer. (Happy-path API diuji pada DB uji 24 Des 2026; verifikasi UI browser belum.)

### C. Perhitungan dan status

- [x] P4.19 Pending offer tidak masuk committed quantity.
- [x] P4.20 Hanya offer yang diterima dan dikonfirmasi yang masuk committed quantity.
- [x] P4.21 Hitung sisa kebutuhan dari target dikurangi committed quantity.
- [x] P4.22 Tampilkan status RFQ/Pool secara konsisten, termasuk berhenti menerima pengajuan ketika kebutuhan sudah terpenuhi atau request ditutup. (Status transition + close endpoint + badge status di UI.)
- [x] P4.23 Hindari komitmen ganda atau jumlah negatif. (Transaksi + row lock `FOR UPDATE`; validasi kuantitas positif; konfirmasi ganda ditolak.)
- [x] P4.24 Tampilkan progress committed, received, dan QC-passed sebagai metrik terpisah.

### D. Minimum request quantity (v1.1)

- [x] (v1.1) P4.25 Tambah field `min_request_quantity` (decimal) pada form create request dan payload API.
- [x] (v1.1) P4.26 Validasi `min_request_quantity > 0` dan `min_request_quantity <= target_quantity`.
- [x] (v1.1) P4.27 Tampilkan minimum quantity pada daftar request Supplier, detail request, dan detail RFQ Buyer.
- [x] (v1.1) P4.28 Validasi submit offer: `offered_quantity >= min_request_quantity` dan `offered_quantity <= sisa kebutuhan request`.
- [x] (v1.1) P4.29 Pastikan unit minimum quantity mengikuti unit komoditas/request.

### E. Wilayah target request (v1.1)

- [x] (v1.1) P4.30 Sediakan endpoint data wilayah bertingkat (provinsi -> kabupaten/kota -> kecamatan) dari tabel `regions`.
- [x] (v1.1) P4.31 Buat komponen cascade select wilayah dan gunakan pada form create request.
- [x] (v1.1) P4.32 Validasi relasi wilayah: kabupaten harus milik provinsi, kecamatan harus milik kabupaten.
- [x] (v1.1) P4.33 Simpan kode wilayah pada `buyer_requests` dan tampilkan pada daftar/detail request Buyer dan Supplier. (Nama wilayah tampil di daftar/detail Buyer, Supplier, pool, dan dashboard Provider.)
- [x] (v1.1) P4.34 Pastikan field `destination` (tujuan pengiriman) tetap terpisah dari wilayah target Supplier.

### F. Service Provider opsional pada request (v1.1)

- [x] (v1.1) P4.35 Tambah pilihan "Menggunakan Service Provider" / "Tidak menggunakan Service Provider" pada form create request.
- [x] (v1.1) P4.36 Sediakan endpoint kategori layanan dari `service_offerings` aktif (bukan daftar hardcoded).
- [x] (v1.1) P4.37 Sediakan endpoint daftar perusahaan Service Provider per kategori, hanya role `service_provider` dan hanya yang memiliki offering aktif pada kategori tersebut. (Query memvalidasi role, status akun aktif, dan offering aktif.)
- [x] (v1.1) P4.38 Buat UI pemilihan satu perusahaan per kategori layanan yang dipilih Buyer; kategori tanpa pilihan tidak boleh disimpan.
- [x] (v1.1) P4.39 Simpan penugasan ke `request_service_assignments` bersamaan dengan create request dalam satu transaksi database.
- [x] (v1.1) P4.40 Validasi: akun Buyer/Supplier tidak dapat dipilih sebagai Service Provider; perusahaan harus terdaftar dan aktif. (Validasi role `service_provider` + `account_status = active` di endpoint pilihan dan create request.)
- [x] (v1.1) P4.41 Jika Buyer tidak menggunakan Service Provider, request tetap dapat dipublikasikan dan alur transaksi berjalan normal.
- [x] (v1.1) P4.42 Tampilkan kategori layanan dan perusahaan terpilih pada detail request Buyer, detail request Supplier, dan dashboard Provider terkait.
- [x] (v1.1) P4.43 Pastikan harga hasil panen yang ditetapkan Buyer tidak berubah karena pemilihan Service Provider; biaya layanan dicatat terpisah.
- [x] (v1.1) P4.44 Tampilkan penanda bahwa Service Provider bersifat opsional pada UI request.

### G. Filter dan pencarian request Supplier (v1.1)

- [x] (v1.1) P4.45 Tambah filter provinsi, kabupaten/kota, dan kecamatan (cascade) pada daftar request Supplier.
- [x] (v1.1) P4.46 Tambah filter minimum quantity dan total quantity (rentang min/max). (Min/Max total memfilter `target_quantity`; Min/Max offer memfilter `min_request_quantity`.)
- [x] (v1.1) P4.47 Tambah pencarian teks (judul/komoditas) dan dukungan kombinasi seluruh filter.
- [x] (v1.1) P4.48 Tambah tombol reset filter; hasil memuat ulang tabel secara dinamis tanpa menghapus state role.
- [x] (v1.1) P4.49 Pastikan filter dan tabel nyaman digunakan pada desktop dan mobile (360-1440 px).

### H. Kejelasan biaya layanan (v1.1)

- [x] (v1.1) P4.50 Tampilkan penanggung biaya Service Provider/logistik (Buyer) pada detail request dan quotation, terpisah dari harga hasil panen. (Catatan payer di detail Buyer/Supplier/form create + quotation layanan di detail Buyer.)

### Deliverable

Buyer dapat membuat RFQ (dengan minimum quantity, wilayah target, dan pilihan Service Provider opsional); Supplier dapat memfilter request dan mengajukan offer; Buyer dapat menerima/menolak; progress PanenPool berubah berdasarkan data offer.

### Acceptance criteria

- [x] RFQ yang dibuat Buyer muncul di daftar Supplier.
- [x] Supplier dapat mengirim offer.
- [x] Offer pending belum dihitung sebagai committed.
- [x] Setelah Buyer menerima dan Supplier mengonfirmasi, committed quantity berubah.
- [x] Buyer dan Supplier melihat status yang sama.
- [x] Satu RFQ tidak membuat PanenPool duplikat.
- [x] (v1.1) Minimum quantity tervalidasi dan terlihat oleh Supplier.
- [x] (v1.1) Wilayah bertingkat tersimpan konsisten dan tampil pada daftar/detail request.
- [x] (v1.1) Request tanpa Service Provider dapat dipublikasikan.
- [x] (v1.1) Request dengan Service Provider menyimpan satu perusahaan per kategori layanan.
- [x] (v1.1) Filter Supplier (wilayah, minimum, total, pencarian) dapat dikombinasikan dan di-reset.
- [x] (v1.1) Penanggung biaya Service Provider/logistik jelas dan biaya layanan terpisah dari harga hasil panen.
- [x] (v1.2) Detail request Supplier menampilkan preview profil Buyer dengan rating di depan sebelum detail profil.
- [x] (v1.2) Daftar offer Buyer dan dialog accept/reject menampilkan rating Supplier + link profil sebelum aksi.
- [x] (v1.2) Picker Service Provider menampilkan rating + link profil Provider sebelum dipilih.

---

## Phase 4.5 â€” Group Chat Buyer-Supplier dan Chat Pribadi

**Tujuan:** memisahkan Chat Grup dan Chat Pribadi, mendukung grup terkait request maupun grup bebas dari profil, serta menyediakan DM bebas antar pengguna non-admin tanpa mengubah alur transaksi lain.

**Dependency:** Phase 4 (request detail dan accept/reject offer) dan Phase 3 (seed demo chat). Phase ini disisipkan setelah Phase 4 agar penomoran fase lama tidak berubah.

> **Catatan scope:** Group Chat MVP bersifat asynchronous (polling). Fitur real-time kompleks tetap P2 dan tidak dikerjakan pada fase ini.

### A. Database dan model

- [x] (v1.1) P4C.1 Buat tabel `group_chats` (id, buyer_request_id, panen_pool_id nullable, title, created_by_user_id, created_at).
- [x] (v1.1) P4C.2 Buat tabel `group_chat_members` (chat_id, user_id, member_role, joined_at) dengan unique (chat_id, user_id).
- [x] (v1.1) P4C.3 Buat tabel `group_chat_messages` (id, chat_id, sender_user_id, body, created_at) dan index (chat_id, created_at).
- [x] (v1.1) P4C.4 Pastikan FK chat ke `buyer_requests`/`panen_pools`, serta member/message ke `users` dan chat.
- [x] (v1.1) P4C.5 Dukung banyak Group Chat; tidak ada constraint unik yang membatasi satu chat per request. (Endpoint selalu membuat chat baru dengan judul berurutan; daftar chat Buyer memuat semua chat request.)

### B. Backend API dan otorisasi

- [x] (v1.1) P4C.6 `POST /api/requests/:id/group-chats` (Buyer pemilik request) membuat chat opsional beserta membership Buyer dan Supplier terkait.
- [x] (v1.1) P4C.7 `GET /api/group-chats` hanya mengembalikan chat yang melibatkan user login.
- [x] (v1.1) P4C.8 `GET /api/group-chats/:id` dan `GET /api/group-chats/:id/messages` menolak non-anggota (403) dan chat tidak dikenal (404).
- [x] (v1.1) P4C.9 `POST /api/group-chats/:id/messages` menyimpan pesan dengan validasi body (1-2000 karakter) dan sender = user login.
- [x] (v1.1) P4C.10 Sertakan relasi request/transaksi (requestId, poolId, title, lawan bicara) pada DTO daftar/detail chat. (API mengembalikan `requestTitle`, `members`, dan `counterpart`; halaman percakapan menampilkan konteks request, link request, lawan bicara, dan peserta.)
- [x] (v1.1) P4C.11 Pembuatan chat hanya diizinkan jika request terkait milik Buyer dan sudah memiliki pengajuan Supplier (pending maupun accepted). (Hanya offer dengan status aktif yang dihitung; offer rejected/cancelled/failed tidak memenuhi syarat.)
- [x] (v1.1) P4C.12 Chat tetap dapat dibuat meskipun request tidak menggunakan Service Provider.

### C. Frontend Buyer

- [x] (v1.1) P4C.13 Tambah tombol opsional "Buat Group Chat" pada panel persetujuan transaksi di Request Detail.
- [x] (v1.1) P4C.14 Setelah chat dibuat, tampilkan link/aksi menuju percakapan dan cegah duplikasi tombol yang membingungkan.
- [x] (v1.1) P4C.15 Tambah menu "Chat" pada navigasi Buyer.
- [x] (v1.1) P4C.16 Halaman daftar chat Buyer: judul, lawan bicara, request terkait, pesan terakhir, dan waktu.
- [x] (v1.1) P4C.17 Halaman percakapan Buyer: riwayat pesan, composer, loading/empty/error state, dan polling ringan.

### D. Frontend Supplier

- [x] (v1.1) P4C.18 Tambah menu "Chat" pada navigasi Supplier.
- [x] (v1.1) P4C.19 Halaman daftar chat Supplier hanya menampilkan chat yang melibatkan akun tersebut.
- [x] (v1.1) P4C.20 Halaman percakapan Supplier menampilkan riwayat pesan dan dapat mengirim pesan.
- [x] (v1.1) P4C.21 Supplier tidak dapat membuka group terkait request di luar transaksi yang melibatkan dirinya; grup bebas mengikuti P4C.37.

### E. Seed data dan demo

- [x] (v1.1) P4C.22 Seed satu Group Chat demo yang terhubung ke request/Pool demo 2.000 kg cabai merah.
- [x] (v1.1) P4C.23 Seed membership: `buyer@demo.panenbridge.id` dan `tani.makmur@demo.panenbridge.id`.
- [x] (v1.1) P4C.24 Seed 3-4 pesan contoh agar demo dapat langsung dilakukan tanpa membuat transaksi baru.
- [x] (v1.1) P4C.25 Pastikan kedua akun demo melihat chat dan isi pesan yang sama sesuai role.

### F. Penambahan anggota dan Chat Pribadi (ekstensi Phase 4.5)

- [x] P4C.26 Tambah penyimpanan private chat/pesan dengan FK, dua peserta berbeda, konteks group opsional, serta migrasi aditif yang mempertahankan percakapan lama.
- [ ] P4C.27 Sediakan daftar calon anggota dari Supplier yang memiliki offer aktif untuk request; hitung ulang agar offer yang dibuat setelah group tetap muncul.
- [ ] P4C.28 Izinkan hanya Buyer pemilik request menambahkan Supplier eligible ke group; tolak anggota duplikat dan role yang tidak berhak.
- [ ] P4C.29 Izinkan DM bebas dari profil pengguna aktif non-admin tanpa group bersama; bila pasangan sudah memiliki DM, buka kembali percakapan itu.
- [ ] P4C.30 Sediakan daftar/detail/kirim pesan DM dengan otorisasi dua peserta, validasi isi pesan 1-2000 karakter, dan respons eksplisit untuk akses tidak sah atau data tidak ditemukan.
- [x] P4C.31 Pertahankan satu item "Chat" di sidebar; sediakan pilihan Chat Grup/Chat Pribadi di konten dan gunakan state netral pada tab yang tidak aktif.
- [x] P4C.32 Tombol DM berupa ikon saja; ikon tambah anggota di sisi kanan daftar membuka dialog bertema aplikasi, dapat ditutup dengan Escape, dan fokus kembali ke tombol pembuka.
- [ ] P4C.33 Tampilkan ringkasan konteks group asal pada DM dan hitung badge pesan belum dibaca untuk kedua jenis chat.
- [ ] P4C.36 Tambahkan aksi Chat dan Buat grup saja pada profil pengguna lain; sembunyikan aksi untuk profil sendiri/admin.
- [ ] P4C.37 Izinkan pembuatan grup bebas dengan nama yang dapat diubah, dua anggota awal, dan tanpa request/Pool.
- [x] P4C.38 Ringkas anggota grup dalam satu baris; popup menampilkan semua anggota dan aksi profil/DM, serta bubble lawan bicara memakai permukaan netral.
- [ ] P4C.39 Tambahkan tombol Chat di bagian bawah detail permintaan Supplier untuk membuka DM dengan Buyer pembuat permintaan.
- [ ] P4C.40 Sembunyikan judul permintaan pada daftar Chat Pribadi, termasuk DM yang dibuat dari grup terkait permintaan.

### G. QA ekstensi chat

- [ ] P4C.34 Jalankan `npm run qa:phase7:api` pada database QA terpisah; verifikasi offer terlambat, penambahan anggota, DM/grup bebas, duplikasi, role/ownership, akses non-peserta, serta kirim/baca pesan.
- [ ] P4C.35 Jalankan UI walkthrough Buyer/Supplier/Provider dan cek profil→DM/grup, tampilan 360-1440 px, state loading/error/empty, polling, dan navigasi antara dua jenis chat.

#### Cara uji manual sebelum merge/keep

1. Gunakan database QA/disposable. Jalankan `docker compose exec -T app npm run db:migrate:chat`; migrasi ini aditif, jangan jalankan `db:init` pada data yang ingin dipertahankan.
2. Login sebagai Buyer. Pastikan sidebar hanya punya satu item **Chat**, lalu buka tab **Chat Grup** dan **Chat Pribadi**.
3. Buka profil Supplier lain. Tombol **Chat** harus membuka DM meskipun belum ada group bersama; tampilan DM berisi avatar lawan bicara, bukan daftar peserta.
4. Dari profil yang sama pilih **Buat grup saja**, ubah nama bila perlu, lalu buat grup. Pastikan grup menampilkan dua anggota, tidak menampilkan link permintaan, dan hanya anggota dapat membukanya.
5. Di bagian paling bawah detail permintaan Supplier, klik **Chat dengan pembuat permintaan**. Pastikan DM terbuka dengan Buyer yang membuat permintaan.
6. Buka detail group terkait request. Pastikan ikon DM aksesibel dan ikon orang-plus sejajar dengan baris anggota teratas di sisi kanan. Dialog harus ditutup oleh **X**, **Selesai**, dan `Escape`.
7. Untuk add-member, siapkan request QA dengan satu offer aktif, buat group, lalu kirim offer aktif kedua setelah group dibuat. Sebagai Buyer pemilik request, tambahkan Supplier kedua; pastikan duplikat ditolak.
8. Pada detail grup, buka ringkasan **Anggota grup** dan pastikan semua anggota serta aksi profil/DM tampil di dialog. Bubble dari anggota lain harus terlihat abu-abu/netral pada DM maupun grup.
9. Buka daftar **Chat Pribadi** dan pastikan percakapan dari grup terkait request hanya menampilkan nama lawan bicara, label **Percakapan pribadi**, serta pesan terakhir—tanpa nama request.
10. Kirim/balas pesan pada DM bebas dan grup bebas. Pastikan keduanya muncul di tab yang benar, pengguna non-peserta ditolak, dan chat lama terkait request masih memiliki tautan konteks.
11. Ulangi cek pada 360, 390, 768, 1280, dan 1440 px; pastikan tanpa overflow dan dialog tetap muat. Jalankan `npm run qa:phase7:api` dan `npm run qa:phase7:ui` hanya pada database disposable karena keduanya menulis data; pulihkan seed setelah QA.

### Deliverable

Chat Grup/Pribadi terpisah; group dapat terhubung ke request atau dibuat bebas dari profil, DM dapat dimulai tanpa group bersama, dan group terkait request tetap mendukung penambahan Supplier eligible. QA mutatif alur baru tetap menunggu database QA terpisah.

### Acceptance criteria

- [x] (v1.1) Buyer dapat membuat Group Chat dari panel persetujuan transaksi.
- [x] (v1.1) Pembuatan chat tidak wajib; alur transaksi tetap berjalan tanpa chat.
- [x] (v1.1) Hanya anggota chat yang dapat melihat daftar, detail, dan pesan.
- [x] (v1.1) Role lain mendapat 403 dan chat tidak dikenal mendapat 404.
- [x] (v1.1) Percakapan terhubung jelas ke request/transaksi terkait.
- [x] (v1.1) Sistem mendukung banyak Group Chat sesuai jumlah transaksi.
- [x] (v1.1) Group Chat demo dapat dibuka oleh kedua akun demo dan menampilkan pesan yang sama.
- [ ] Buyer pemilik request dapat menambahkan Supplier dengan offer aktif yang muncul setelah group dibuat; role lain tidak dapat mengundang.
- [ ] Daftar Chat Grup dan Chat Pribadi terpisah untuk setiap role yang didukung, dan navigasi menampilkan kedua pilihan.
- [ ] DM bebas dapat dimulai dari profil tanpa group bersama, hanya dua peserta dapat membaca/mengirim, dan pasangan yang sama membuka kembali percakapan.
- [ ] Grup bebas dapat dibuat dari profil, memuat creator + target, dan tetap menolak akses non-anggota.
- [ ] Hanya dua peserta DM dapat melihat atau mengirim pesan; anggota lain di group tidak mendapat akses ke DM tersebut.
- [ ] API dan UI acceptance tests ekstensi chat lulus pada database QA; database aktif tidak di-reset untuk pengujian.

---

## Phase 5 â€” PanenProof: batch dan pemeriksaan kualitas

**Tujuan:** memperlihatkan bahwa pasokan gabungan tetap dapat ditelusuri per supplier/batch.

### Tasks

- [x] P5.1 Buat struktur data Supply Batch.
- [x] P5.2 Hubungkan setiap batch dengan offer, supplier, dan pool.
- [x] P5.3 Buat halaman PanenProof Detail untuk Buyer.
- [x] P5.4 Buat halaman batch/hasil QC untuk Supplier.
- [x] P5.5 Tampilkan batch ID, supplier, asal/lokasi, received quantity, dan tanggal penerimaan.
- [x] P5.6 Tampilkan foto bukti atau placeholder foto yang diberi label demo.
- [x] P5.7 Tampilkan inspector/provider.
- [x] P5.8 Tampilkan passed quantity, rejected quantity, grade, dan catatan.
- [x] P5.9 Hitung total received, passed, rejected, dan pass rate dari data batch.
- [x] P5.10 Validasi passed + rejected tidak melebihi received.
- [x] P5.11 Tampilkan disclaimer bahwa PanenProof adalah catatan operasional, bukan sertifikat resmi.

### Deliverable

Buyer dapat melihat hasil QC total dan detail per batch; Supplier dapat melihat hasil QC batch miliknya.

### Acceptance criteria

- [x] Batch A/B/C tetap terpisah dan terhubung ke supplier masing-masing.
- [x] Total received = 2.000 kg.
- [x] Total passed = 1.820 kg.
- [x] Total rejected = 180 kg.
- [x] Pass rate = 91%.
- [x] Angka ringkasan sama dengan jumlah detail batch.
- [x] (v1.2) Baris batch menampilkan rating badge + link profil inspector/provider jika tersedia.

---

## Phase 6 â€” PanenPartner: direktori dan booking sederhana

**Tujuan:** Buyer dapat menemukan penyedia layanan dan membuat permintaan layanan sederhana.

### Buyer side

- [x] P6.1 Buat direktori Service Provider.
- [x] P6.2 Tampilkan nama perusahaan, jenis layanan, coverage area, komoditas yang didukung, kapasitas indikatif, dan status verifikasi demo.
- [x] P6.3 Buat filter minimum berdasarkan jenis layanan dan area.
- [x] P6.4 Buat Provider Detail.
- [x] P6.5 Buat action Request Quotation/Select Service.
- [x] P6.6 Hubungkan permintaan layanan dengan PanenPool terkait.

### Provider side

- [x] P6.7 Buat Provider Dashboard.
- [x] P6.8 Buat Service Requests.
- [x] P6.9 Buat Service Request Detail.
- [x] P6.10 Buat form quotation sederhana (harga, scope, jadwal, catatan).
- [x] P6.11 Buyer dapat menerima atau menolak quotation.
- [x] P6.12 Jika diterima, buat booking.
- [x] P6.13 Buat My Bookings.
- [x] P6.14 Provider dapat memperbarui status booking demo.
- [x] P6.15 Provider dapat menambahkan catatan/laporan pekerjaan.

### C. Penugasan layanan dari request Buyer (v1.1)

- [x] (v1.1) P6.16 Provider Dashboard menampilkan request Buyer yang memilih layanan perusahaannya (dari `request_service_assignments`).
- [x] (v1.1) P6.17 Provider hanya dapat melihat detail request/penugasan yang berkaitan dengan perusahaannya; penugasan lain ditolak (403).
- [x] (v1.1) P6.18 Tampilkan kategori layanan, kebutuhan request, wilayah target, dan status penugasan pada halaman provider.
- [x] (v1.1) P6.19 Hubungkan penugasan dengan alur service request/quotation/booking tanpa mengubah alur lama.
- [x] (v1.1) P6.20 Pastikan penugasan hanya menampilkan perusahaan dengan role `service_provider` dan offering aktif pada kategori tersebut.
- [x] (v1.1) P6.21 Tampilkan informasi bahwa Service Provider bersifat opsional dan biaya layanan terpisah dari harga hasil panen.
- [x] (v1.1) P6.22 Tambahkan label Demo Data pada data penugasan demo.

### Deliverable

Buyer dapat menemukan provider, meminta quotation, menyetujui quotation, dan melihat booking. Provider dapat memproses request, melihat penugasan dari request Buyer, dan memperbarui status.

### Acceptance criteria

- [x] Direktori provider menampilkan sample data yang jelas.
- [x] Request layanan terhubung dengan pool/RFQ.
- [x] Provider dapat mengirim quotation.
- [x] Buyer dapat menerima quotation.
- [x] Booking muncul di dashboard Buyer dan Provider.
- [x] Status booking konsisten pada kedua role.
- [x] (v1.1) Provider hanya melihat request yang memilih layanannya.
- [x] (v1.1) Relasi request - kategori layanan - perusahaan tersimpan dan tampil konsisten.
- [x] (v1.1) Request tanpa Service Provider tidak memunculkan penugasan.
- [x] (v1.2) Direktori/detail Provider menampilkan rating di kartu + link profil; Buyer dapat melihat profil Provider sebelum memilih.
- [x] (v1.2) Booking/riwayat layanan menampilkan rating Provider dan status laporan yang konsisten di Buyer dan Provider.

---

## Phase 6.5 - Riwayat transaksi, rating, dan profil pengguna (v1.2)

**Tujuan:** setiap pelaku transaksi dapat melihat hasil akhir transaksi yang sudah ditutup, memberikan/melihat rating opsional, dan melihat profil counterparty dengan rating sebagai informasi pertama.

**Dependency:**

- Phase 4 stabil, termasuk penutupan pool/RFQ dan pencegahan over-commit (P4.22, P4.23).
- Phase 5 selesai untuk batch/QC; Phase 6 selesai untuk booking dan laporan.
- Phase 3 seed demo tersedia; data seed lama tidak dihapus.

> **Catatan scope v1.2:** rating MVP = bintang 1-5 + pesan opsional, tanpa multi-kriteria, tanpa auto-prefill PanenProof, tanpa pembobotan pool, tanpa moderasi admin, dan tanpa rating publik tanpa login. Riwayat adalah proyeksi dari tabel transaksi + `closed_at`, bukan tabel snapshot duplikat. Chat real-time tetap P2.

### A. Database dan seed

- [x] P6R.1 Tambah kolom `closed_at` (nullable) pada `panen_pools` dan `service_bookings` beserta index untuk query riwayat.
- [x] P6R.2 Buat tabel `ratings` (`score` 1-5, `message` opsional maks 500 karakter, `review_type` supplier/buyer/service_provider, `related_offer_id`/`related_booking_id`, unique per reviewer per aktivitas, check target/score/self-rating).
- [x] P6R.3 Seed transaksi tertutup `completed`: request/pool tambahan, 2 supplier, batch + inspeksi, 1 booking provider `completed` + laporan diterima.
- [x] P6R.4 Seed transaksi tertutup `cancelled`: request/pool tambahan dengan 1 offer `cancelled`, tanpa rating.
- [x] P6R.5 Seed rating demo: Buyer menilai 2 supplier dan 1 provider, Supplier menilai Buyer, dan minimal satu counterparty dibiarkan belum dinilai.
- [x] P6R.6 Perbarui `scripts/db-init.ts`, `scripts/verify-demo-data.ts`, dan expected count untuk transaksi tertutup + rating tanpa menghapus pemeriksaan lama.
- [x] P6R.7 Pastikan skema mirror di `database/schema.sql` dan `server/db/schema.ts`; seed lama dan akun demo lama tidak berubah namanya.

### B. Penutupan transaksi dan riwayat

- [x] P6R.8 Set `closed_at` sekali saat status transaksi menjadi `completed` atau `cancelled`; tolak mutasi setelah tutup dengan `409 CLOSED_TRANSACTION`.
- [x] P6R.9 Buat repository `history.ts` role-scoped: Buyer (pool + layanan), Supplier (kontribusi miliknya), Provider (booking miliknya).
- [x] P6R.10 Sediakan `GET /api/history`; angka memakai `shared/quantities.ts` dan `getPoolSummary` agar konsisten dengan PanenPool/PanenProof.
- [x] P6R.11 Buat halaman Riwayat Buyer dengan tab **PanenPool** dan **Layanan**.
- [x] P6R.12 Buat halaman Riwayat Supplier: metrik miliknya, batch/QC, rating diterima, CTA menilai Buyer.
- [x] P6R.13 Buat halaman Riwayat Provider: layanan, booking, laporan, rating diterima; tanpa CTA menilai Buyer.
- [x] P6R.14 Tampilkan transaksi `cancelled` dengan badge **Dibatalkan**, read-only, tanpa rating, namun tetap menampilkan hasil akhir yang tersedia.
- [x] P6R.15 Tambahkan filter status Selesai/Dibatalkan, urut `closed_at DESC`, pencarian judul/komoditas, empty/loading/error state, dan `DemoTag`.

### C. Rating

- [x] P6R.16 Buat repository `ratings.ts`: cek eligibility, simpan rating, daftar rating, rata-rata + jumlah rating, dan batch summary untuk counterparty.
- [x] P6R.17 Sediakan `GET /api/reviews/pending` untuk tugas rating pengguna login.
- [x] P6R.18 Sediakan `POST /api/reviews` dengan validasi: hanya transaksi `completed`, participant, bukan diri sendiri, `score` 1-5, pesan maks 500 karakter, satu rating per counterparty per aktivitas, `reviewed_user_id` diturunkan server.
- [x] P6R.19 Kembalikan `409` untuk rating ganda/transaksi belum selesai dan `403`/`404` untuk participant/target yang tidak sah.
- [x] P6R.20 Sediakan daftar rating yang dapat dilihat semua pengguna login (melalui profil target atau endpoint rating), tanpa email/kontak.
- [x] P6R.21 Buat komponen `RatingStars`, `RatingSummary`, dan `ReviewQueue`; rating boleh di-skip dan tetap opsional.
- [x] P6R.22 Tampilkan rating pada riwayat (diberikan/diterima) dengan format `4.5 (2 rating)`, serta empty state "Belum ada rating".

### D. Profil pengguna dan privasi

- [x] P6P.1 Buat repository `profiles.ts` role-aware (buyer/supplier/provider) beserta statistik dan rating summary.
- [x] P6P.2 Sediakan `GET /api/profiles/me` dan `GET /api/profiles/:userId`; semua role login dapat membuka profil non-admin; admin/ID tidak dikenal menghasilkan `404`.
- [x] P6P.3 Terapkan gating kontak server-side: `contact_person`, `phone`, dan alamat detail hanya untuk diri sendiri atau counterparty dengan hubungan transaksi (offer `accepted/committed/received` untuk supplier-buyer, booking/request untuk buyer-provider). Email tidak pernah dikirim.
- [x] P6P.4 Buat `UserProfilePage.vue` untuk `/app/profile` dan `/app/profile/:userId`; rating menjadi blok pertama sebelum detail profil; profil read-only pada MVP.
- [x] P6P.5 Tambahkan item navigasi **Profil** untuk Buyer, Supplier, dan Provider.
- [x] P6P.6 Buat `ProfilePreviewCard` dengan urutan rating-first: nama/role/verifikasi, rating, ringkasan, tombol Lihat profil, baru detail lain.
- [x] P6P.7 Integrasikan preview Buyer + rating + link profil pada daftar/detail request Supplier.
- [x] P6P.8 Integrasikan preview Supplier + rating + link profil pada daftar offer Buyer dan dialog accept/reject.
- [x] P6P.9 Integrasikan preview Provider + rating + link profil pada picker Service Provider, direktori PanenPartner, dan detail provider.
- [x] P6P.10 Tambahkan rating badge + link profil counterparty pada riwayat dan PanenProof.
- [x] P6P.11 Pastikan tidak ada profil admin publik, tidak ada akses tanpa login, dan tidak ada email/telepon bocor di DTO manapun.

### E. QA, dokumentasi, dan rehearsal

- [x] P6R.23 Tambah unit test: eligibility rating, duplikat, transaksi batal, rata-rata + jumlah, kasus 1 buyer x 20 supplier (rating opsional/skip), dan isolasi riwayat per role.
- [x] P6R.24 Tambah API test: `401/403/404/409`, privasi kontak, rating hanya setelah `completed`, dan rating terlihat oleh pengguna login.
- [x] P6P.12 Tambah `ui:check` untuk urutan rating-first, badge Dibatalkan, empty rating, dan responsif halaman riwayat/profil (360-1440 px).
- [x] P6P.13 Perbarui `docs/checkpoint.md`, progress log roadmap, dan rehearsal demo v1.2.

### Deliverable

Riwayat transaksi tertutup untuk tiga role, rating opsional bintang 1-5 + pesan yang terlihat pengguna login, serta profil non-admin dengan rating di depan dan privasi kontak yang dijaga.

### Acceptance criteria

- [x] Setiap pengguna demo non-admin memiliki profil; admin tidak dapat dibuka sebagai profil publik.
- [x] Rating selalu tampil sebelum detail profil pada preview, dialog keputusan, dan halaman profil.
- [x] Riwayat Buyer, Supplier, dan Provider menampilkan transaksi `completed` dan `cancelled`.
- [x] Transaksi `cancelled` berbadge **Dibatalkan**, read-only, dan tidak menampilkan aksi rating.
- [x] Rating hanya dapat dibuat untuk transaksi `completed`; satu rating per counterparty per aktivitas; duplikat ditolak.
- [x] Rating dapat di-skip tanpa memblokir penutupan transaksi atau alur demo.
- [x] Rating menampilkan bintang 1-5, pesan opsional, rata-rata, dan jumlah rating kepada semua pengguna login.
- [x] Supplier melihat preview/profil Buyer dari request; Buyer melihat preview/profil Supplier dari offer dan dialog accept/reject; Buyer melihat preview/profil Provider dari picker/direktori.
- [x] Kontak dan alamat detail hanya tampil untuk diri sendiri atau counterparty dengan hubungan transaksi; email tidak pernah tampil.
- [x] Angka riwayat konsisten dengan PanenPool/PanenProof dan memakai `shared/quantities.ts`.
- [x] Landing page, route `/`, dan alur v1.1 tidak berubah perilakunya.
- [x] `npm run typecheck`, `npm run test`, `npm run build`, `npm run db:init`, `npm run db:verify`, dan `npm run ui:check` lolos.

---

## Phase 7 - Integrasi akhir, visual polish, dan rehearsal

**Tujuan:** memastikan seluruh alur dapat didemokan tanpa error dan landing page tetap utuh.

### Tasks

- [x] P7.1 Periksa seluruh route public dan dashboard.
- [x] P7.2 Periksa semua CTA dan navigasi.
- [x] P7.3 Periksa semua form dan validasinya.
- [x] P7.4 Periksa loading, empty, success, dan error state yang relevan.
- [x] P7.5 Periksa role access pada setiap dashboard.
- [x] P7.6 Periksa konsistensi status dan angka lintas halaman.
- [x] P7.7 Periksa responsive mobile (360–390 px).
- [x] P7.8 Periksa responsive tablet (sekitar 768 px).
- [x] P7.9 Periksa desktop (1280–1440 px).
- [x] P7.10 Periksa kembali landing page sebelum dan sesudah integrasi.
- [x] P7.11 Jalankan lint/typecheck/build yang tersedia.
- [x] P7.12 Perbaiki error yang disebabkan perubahan MVP.
- [x] P7.13 Siapkan akun demo dan reset data demo.
- [x] P7.14 Lakukan rehearsal alur demo dari awal sampai akhir.
- [x] P7.15 Siapkan fallback jika interaksi tertentu gagal saat presentasi.
- [x] (v1.1) P7.16 Uji alur minimum quantity: validasi create request dan submit offer.
- [x] (v1.1) P7.17 Uji cascade wilayah pada form dan filter Supplier, termasuk kombinasi filter dan reset.
- [x] (v1.1) P7.18 Uji request dengan dan tanpa Service Provider end-to-end.
- [x] (v1.1) P7.19 Uji akses Group Chat: anggota berhasil, non-anggota 403, demo chat tampil di kedua akun.
- [x] (v1.1) P7.20 Periksa responsive halaman Chat dan filter request pada mobile/tablet/desktop.
- [x] (v1.1) P7.21 Periksa kembali landing page dan route `/` setelah seluruh integrasi v1.1.
- [x] (v1.1) P7.22 Perbarui rehearsal demo agar mencakup fitur v1.1 tanpa menghapus langkah lama.
- [x] (v1.2) P7.23 Uji riwayat Buyer, Supplier, dan Provider untuk transaksi `completed` dan `cancelled`.
- [x] (v1.2) P7.24 Uji rating opsional bintang 1-5 + pesan, skip, dan penolakan rating ganda.
- [x] (v1.2) P7.25 Uji rating terlihat semua pengguna login dan profil admin menghasilkan 404.
- [x] (v1.2) P7.26 Uji urutan rating-first pada preview Buyer, Supplier, dan Provider.
- [x] (v1.2) P7.27 Uji privasi kontak: tersembunyi tanpa relasi, tampil setelah relasi, email tidak pernah tampil.
- [x] (v1.2) P7.28 Periksa responsive halaman riwayat, profil, dan preview pada 360-1440 px.
- [x] (v1.2) P7.29 Periksa regresi landing page dan seluruh alur v1.1.
- [x] (v1.2) P7.30 Perbarui rehearsal agar mencakup riwayat, rating, dan profil tanpa menghapus langkah lama.

### Deliverable

MVP stabil, responsive, siap dipresentasikan, dan mencakup fitur v1.1.

### Acceptance criteria

- [x] Landing page lama tetap utuh.
- [x] Alur Buyer → Supplier → PanenPool dapat dilakukan.
- [x] PanenProof menampilkan hasil per batch.
- [x] PanenPartner menampilkan alur request → quotation → booking.
- [x] Data antar-role konsisten.
- [x] Build berhasil.
- [x] Tidak ada blocker pada alur demo utama.
- [x] (v1.1) Fitur minimum quantity, wilayah, provider opsional, filter Supplier, dan Group Chat dapat didemokan.
- [x] (v1.1) Tidak ada regresi pada alur lama dan landing page.
- [x] (v1.2) Fitur riwayat transaksi tertutup, rating opsional, dan profil rating-first dapat didemokan.
- [x] (v1.2) Tidak ada data rating/kontak yang bocor ke pengguna tanpa login atau ke role yang tidak berhak.

---

# 7. Alur Demo yang Harus Berhasil

Ini adalah acceptance test end-to-end utama. Gunakan urutan ini saat pengujian dan presentasi.

1. [ ] Buka landing page PanenBridge yang sudah ada.
2. [ ] Klik CTA menuju login/demo.
3. [ ] Login sebagai Buyer.
4. [ ] Buka Buyer Dashboard.
5. [ ] Buat RFQ cabai merah dengan target 2.000 kg dan minimum request 500 kg.
6. [ ] Pilih wilayah target: Provinsi DI Yogyakarta -> Kabupaten Sleman -> Kecamatan Depok.
7. [ ] Pilih "Menggunakan Service Provider": Quality Control = FreshCheck QC Services; Transportasi & Logistik = CV Logistik Tani (atau "Tidak menggunakan" untuk skenario alternatif).
8. [ ] Pastikan PanenPool dibuat untuk RFQ tersebut.
9. [ ] Logout dan login sebagai Supplier A.
10. [ ] Gunakan filter wilayah/kuantitas/pencarian untuk menemukan RFQ, lalu pastikan minimum quantity dan wilayah tampil pada detail.
11. [ ] Kirim offer 500 kg (valid karena sama dengan minimum).
12. [ ] Ulangi dengan Supplier B (700 kg) dan Supplier C (800 kg), atau gunakan akun demo yang telah disiapkan.
13. [ ] Login kembali sebagai Buyer.
14. [ ] Terima ketiga offer.
15. [ ] Pastikan committed quantity menjadi 2.000 kg setelah supplier mengonfirmasi komitmen (atau gunakan skenario demo yang mengotomatisasi konfirmasi dengan label yang jelas).
16. [ ] Dari panel persetujuan transaksi, klik "Buat Group Chat" (opsional).
17. [ ] Buka Chat Grup, kirim satu pesan, lalu login sebagai Supplier A dan balas pesan pada chat yang sama.
    - Sebagai Buyer pemilik request, tambahkan Supplier D yang baru mengirim offer setelah group dibuat; pastikan Supplier yang sama tidak dapat ditambahkan dua kali.
    - Buka Chat Pribadi dari peserta group; kirim balasan sebagai peserta kedua, lalu pastikan percakapan tampil di daftar Chat Pribadi, bukan Chat Grup.
    - Pastikan anggota group lain yang bukan peserta DM tidak dapat membuka atau membaca DM tersebut.
18. [ ] Buka PanenPool Detail dan periksa progress.
19. [ ] Buka PanenProof dan periksa batch A/B/C.
20. [ ] Pastikan received 2.000 kg, passed 1.820 kg, rejected 180 kg, pass rate 91%.
21. [ ] Buka PanenPartner dan pastikan provider yang dipilih pada request tampil.
22. [ ] Pilih provider QC/logistik dari sample directory.
23. [ ] Buat request layanan dan quotation.
24. [ ] Login sebagai Service Provider dan pastikan penugasan dari request Buyer muncul.
25. [ ] Kirim quotation dan perbarui status booking.
26. [ ] Login kembali sebagai Buyer dan pastikan status booking ikut berubah.
27. [ ] (Opsional) Demonstrasikan satu request tanpa Service Provider untuk membuktikan alur tetap berjalan.
28. [ ] (v1.2) Buka Riwayat Buyer; pastikan transaksi tertutup `completed` tampil dengan committed/received/QC-passed/rejected/pass rate, dan transaksi `cancelled` tampil dengan badge **Dibatalkan** tanpa aksi rating.
29. [ ] (v1.2) Dari riwayat/request detail, buka profil Supplier; pastikan rating (rata-rata + jumlah) tampil sebelum detail profil.
30. [ ] (v1.2) Beri rating bintang 1-5 + pesan opsional ke satu counterparty; biarkan counterparty lain belum dinilai untuk menunjukkan rating opsional.
31. [ ] (v1.2) Login sebagai Supplier; buka Riwayat Supplier, pastikan rating diterima tampil, lalu beri rating kepada Buyer.
32. [ ] (v1.2) Login sebagai Provider; buka Riwayat Provider; pastikan booking `completed`, laporan, dan rating diterima tampil; pastikan tidak ada tombol menilai Buyer.
33. [ ] (v1.2) Sebagai Supplier, buka detail request dan lihat preview/profil Buyer; rating tampil di depan, kontak tersembunyi sebelum ada relasi transaksi.
34. [ ] (v1.2) Sebagai Buyer, buka picker/direktori Provider dan daftar offer; rating tampil sebelum memilih, dan link profil membuka profil Provider dengan rating di bagian atas.

Jika waktu demo terbatas, gunakan dataset seed untuk menyediakan tiga supplier. Namun, tetap demonstrasikan setidaknya satu interaksi offer yang benar-benar mengubah state. Fitur v1.1 yang wajib ditunjukkan minimal satu: filter request Supplier dan Group Chat demo. Fitur v1.2 yang wajib ditunjukkan minimal satu: riwayat transaksi tertutup dan rating dengan profil rating-first.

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
| Chat & extension flow | Group Chat, minimum quantity, wilayah, filter request | Chat Buyer/Supplier, cascade wilayah, filter Supplier (v1.1) |
| History, rating & profile flow | Riwayat transaksi, rating, profil, privasi kontak | Riwayat 3 role, Review Queue, `ProfilePreviewCard`, rating-first (v1.2) |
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
- Route chat role-scoped: `/app/buyer/chats`, `/app/buyer/chats/:id`, `/app/supplier/chats`, `/app/supplier/chats/:id` (v1.1).
- Endpoint baru v1.1 memakai prefix `/api` yang sudah ada (mis. `/api/regions`, `/api/group-chats`, `/api/requests/:id/group-chats`).
- Route riwayat role-scoped (v1.2): `/app/buyer/history`, `/app/supplier/history`, `/app/provider/history`.
- Route profil lintas role (v1.2): `/app/profile` dan `/app/profile/:userId`; wajib login, semua pengguna login boleh membuka profil non-admin, admin tidak memiliki profil (404). Jangan membuat profil publik tanpa login.
- Endpoint v1.2: `/api/history`, `/api/profiles/me`, `/api/profiles/:userId`, `/api/profiles/:userId/ratings`, `/api/reviews/pending`, `/api/reviews`.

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

Bentuk data request v1.1 (konseptual, sesuaikan dengan codebase):

```js
{
  id: "req-001",
  targetQuantity: 2000,
  minRequestQuantity: 500,
  unit: "kg",
  region: { provinceCode: "34", regencyCode: "3404", districtCode: "340401" },
  destination: "Singapura",
  useServiceProvider: true,
  serviceAssignments: [
    { serviceType: "Quality Control", providerProfileId: "provider-qc-001" },
    { serviceType: "Transportasi & Logistik", providerProfileId: "provider-log-001" }
  ]
}
```

`region` adalah wilayah target Supplier, sedangkan `destination` adalah tujuan pengiriman. Jangan menggabungkan keduanya.

Bentuk data Group Chat v1.1 (konseptual):

```js
{
  id: "chat-001",
  requestId: "req-001",
  poolId: "pool-001",
  title: "Cabai Merah 2.000 kg",
  members: [{ userId: "buyer-001", role: "buyer" }, { userId: "supplier-001", role: "supplier" }],
  lastMessage: { senderId: "supplier-001", body: "Siap kirim besok pagi.", createdAt: "2026-12-20T10:00:00Z" }
}
```

Bentuk data Chat Pribadi (konseptual):

```js
{
  id: "private-chat-001",
  groupChatId: "chat-001",
  participants: ["buyer-001", "supplier-001"],
  lastMessage: { senderId: "supplier-001", body: "Baik, saya konfirmasi.", createdAt: "2026-12-29T10:00:00Z" }
}
```

Bentuk data Rating v1.2 (konseptual):

```js
{
  id: "rating-001",
  reviewerUserId: "buyer-user-001",
  reviewedUserId: "supplier-user-001",
  reviewType: "supplier", // supplier | buyer | service_provider
  relatedOfferId: "offer-001", // nullable jika terkait booking
  relatedBookingId: null,
  score: 5,
  message: "Kualitas sesuai standar, pengiriman tepat waktu.",
  createdAt: "2026-12-24T10:00:00Z"
}
```

Aturan bentuk data rating:
- `score` hanya bilangan bulat 1-5; `message` opsional maksimal 500 karakter.
- `reviewedUserId` diturunkan server dari `relatedOfferId`/`relatedBookingId`; klien tidak mengirim target bebas.
- Rating hanya ada untuk transaksi `completed`; satu pasangan reviewer-target hanya satu rating per aktivitas.

Bentuk data Riwayat v1.2 (konseptual):

```js
{
  // GET /api/history - Buyer
  pools: [{
    poolId: "pool-001",
    requestId: "req-001",
    title: "Cabai merah 2.000 kg",
    commodity: "Cabai Merah",
    status: "completed", // atau cancelled
    closedAt: "2026-12-24T09:00:00Z",
    totals: { committedQuantity: 2000, receivedQuantity: 2000, passedQuantity: 1820, rejectedQuantity: 180, passRate: 91 },
    ratingProgress: { counterpartyCount: 3, ratedCount: 2, pendingCount: 1 }
  }],
  bookings: [{
    bookingId: "booking-001",
    serviceType: "Quality Inspection",
    providerName: "FreshCheck QC Services",
    status: "completed",
    closedAt: "2026-12-24T09:30:00Z"
  }]
}
```

Supplier hanya menerima agregat offer/batch miliknya; Provider hanya menerima booking miliknya. Transaksi `cancelled` tetap muncul di array yang sama dengan `status: "cancelled"` dan tanpa data rating.

Bentuk data Profil v1.2 (konseptual):

```js
{
  user: { id: "user-001", name: "Tani Makmur", role: "supplier", memberSince: "2026-12-20T00:00:00Z" },
  verificationStatus: "pending",
  rating: { average: 4.5, count: 2 }, // average null jika belum ada rating
  profile: { supplierName: "Tani Makmur", supplierType: "Kelompok Tani", location: "Sleman, DI Yogyakarta", estimatedCapacity: 800, capacityUnit: "kg" },
  stats: { contributions: 3, receivedQuantity: 1200, passRate: 94 },
  contact: { contactPerson: "Budi Santoso", phone: "+62 812 5550 0102" } // null jika bukan diri sendiri/tanpa relasi
}
```

## 9.3 Kontrak status

Gunakan status yang sama lintas komponen:

- RFQ: `draft`, `open`, `partially_fulfilled`, `fulfilled`, `closed`, `cancelled`.
- Pool: `open`, `target_reached`, `intake_closed`, `in_collection`, `quality_check`, `completed`, `reopened`, `cancelled`.
- Offer: `submitted`, `pending_approval`, `accepted`, `rejected`, `committed`, `harvesting`, `ready_for_pickup`, `partially_received`, `received`, `cancelled`, `failed`.
- Batch: `expected`, `received`, `inspection_pending`, `partially_passed`, `passed`, `rejected`, `reinspection_required`.
- Booking: `scheduled`, `in_progress`, `report_submitted`, `accepted_by_client`, `completed`, `disputed`, `cancelled`.
- Group Chat (v1.1): `open`, `archived` (MVP minimal).
- Service assignment (v1.1): `assigned`, `cancelled` (MVP minimal).
- Transaksi tertutup (v1.2): status terminal `completed`/`cancelled` dengan `closed_at` terisi. Status `disputed` pada booking belum dianggap tertutup.
- Rating (v1.2) tidak memakai status transaksi; keberadaan rating ditentukan oleh baris `ratings` yang unique per reviewer per aktivitas. Rating hanya untuk transaksi `completed`.

Untuk tampilan, buat satu mapping status -> label dan warna. Jangan menulis label status berbeda-beda pada setiap halaman.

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
- `RegionCascadeSelect` (v1.1)
- `ProviderPicker` (v1.1)
- `RequestFilterBar` (v1.1)
- `BookingTimeline`
- `ChatThread` (v1.1)
- `ChatComposer` (v1.1)
- `RatingStars` (v1.2)
- `RatingSummary` (v1.2)
- `ProfilePreviewCard` (v1.2) - urutan rating di depan sebelum detail profil
- `ReviewQueue` (v1.2)
- `HistoryCard` (v1.2)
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
8. (v1.1) Data wilayah berasal dari tabel referensi `regions`, bukan input teks bebas.
9. (v1.1) Daftar kategori layanan dan perusahaan Service Provider diambil dari database, bukan hardcoded.
10. (v1.1) Group Chat demo disediakan sebagai seed dan tetap dapat ditambah chat baru saat demo.
11. (v1.1) Biaya Service Provider disimpan terpisah dari harga hasil panen.
12. (v1.2) Riwayat transaksi adalah proyeksi live dari tabel operasional + `closed_at`; jangan menyalin data ke tabel history terpisah pada MVP.
13. (v1.2) Rating disimpan di tabel `ratings`; agregat rata-rata + jumlah dihitung saat query, tanpa tabel cache.
14. (v1.2) Profil memakai tabel profil yang sudah ada (`buyer_profiles`, `supplier_profiles`, `service_provider_profiles`); tidak ada tabel profil baru.
15. (v1.2) Seed transaksi tertutup tambahan dibuat terpisah dari skenario utama 2.000 kg; expected count `db:verify` diperbarui bersama seed.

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
- [ ] (v1.1) Otorisasi data diperiksa: chat hanya untuk anggota, penugasan hanya untuk provider terkait, request hanya untuk pemiliknya.
- [ ] (v1.1) Fitur opsional (Service Provider, Group Chat) tidak memblokir alur utama ketika tidak digunakan.
- [ ] (v1.1) Data referensi (wilayah, kategori layanan, provider) berasal dari database, bukan hardcoded.
- [ ] (v1.2) Riwayat hanya memuat transaksi tertutup; transaksi `cancelled` read-only dan tidak dapat dirating.
- [ ] (v1.2) Rating opsional, 1-5 + pesan opsional, satu per counterparty per aktivitas, hanya untuk transaksi `completed`.
- [ ] (v1.2) Profil non-admin dapat diakses pengguna login; rating tampil di depan detail profil; admin 404.
- [ ] (v1.2) Kontak/alamat detail digate berdasarkan relasi transaksi; email tidak pernah tampil publik.
- [ ] (v1.2) Rating dan riwayat memakai sumber angka yang sama dengan PanenPool/PanenProof.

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
- Fitur v1.1 (Group Chat, Service Provider opsional, minimum quantity, wilayah, filter Supplier) harus ditambahkan secara incremental tanpa menghapus fitur v1.0.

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
- Pertahankan data seed dan akun demo lama; tambahkan data baru bila perlu.
- Jangan mengganti `destination` dengan wilayah target; keduanya field berbeda.
- Jangan membuat chat real-time (WebSocket) pada MVP; gunakan polling sederhana.
- Jangan menampilkan akun Buyer atau Supplier sebagai pilihan Service Provider.
- (v1.2) Rating MVP hanya bintang 1-5 + pesan opsional; jangan menambah multi-kriteria, auto-prefill PanenProof, pembobotan pool, atau moderasi admin tanpa persetujuan.
- (v1.2) Jangan membuat tabel history/snapshot duplikat; riwayat adalah proyeksi transaksi tertutup + `closed_at`.
- (v1.2) Jangan menampilkan rating/kontak pada landing page publik; rating dan profil hanya untuk pengguna login.
- (v1.2) Jangan menampilkan profil admin; profil pengguna lain wajib menyembunyikan email dan menggating kontak sesuai relasi transaksi.
- (v1.2) Selalu tampilkan rating di depan detail profil pada preview, dialog keputusan, dan halaman profil.
- (v1.2) Transaksi `cancelled` tetap tampil di riwayat dengan badge Dibatalkan dan tidak boleh memiliki aksi rating.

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
| 4 | PanenPool | RFQ (minimum quantity, wilayah, provider opsional) dan kontribusi supplier end-to-end | P0 |
| 4.5 | Chat | Group terkait request + grup bebas, penambahan Supplier eligible, DM bebas terpisah | P0 |
| 5 | PanenProof | Batch dan QC dapat ditelusuri | P0 |
| 6 | PanenPartner | Provider, quotation, booking, dan penugasan dari request (v1.1) | P0 |
| 6.5 | Riwayat, rating, profil | Riwayat transaksi tertutup, rating 1-5 + pesan, profil rating-first (v1.2) | P0 |
| 7 | Polish & QA | MVP stabil untuk presentasi termasuk fitur v1.1 dan v1.2 | P0 |
| 8 | Admin/reputation tambahan | Fitur pelengkap (moderasi rating, multi-kriteria) | P1 |

Phase 4.5 adalah fase sisipan v1.1 dan Phase 6.5 adalah fase sisipan v1.2. Penomoran fase 0-8 yang sudah ada tidak diubah agar referensi pekerjaan lama tetap valid.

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

**Keputusan v1.1 (23 Des 2026):**

- Group Chat MVP memakai polling sederhana; WebSocket tetap P2.
- Wilayah memakai tabel referensi `regions` yang di-seed, bukan API eksternal saat runtime.
- Penugasan provider disimpan di tabel baru `request_service_assignments`; `buyer_requests.required_services` lama tetap dipertahankan.
- Biaya provider dicatat pada `service_quotations`/booking, bukan dicampur ke harga hasil panen.
- Data demo chat disimpan di database dan di-reset lewat `npm run db:reset`.
- Pilihan Service Provider tidak menambah role baru; tetap memakai role `service_provider` dan `service_offerings`.

**Pertanyaan terbuka v1.1 (pilih default paling sederhana jika belum diputuskan):**

- Interval polling chat (default usulan: 5 detik).
- Apakah penugasan provider otomatis membuat `service_requests` pada Phase 6 atau tetap manual (default usulan: manual, mengikuti alur Phase 6 yang ada).

Jika belum diputuskan, pilih solusi paling sederhana yang tidak merusak codebase saat ini dan tuliskan asumsi tersebut di catatan implementasi.

**Keputusan v1.2 (24 Des 2026):**

- Rating berbentuk bintang 1-5 + pesan opsional; bersifat opsional dan boleh di-skip.
- Rating hanya untuk transaksi `completed`; satu rating per counterparty per aktivitas; immutable setelah dikirim.
- Reputasi hanya menampilkan rata-rata bintang + jumlah rating + daftar rating; tanpa multi-kriteria, tanpa skor performa PanenProof, tanpa pembobotan pool.
- Rating dapat dilihat semua pengguna yang login (buyer, supplier, service provider, admin); tidak ditampilkan di landing page publik.
- Arah rating: Buyer -> Supplier, Buyer -> Provider, Supplier -> Buyer. Provider tidak menilai Buyer.
- Riwayat transaksi tertutup menampilkan `completed` dan `cancelled`; transaksi `cancelled` berbadge **Dibatalkan**, read-only, dan tidak dapat dirating.
- Riwayat memakai proyeksi live + `closed_at`; tidak memakai tabel snapshot duplikat.
- Setiap pengguna non-admin memiliki profil; admin tidak memiliki profil publik (404).
- Profil menampilkan rating di depan sebelum detail profil; preview counterparty di semua titik keputusan juga rating-first.
- Kontak (`contact_person`, `phone`) dan alamat detail digate berdasarkan hubungan transaksi; email tidak pernah tampil publik.
- Satu buyer dapat memiliki banyak supplier dalam satu pool; rating tetap satu per supplier per offer dan dapat di-skip, sehingga kasus 20 supplier tidak memaksa 20 rating.
- Profil bersifat read-only pada MVP; edit profil masuk P1.
- Pengaturan teknis default: `message` maksimal 500 karakter, rata-rata dibulatkan 1 desimal, urutan riwayat `closed_at DESC`, label kosong "Belum ada rating".

**Pertanyaan terbuka v1.2:** tidak ada; seluruh keputusan di atas sudah dikonfirmasi.

---

# 15. Progress log implementasi

> **Konvensi ceklis:** task dicentang setelah implementasi lolos pemeriksaan relevan. Jika QA
> menemukan gap atau perilaku belum diuji, kembalikan ke `[ ]` sampai diperbaiki/diverifikasi.
> Ringkasan per 29 Des 2026: **Implementasi Phase 4.5 mencakup DM bebas dan grup bebas dari profil; 17 file/89 tes, typecheck, dan build lulus, migrasi aditif sudah diterapkan. UI profil/chat, dialog anggota, bubble, dan responsif diuji read-only; QA API/UI mutatif tetap tertunda sampai ada database QA terpisah.**

> **Snapshot historis (23 Des 2026):** P3.14-P3.19 selesai; fase 4 dan 4.5 belum dimulai saat itu.
> Hasil cross-check terbaru dan gap yang ditemukan dicatat pada baris 24 Des 2026 di bawah.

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
| 23 Des 2026 | 3 (v1.1) | P3.14-P3.19 wilayah, minimum quantity, penugasan provider, provider baru, Group Chat demo, verifikasi | `database/schema.sql`, `database/seed.sql`, `server/db/schema.ts`, `server/repositories/demoOverview.ts`, `shared/dto.ts`, `shared/roles.ts`, `scripts/db-init.ts`, `scripts/verify-demo-data.ts`; `db:init` 9 user/9 wilayah/2 penugasan/1 group chat, `db:verify` 66/66 |
| 24 Des 2026 | 4, 4.5 QA | Cross-check otomatis, API read-only, browser/responsif; task yang belum lengkap dikembalikan ke `[ ]` | `docs/PHASE_4_QA_CHECKLIST.md`; typecheck/build lolos, 44 tes, UI 33/33, API 34/34; `db:verify` 61/66 karena data tambahan pada volume Docker |
| 24 Des 2026 | 6.5 (v1.2) | Rencana dan checklist riwayat, rating, dan profil ditambahkan ke roadmap (belum dikerjakan) | Bagian 4.1, 5.6, Phase 6.5, 9, 14, dan 16.5; task `P6R.1-P6R.24` dan `P6P.1-P6P.13` |
| 24 Des 2026 | 4 (gap) | P4.22, P4.23, P4.33, P4.37, P4.40, P4.42, P4.46, P4.50 + acceptance criteria terkait | `server/routes/{offers,pools,buyerRequests,providers}.ts`, `server/repositories/poolSummary.ts`, `shared/{dto,quantities,status}.ts`, halaman Buyer/Supplier/Provider; `npm run typecheck`, `npm run test` (57 tes), `npm run build` lolos; API test 33/33 pada DB uji sementara (termasuk uji konkurensi) |
| 24 Des 2026 | 4.5 (gap) | P4C.5, P4C.10, P4C.11 + acceptance criteria terkait | `server/routes/{groupChats,buyerRequests}.ts`, `shared/status.ts`, `ChatDetailPage.vue`, `ChatListPage.vue`, `BuyerRequestDetailPage.vue`; API test 14/14 dan UI check chat 8/8 pada DB uji sementara; build lolos |
| 24 Des 2026 | 5, 6 | P5.1-P5.11, P6.1-P6.22 + acceptance criteria terkait (tanpa item v1.2) | `server/routes/{batches,pools,buyerRequests,providers,serviceRequests,bookings}.ts`, `server/repositories/{panenProof,providers,serviceRequests,bookings}.ts`, `shared/{dto,schemas,quantities,status,workflow}.ts`, halaman Buyer/Supplier/Provider; `npm run typecheck`, `npm run test` (10 file, 67 tes), `npm run build` lolos; `npm run ui:check` 33/33; `npm run db:verify` 66/66; smoke API read-only 32/32; mutation flow 35/35 pada DB sementara |
| 25 Des 2026 | 6.5 (v1.2) | P6R.1-P6R.24, P6P.1-P6P.13 + acceptance criteria v1.2 | `database/{schema.sql,seed.sql}`, `server/db/schema.ts`, `server/repositories/{history,ratings,profiles}.ts`, `server/routes/{history,reviews,profiles,pools,bookings,offers,batches,serviceRequests,buyerRequests,providers}.ts`, `shared/{dto,schemas,status,workflow,ratings}.ts`, halaman riwayat/profil + komponen rating/profile; `npm run typecheck`, 11 file/76 tes, `npm run build`, `npm run db:init`, `npm run db:verify` 86/86, API v1.2 43/43 (46/46 dengan mutasi), `npm run ui:check` 115/115 (360-1440) |
| 25 Des 2026 | 7 | P7.1-P7.30 + acceptance criteria Phase 7 (v1.0/v1.1/v1.2) | `scripts/verify-phase7.ts` (`qa:phase7:api`, 108/108), `scripts/ui-check-phase7.ts` (`qa:phase7:ui`, 293/293), `docs/PHASE_7_QA_CHECKLIST.md`; perbaikan state/label/nav: `AdminOverviewPage`, `BuyerPoolDetailPage`, `SupplierContributionDetailPage`, `SupplierContributionsPage`, `SupplierRequestsPage`, `SupplierRequestDetailPage`, `ProviderBookingsPage`; `typecheck`, 76 tes, `build`, `db:verify` 86/86, `api:verify` 43/43, `ui:check` 115/115 |
| 29 Des 2026 | 4.5 | Implementasi P4C.26-P4C.33; P4C.31-P4C.32 diverifikasi | Migrasi aditif, tabel/API group member dan private chat, sidebar satu item Chat, tab internal, tombol ikon dan dialog tambah anggota; `npm test` 17 file/89 tes, `src/router/router.spec.ts` 3/3, `typecheck`, `build` lolos. Uji browser memverifikasi sidebar/tab, dialog, Escape, dan fokus kembali; pengujian undangan kandidat baru serta QA integrasi P4C.34-P4C.35 masih pending. |
| 29 Des 2026 | 4.5 (lanjutan) | Implementasi konteks chat opsional dan aksi profil P4C.26/P4C.36/P4C.37/P4C.39/P4C.40; P4C.38 diverifikasi; QA mutatif P4C.34-P4C.35 masih pending | `group_chats.buyer_request_id` dan `private_chats.group_chat_id` nullable; tombol profil Chat/Buat grup saja; tombol DM Buyer di bagian bawah detail request Supplier; daftar DM tidak menampilkan judul request. Migrasi aditif diterapkan; typecheck, 17 file/89 tes, build lolos; QA UI untuk perubahan terbaru masih perlu dijalankan pada database disposable. |

**Verifikasi Phase 5 dan Phase 6 (24 Des 2026):**

- `npm run typecheck` - lolos tanpa error.
- `npm run test` - 10 file, 67 tes lolos (termasuk `deriveInspectionResult`, `deriveBatchStatus`, workflow booking/quotation/report, dan route baru).
- `npm run build` - lolos.
- `npm run db:verify` - 66/66 pemeriksaan lolos (2.000 received / 1.820 passed / 180 rejected / 91%).
- `npm run ui:check` - 33/33 lolos di 390/768/1280 (landing, login, dashboard, guard role, logout, tanpa error konsol/overflow).
- Smoke API read-only - 32/32 lolos: proof totals 2.000/1.820/180/91, tiga batch terpisah, supplier hanya melihat batch sendiri (403 batch lain), direktori + filter layanan/area, request/quotation/booking terhubung, penugasan dan request hanya untuk provider terpilih (403 untuk provider lain).
- Mutation flow pada DB sementara - 35/35 lolos: create service request dengan/tanpa provider, assignment conflict 409, quotation provider, duplicate quotation 409, accept/reject quotation, booking dibuat otomatis dan konsisten di Buyer/Provider, transisi status booking, laporan pekerjaan, validasi `passed + rejected <= received` 400 dan permission inspeksi 403.

**Verifikasi Phase 6.5 (25 Des 2026):**

- `npm run typecheck` lolos; `npm run test` 11 file/76 tes; `npm run build` lolos.
- `npm run db:init` menghasilkan 4 rating dan 2 transaksi tertutup; `npm run db:verify` 86/86 lolos.
- `npm run api:verify` 43/43 lolos (401/403/404/409, isolasi role, rating completed-only, privasi kontak, email tidak bocor).
- `npm run api:verify -- --mutate` 46/46 lolos (rating 201, pending hilang; `db:init` dijalankan ulang setelah tes).
- `npm run ui:check` 115/115 lolos di 360/390/768/1280/1440; mencakup riwayat 3 role, badge **Dibatalkan**, empty rating, rating-first, preview counterparty, dan regresi landing/login/guard/logout.

**Verifikasi Phase 7 (25 Des 2026):**

- `npm run typecheck` lolos; `npm run test` 11 file/76 tes; `npm run build` lolos.
- `npm run db:init` dan `npm run db:reset` menghasilkan dataset demo yang sama; `npm run db:verify` 86/86 lolos.
- `npm run api:verify` 43/43 lolos; `npm run ui:check` 115/115 lolos di 360/390/768/1280/1440.
- `npm run qa:phase7:api` 108/108 lolos: matriks role, validasi create request/offer (minimum quantity, wilayah, provider), request dengan/tanpa provider, filter supplier, Group Chat + otorisasi anggota, accept/commit tanpa over-commit, service request → quotation → booking → laporan → completed, penutupan completed/cancelled, rating opsional/duplikat/cancelled, privasi kontak/email, konsistensi riwayat.
- `npm run qa:phase7:ui` 293/293 lolos: crawl seluruh route public + dashboard per role, CTA/navigasi, guard role (403/404/redirect), state loading/empty/error/success, angka PanenPool/PanenProof, rating-first preview, privasi kontak, responsif chat/filter/riwayat/profil di 360/390/768/1440, dan rehearsal UI live (RFQ → filter → offer → accept → komitmen → chat).
- Perbaikan hasil QA Phase 7 dicatat di `docs/PHASE_7_QA_CHECKLIST.md` (admin overview, state loading/empty, label status, link detail kontribusi, form offer saat intake tutup, heading booking).
- Catatan: semua skrip mutasi dijalankan pada DB seed lalu `npm run db:init` dijalankan ulang; tidak ada data demo yang tertinggal dalam keadaan termutasi.

**Verifikasi ekstensi chat Phase 4.5 (29 Des 2026):**

- `docker compose exec -T app npx vitest run src/router/router.spec.ts` — 3/3 tes lulus, termasuk pemisahan route chat dan role scope.
- `docker compose exec -T app npm test -- --reporter=dot` — 17 file, 89/89 tes lulus.
- `docker compose exec -T app npm run typecheck` — lulus.
- `docker compose exec -T app npm run build` — lulus.
- Browser read-only: sidebar menampilkan satu link Chat; tab Chat Grup/Chat Pribadi terpisah; tombol DM tampil sebagai ikon; dialog tambah anggota terbuka dan menampilkan empty state untuk group demo saat ini.
- Browser keyboard: Escape menutup dialog dan mengembalikan fokus ke tombol tambah anggota; `aria-expanded` kembali ke `false`.
- Browser responsif: dialog pada viewport 390 px tampil penuh, dan `document.documentElement.scrollWidth` (375 px) tidak melebihi viewport (390 px).
- Database yang dipakai walkthrough sudah memiliki tabel DM; tidak ada operasi tambah anggota/pesan atau reset data yang dilakukan saat walkthrough.
- `npm run db:migrate:chat` tersedia untuk menambah tabel chat dan mengubah konteks grup menjadi opsional tanpa reset data.
- `scripts/verify-phase7.ts` mencakup offer terlambat, add-member, DM bebas, grup bebas, duplikasi, dan akses non-peserta; belum dijalankan karena skrip menulis data dan database aktif tidak boleh di-reset untuk QA.
- `scripts/ui-check-phase7.ts` mencakup tombol Chat/grup dari profil dan dialog responsif; belum dijalankan karena skrip UI membuat data demo.
- Pada 29 Des 2026, migrasi aditif diterapkan pada database aktif tanpa reset. `typecheck`, 17 file/89 tes, `build`, dan `git diff --check` lolos.
- Browser read-only: aksi profil tampil untuk pengguna lain; dialog grup berisi nama target dan input judul, bisa ditutup dengan Escape serta mengembalikan fokus. Pada viewport 390 px, scroll width 375 px (tanpa overflow).
- Browser read-only: avatar dan nama lawan bicara berdampingan; klik avatar menautkan ke profil; DM tidak menampilkan tautan permintaan/grup; popup anggota menampilkan keempat anggota dan menutup dengan Escape/fokus kembali; bubble lawan bicara memakai `surface-muted` pada grup/DM.
- Karena QA mutatif belum dijalankan, P4C.27-P4C.30 dan P4C.33-P4C.37 serta P4C.34-P4C.35 tetap menunggu verifikasi end-to-end.

**Verifikasi Phase 3 v1.1 (23 Des 2026):**

- `npm run typecheck` - lolos tanpa error.
- `npm run test` - 9 file, 43 tes lolos.
- `npm run build` - lolos.
- `npm run db:init` - 9 user demo, 3 offer, 3 batch, 9 wilayah, 2 penugasan, 1 group chat.
- `npm run db:verify` - 66/66 pemeriksaan lolos (termasuk 28 pemeriksaan lama).
- Smoke API langsung: login `logistik@demo.panenbridge.id` 200, `/api/demo/summary` 200 dengan counts baru (regions 9, providers 4, offerings 5, assignments 2, chats 1/2/4), `/api/group-chats` 404 (fitur Fase 4.5 belum dibuat, sesuai scope).

**Verifikasi terakhir (21 Des 2026):**

- `npm run typecheck` — lolos tanpa error.
- `npm run test` — 7 file, 33 tes lolos (landing, router guard, login redirect, domain kuantitas, validasi form, data demo).
- `npm run build` — lolos; landing dan login dipisah per chunk.
- `npm run db:init` — 7 user demo, 3 offer, 3 batch.
- `npm run db:verify` — 28/28 pemeriksaan konsistensi lolos (committed 2.000, received 2.000, passed 1.820, rejected 180, pass rate 91%).
- `npm run ui:check` — 33/33 pemeriksaan UI lolos di 390/768/1280 px memakai Chrome headless: tanpa overflow horizontal, login/redirect role, 403, logout, tanpa error konsol.
- Uji API langsung: `/api/health` 200, login buyer/supplier 200, `/api/me` 200, role salah 403, password salah 401, logout 200, `/api/demo/summary` 200, `/api/buyer/requests` 501 (stub jujur).

**Celah hasil QA (24 Des 2026):**

- Gap P4.22, P4.23, P4.33, P4.37, P4.40, P4.42, P4.46, P4.50 sudah ditutup pada 24 Des 2026 (kode + API test 33/33 pada DB uji sementara).
- Gap P4C.5, P4C.10, P4C.11 sudah ditutup pada 24 Des 2026 (kode + API test 14/14 + UI chat 8/8 pada DB uji sementara); detail lama di `docs/PHASE_4_QA_CHECKLIST.md`.
- Fase 5 (P5.1-P5.11) dan Fase 6 (P6.1-P6.22, termasuk P6.16-P6.22) sudah dikerjakan dan diverifikasi pada 24 Des 2026.
- Phase 6.5 (v1.2) selesai untuk P6R.1-P6R.24 dan P6P.1-P6P.13. Fase 7 (P7.1-P7.30, termasuk P7.16-P7.22 dan P7.23-P7.30) selesai dan diverifikasi pada 25 Des 2026; rincian bukti di `docs/PHASE_7_QA_CHECKLIST.md`.

**Status task v1.1:**

| Fase | Task | Cakupan | Status |
|---|---|---|---|
| 3 (ext) | P3.14-P3.19 | Seed wilayah, minimum quantity, penugasan provider, akun provider baru, Group Chat demo | Selesai (23 Des 2026, `db:verify` 66/66) |
| 4 (ext) | P4.25-P4.50 | Minimum quantity, wilayah bertingkat, Service Provider opsional, filter request Supplier | P4 dan gap QA terkait sudah ditutup (termasuk P4.22, P4.23, P4.33, P4.37, P4.40, P4.42, P4.46, P4.50); API test 33/33 |
| 4.5 | P4C.1-P4C.37 | Group terkait request + grup bebas, add-member, DM bebas, profil dan QA | Implementasi + migrasi berjalan; typecheck/89 tes/build dan smoke UI dialog profil lulus. QA API/UI mutatif P4C.34-P4C.37 masih menunggu DB QA terpisah. |
| 6 (ext) | P6.16-P6.22 | Penugasan layanan di dashboard Provider | Selesai (24 Des 2026; smoke 32/32, mutation 35/35 pada DB sementara) |
| 7 (ext) | P7.16-P7.22 | QA, responsive, dan rehearsal fitur v1.1 | Selesai (25 Des 2026; `qa:phase7:api` 108/108, `qa:phase7:ui` 293/293) |

**Status task v1.2:**

| Fase | Task | Cakupan | Status |
|---|---|---|---|
| 6.5 | P6R.1-P6R.24 | Skema `closed_at` + `ratings`, seed transaksi tertutup, riwayat 3 role, rating opsional, pending review, tes | Selesai (25 Des 2026; `db:verify` 86/86, API 43/43, UI 115/115) |
| 6.5 | P6P.1-P6P.13 | Profil non-admin, privasi kontak, rating-first preview di titik keputusan, halaman profil, QA | Selesai (25 Des 2026; rating-first & privasi terverifikasi) |
| 7 | P7.23-P7.30 | QA dan rehearsal fitur v1.2 | Selesai (25 Des 2026; riwayat/rating/profil + rating-first/privacy terverifikasi di `qa:phase7:api` dan `qa:phase7:ui`) |

---

# 16. Catatan Integrasi v1.1 dan v1.2: Extend, Don't Replace

## 16.1 Ringkasan konflik dan solusi

| Area | Implementasi saat ini | Kebutuhan v1.1 | Keputusan integrasi |
|---|---|---|---|
| Layanan pada request | `buyer_requests.required_services` (JSON) | Pilihan provider per kategori | Pertahankan kolom lama; tambah `use_service_provider` + tabel `request_service_assignments`. `required_services` tetap diisi sebagai ringkasan kategori untuk kompatibilitas. |
| Tujuan vs wilayah | `buyer_requests.destination` (tujuan kirim) | Wilayah target Supplier (provinsi/kabupaten/kecamatan) | Tambah kolom kode wilayah terpisah; `destination` tidak diubah maknanya. |
| Harga | `target_price_min`/`target_price_max` (nullable) | Buyer menetapkan harga penawaran | Gunakan field yang ada dan tampilkan transparan ke Supplier. Tidak menambah kolom harga baru. |
| Biaya provider | `service_quotations.price` | Biaya layanan terpisah dari harga panen | Tetap di quotation/booking; jangan mencampur ke harga hasil panen. |
| Alur layanan | `service_requests.panen_pool_id NOT NULL` | Provider dipilih saat create request | Penugasan disimpan di level request; `service_requests` tetap dipakai untuk quotation/booking Phase 6. `panen_pool_id` tidak diubah. |
| Chat | Belum ada; "Chat real-time kompleks" = P2 | Group terkait request + grup bebas, add-member, DM bebas | Penyimpanan/API DM dan grup bebas, tetap gunakan polling (bukan WebSocket); Buyer pemilik request dapat menambahkan Supplier dengan offer aktif. Item P2 tetap tidak dikerjakan. |
| Seed & verifikasi | 9 akun (4 provider), 5 offering; `db:verify` 66 pemeriksaan | Provider dan chat demo baru | Sudah ditambahkan tanpa menghapus data lama; ekspektasi `db:verify` diperbarui secara eksplisit (28 pemeriksaan lama tetap ada). |
| Validasi kuantitas | `shared/schemas.ts` + `shared/quantities.ts` | Minimum quantity + sisa kebutuhan | Perluas schema/helper yang ada; jangan duplikasi logika di halaman. |
| Role | `Role = buyer/supplier/service_provider/admin` | Filter provider per role | Tidak menambah role baru; gunakan role yang ada + `service_offerings`. |

## 16.2 Aturan integrasi wajib

- Semua perubahan skema bersifat aditif dan kompatibel mundur (kolom nullable/default, tabel baru, FK baru yang tidak memutus data lama).
- `npm run db:reset` harus tetap menghasilkan dataset demo yang konsisten dan dapat dipakai rehearsal.
- Landing page, auth demo, router guard, dan endpoint yang sudah berjalan tidak boleh diubah perilakunya.
- Fitur opsional tidak boleh menambah langkah wajib pada alur lama.
- Setiap task v1.1/v1.2 harus menambah acceptance criteria sendiri; jangan mengubah acceptance criteria lama kecuali memperluasnya.
- Seed lama dan akun demo lama tidak boleh dihapus atau diganti namanya.

## 16.3 Urutan dependency v1.1

Urutan implementasi yang disarankan agar tidak melompat:

1. `P3.14` tabel/seed wilayah -> dipakai `P4.30-P4.33`.
2. `P3.15` kolom minimum quantity, wilayah, dan `use_service_provider` -> dipakai `P4.25-P4.35`.
3. `P3.16` tabel assignment + `P3.17` akun provider -> dipakai `P4.36-P4.42` dan `P6.16-P6.20`.
4. `P4.25-P4.50` form, validasi, filter, dan tampilan request.
5. `P3.18` seed Group Chat -> dipakai `P4C.22-P4C.25`; implementasi chat `P4C.1-P4C.21` membutuhkan `P4.6-P4.10`.
6. `P6.16-P6.22` dashboard Provider membutuhkan assignment `P3.16` dan `P4.39`.
7. `P7.16-P7.22` QA dan rehearsal setelah seluruh task di atas selesai.

Jangan mengerjakan `P4C` sebelum accept/reject offer stabil. Jangan mengerjakan `P6.16` sebelum assignment tersimpan dari sisi Buyer.

## 16.4 Checklist regresi sebelum menutup v1.1

- [ ] `npm run typecheck`, `npm run test`, `npm run build` lolos.
- [ ] `npm run db:init` dan `npm run db:verify` lolos (termasuk pemeriksaan lama).
- [ ] `npm run ui:check` lolos untuk landing, login, dashboard, chat, dan filter.
- [ ] Landing page di `/` tetap identik secara fungsi dan tidak overflow.
- [ ] Alur lama (RFQ -> offer -> accept -> pool -> proof -> quotation -> booking) tetap berjalan tanpa Service Provider dan tanpa Group Chat.

## 16.5 Catatan Integrasi v1.2: Riwayat, Rating, Profil

| Area | Implementasi saat ini | Kebutuhan v1.2 | Keputusan integrasi |
|---|---|---|---|
| Riwayat | Belum ada halaman khusus; daftar aktif ada di request/contribution/booking | Riwayat transaksi tertutup per role | Tambah `closed_at` pada `panen_pools`/`service_bookings`; riwayat adalah query proyeksi, bukan tabel duplikat |
| Rating | Belum ada tabel/endpoint | Rating 1-5 + pesan opsional | Tabel `ratings` baru; agregat dihitung saat query; tanpa multi-kriteria/pembobotan/moderasi admin |
| Profil | Tabel profil sudah ada; belum ada halaman publik | Profil non-admin dengan rating-first | Tambah repository/endpoint profil + halaman `/app/profile`; jangan menambah tabel profil baru |
| Privasi | Belum ada aturan kontak lintas role | Kontak/alamat digate; email tidak tampil | Gating di server, bukan hanya UI; `contact = null` jika tanpa relasi/self |
| Titik keputusan | Offer/accept, picker provider, request Supplier belum menampilkan rating | Preview counterparty rating-first | Pakai `ProfilePreviewCard` + `RatingSummary`; jangan menaruh rating di bawah detail profil |
| Admin | Role admin ada untuk ringkasan | Admin tidak punya profil publik | `GET /api/profiles/:userId` admin -> 404; jangan membuat halaman profil admin |
| Seed | Skenario 2.000 kg aktif | Butuh transaksi tertutup + rating demo | Tambah request/pool/booking tertutup terpisah; jangan menutup skenario utama |
| Landing page | Tanpa rating/akun publik | Rating/profil hanya untuk pengguna login | Jangan menampilkan rating/kontak di landing atau endpoint publik tanpa login |

**Aturan integrasi wajib v1.2:**

- Semua perubahan skema bersifat aditif dan kompatibel mundur; `closed_at` nullable dan tabel `ratings` baru.
- Riwayat tidak boleh mengubah angka PanenPool/PanenProof; gunakan `shared/quantities.ts` dan `getPoolSummary`.
- Rating tidak boleh menjadi syarat penutupan transaksi atau mengubah status transaksi.
- Mutasi pada transaksi yang sudah `closed_at` harus ditolak secara konsisten.
- Rating/profile API hanya untuk pengguna login; jangan membuat endpoint publik tanpa persetujuan.

**Checklist regresi v1.2 sebelum menutup Phase 6.5:**

- [x] `npm run typecheck`, `npm run test`, `npm run build` lolos.
- [x] `npm run db:init` dan `npm run db:verify` lolos; expected count baru tercatat eksplisit.
- [x] `npm run ui:check` lolos untuk riwayat, profil, preview rating-first, dan badge Dibatalkan.
- [x] Riwayat `completed` dan `cancelled` tampil di Buyer, Supplier, dan Provider.
- [x] Rating hanya bisa dibuat untuk transaksi `completed`; duplikat dan transaksi batal ditolak.
- [x] Rating dapat di-skip tanpa memblokir alur.
- [x] Rating tampil di depan detail profil pada semua titik akses.
- [x] Kontak/alamat detail tidak bocor tanpa relasi; email tidak pernah tampil; admin 404.
- [x] Landing page dan seluruh alur v1.1 tetap berjalan tanpa regresi.

## 16.6 Urutan dependency v1.2

1. Tutup gap Phase 4 (P4.22, P4.23) dan selesaikan Phase 5-6 agar transaksi dapat mencapai `completed`/`cancelled`.
2. `P6R.1-P6R.7` skema `closed_at` + `ratings`, seed transaksi tertutup, dan pembaruan verifikasi.
3. `P6R.8-P6R.15` penutupan transaksi, repository/API riwayat, dan halaman riwayat tiga role.
4. `P6R.16-P6R.22` rating, review queue, dan komponen rating; `P6P.1-P6P.6` profil, privasi, dan `ProfilePreviewCard`.
5. `P6P.7-P6P.11` integrasi rating-first di request Supplier, offer/accept-reject Buyer, picker/direktori Provider, riwayat, dan PanenProof.
6. `P6R.23-P6R.24`, `P6P.12-P6P.13` QA, test, dokumentasi, dan rehearsal.
7. `P7.23-P7.30` QA akhir dan rehearsal v1.2 setelah seluruh task di atas selesai.

Jangan memulai rating sebelum transaksi tertutup (`closed_at`) dan status `completed` dapat dihasilkan. Jangan memulai halaman riwayat sebelum Phase 5-6 dapat menutup batch/booking. Jangan menandai Phase 6.5 selesai jika checklist regresi v1.2 belum lolos.

