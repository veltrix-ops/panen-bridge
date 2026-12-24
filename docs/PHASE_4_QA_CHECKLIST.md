# QA Checklist — Phase 4 dan 4.5

Tanggal pemeriksaan: 24 Desember 2026  
Environment: Docker Compose development, MySQL container, browser pada `localhost:5173`.

Dokumen ini mencatat apa yang sudah dicek, temuan yang perlu ditutup, dan langkah uji ulang. Jangan menyatakan Phase 4/4.5 selesai penuh sebelum gap berstatus **Pending** ditutup.

## 1. Hasil pemeriksaan yang sudah dijalankan

| Area | Pemeriksaan | Hasil |
|---|---|---|
| Docker | `docker compose ps` | **Lulus** — app berjalan, MySQL healthy |
| Database | `docker compose exec -T app npm run db:up` | **Lulus** — koneksi ke `db:3306` |
| Tipe | `npm run typecheck` | **Lulus** |
| Unit/integration suite | `npm run test` | **Lulus** — 9 file, 44 tes |
| Build | `docker compose exec -T app npm run build` | **Lulus** |
| Smoke UI yang tersedia | `npm run ui:check` | **33/33 lulus** pada 390, 768, 1280 px. Cakupan script ini belum meliputi seluruh halaman RFQ/Chat. |
| Supplier request responsive | Browser pada 390, 768, 1280, 1440 px | **Lulus** — tidak ada horizontal overflow |
| API autentikasi/daftar/detail/validasi | Request read-only dan payload invalid | **34/34 lulus**; mencakup role, validasi offer, provider options, dan otorisasi chat |
| Konsistensi seed | `docker compose exec -T app npm run db:verify` | **61/66**. Lima pemeriksaan hitungan persis berbeda karena volume berisi tambahan satu request, satu pool, satu offer, dan satu pesan chat. Metrik demo (2.000 / 1.820 / 180 / 91%) dan relasi data lainnya lulus. Database tidak di-reset. |

Happy path yang mengubah status transaksi (Buyer accept/reject dan Supplier confirm commitment) tidak dijalankan pada data yang tersimpan agar tidak mengubah transaksi milik pengguna. Ikuti langkah uji manual di bawah pada data uji yang memang boleh diubah.

## 2. Temuan yang perlu ditutup

| ID | Status | Temuan dan cara mengulang |
|---|---|---|
| P4.22 | Pending | Konfirmasi offer belum memperbarui status RFQ/Pool atau menutup intake saat target tercapai. Buat request uji, konfirmasi offer hingga mencapai target, lalu cek status dan coba submit offer tambahan. |
| P4.23 | Pending | Pencegahan over-commit antar-offer belum aman untuk konfirmasi bersamaan; perlu penguncian/serialisasi pada PanenPool dan pengecekan hasil update. |
| P4.33 | Pending | Kode wilayah tersimpan dan tersedia dari API, tetapi nama wilayah target belum terlihat pada daftar/detail Buyer maupun Supplier. Buka kedua daftar dan detail request lalu bandingkan dengan wilayah pada form. |
| P4.37/P4.40 | Pending | Endpoint pilihan provider memfilter offering aktif, tetapi belum memeriksa secara eksplisit role dan status aktif akun pemilik profil provider. Coba data provider yang tidak aktif/salah role setelah validasi tersebut tersedia. |
| P4.42 | Pending | Detail Buyer menampilkan kategori dan provider terpilih; detail Supplier dan dashboard Provider belum menampilkan penugasan yang sama. |
| P4.46 | Pending | Field UI berlabel `Min total`, tetapi parameter tersebut memfilter `min_request_quantity`, bukan batas minimum `target_quantity`. Repro: request target 2.000 kg/minimum offer 500 kg; filter `Min total = 1.000` seharusnya masih menampilkan request tersebut, tetapi hasil sekarang kosong. |
| P4.50 | Pending | Detail RFQ menyebut biaya provider dibayar Buyer, tetapi alur quotation belum menampilkan payer dan rincian biaya layanan. |
| P4C.5 | Pending | Tabel mendukung beberapa chat per request, tetapi endpoint pembuatan mengembalikan chat yang sudah ada dan tidak membuat chat kedua untuk request yang sama. |
| P4C.10 | Pending | Daftar chat memiliki konteks request, tetapi halaman percakapan hanya bertajuk “Group Chat”; request/pool dan lawan bicara tidak ditampilkan di header percakapan. |
| P4C.11 | Pending | Pembuatan chat menerima request yang memiliki offer apa pun; syarat seharusnya dibatasi pada offer pending/accepted sesuai task. |
| P4.8/P4.9/P4.18 | Belum diuji end-to-end | Happy path accept, reject, dan confirm commitment perlu diuji pada transaksi uji. API role dan guard status sudah merespons sesuai untuk kasus invalid/non-owner. |

## 3. Checklist uji manual Phase 4

Gunakan akun demo yang tersedia pada halaman login. Data uji yang dibuat akan tersimpan di volume Docker.

### A. Buat RFQ Buyer

- [ ] Login sebagai Buyer, buka `/app/buyer/requests/create`.
- [ ] Isi judul unik, komoditas, target `2.000 kg`, minimum offer `500 kg`, deadline, destination, dan pilih provinsi → kabupaten → kecamatan.
- [ ] Pastikan destination berbeda dari wilayah target; pilih **Tidak menggunakan Service Provider** dan submit.
- [ ] Pastikan request muncul pada `/app/buyer/requests` dan satu PanenPool terhubung di detailnya.
- [ ] Ulangi validasi: minimum lebih besar dari target harus ditolak; kombinasi kode wilayah yang tidak berelasi harus ditolak API.
- [ ] Uji pilihan provider: pilih **Menggunakan**, pilih kategori dan perusahaan dari opsi yang tersedia, lalu pastikan assignment tersimpan. Ulangi dengan provider tidak dipilih untuk memastikan request tetap dapat dibuat.
- [ ] Periksa bahwa lokasi target tampil di daftar dan detail Buyer. Saat ini tampilan wilayah belum lengkap (P4.33).

### B. Supplier mencari request dan mengirim offer

- [ ] Login sebagai Supplier, buka `/app/supplier/requests`.
- [ ] Cari judul/komoditas; pilih provinsi, kabupaten, kecamatan; gabungkan dengan filter quantity.
- [ ] Uji tombol **Reset**: seluruh filter kosong kembali dan daftar dimuat ulang.
- [ ] Buka detail request dan pastikan minimum quantity, unit, destination, dan status provider terlihat.
- [ ] Coba offer `499 kg` untuk minimum `500 kg`: harus ditolak.
- [ ] Coba offer lebih besar dari sisa target: harus ditolak.
- [ ] Coba tanggal availability tidak valid: harus ditolak.
- [ ] Kirim offer valid `500 kg`; pastikan muncul pada kontribusi Supplier dan daftar offer Buyer.
- [ ] Pastikan lokasi target terlihat pada daftar/detail Supplier. Saat ini belum tampil (P4.33).
- [ ] Catat: uji `Min total` dengan target 2.000/minimum 500 dan batas 1.000; saat ini filter salah menerapkan batas pada minimum offer (P4.46).

### C. Buyer memutuskan offer dan Supplier konfirmasi

- [ ] Login Buyer, buka detail RFQ uji, lalu **Terima** satu offer.
- [ ] Sebelum konfirmasi Supplier, pastikan committed quantity belum bertambah.
- [ ] Login Supplier pemilik offer; buka **Kontribusi saya**, lalu konfirmasi komitmen.
- [ ] Kembali sebagai Buyer dan pastikan committed quantity bertambah sebesar accepted quantity.
- [ ] Pada offer kedua, uji **Tolak** dan pastikan offer tersebut tidak menambah committed quantity.
- [ ] Ulangi hingga total target tercapai: RFQ/Pool semestinya menghentikan intake dan offer tambahan ditolak. Perilaku status/locking ini masih gap P4.22/P4.23.
- [ ] Pastikan metrik committed, received, dan QC-passed tetap terpisah.

## 4. Checklist uji manual Phase 4.5 — Group Chat

- [ ] Pada RFQ uji yang memiliki offer pending/accepted, buka detail Buyer dan tekan **Buat Group Chat**.
- [ ] Pastikan link ke chat muncul; cek membership Buyer dan Supplier yang menawarkan.
- [ ] Login Supplier terkait; pastikan chat muncul di menu Chat dan dapat dibuka.
- [ ] Kirim pesan singkat dari Buyer, tunggu polling maksimal 5 detik, dan pastikan pesan muncul pada sisi Supplier (lalu uji arah sebaliknya).
- [ ] Login akun provider yang bukan anggota: daftar chat tidak boleh memuat chat tersebut; akses detail/pesan langsung harus mendapat 403. ID chat yang tidak dikenal harus mendapat 404.
- [ ] Uji pesan kosong dan lebih dari 2.000 karakter; keduanya harus ditolak tanpa tersimpan.
- [ ] Cek header percakapan memuat request/pool dan lawan bicara. Saat ini konteks belum tampil di halaman percakapan (P4C.10).
- [ ] Coba buat chat kedua pada request yang sama; saat ini API menggunakan chat lama, sehingga dukungan banyak chat per request belum terpenuhi (P4C.5).

## 5. Perintah untuk menjalankan ulang pemeriksaan

```powershell
docker compose ps
docker compose exec app npm run db:up
docker compose exec app npm run typecheck
docker compose exec app npm run test
docker compose exec app npm run build
```

Jalankan `npm run ui:check` dari PowerShell host saat Docker Compose aktif dan Chrome tersedia. Perintah ini menguji landing/login/guard/responsif dasar, bukan semua form Phase 4/4.5.

### Peringatan data

`docker compose exec app npm run db:init` membuat ulang tabel dan mengisi ulang data demo; tindakan ini menghapus data pada tabel terkait. Jangan gunakan hanya untuk membuat `db:verify` kembali 66/66 kecuali seluruh data di volume boleh di-reset. Saat ini terdapat RFQ/offer/pesan tambahan pada volume; QA di atas tidak menghapusnya.
