# Landing Page PanenBridge — Analisis Strategis
 
> **Dokumen:** `analysis.md` (acuan strategis utama)
> **Pendamping:** `planning.md` (acuan eksekusi) · `checkpoint.md` (konteks sesi AI yang persisten)
> **Sumber kebenaran:** `PANENBRIDGE_PRODUCT_SPEC.md` v1.0 (18 Des 2026), selanjutnya disebut "PRD" / "PRD §x"
> **Tanggal analisis:** 20 Des 2026
> **Status:** Draf untuk persetujuan manusia. Belum ada implementasi yang dimulai.
 
**Label bukti yang digunakan di seluruh dokumen**
 
| Label | Arti |
|---|---|
| **[PRD]** | Dinyatakan secara eksplisit dalam PRD |
| **[HYP]** | Hipotesis produk (PRD sendiri menyebut masalah-masalahnya sebagai hipotesis, PRD §1.2) |
| **[ANALYSIS]** | Kesimpulan analitis yang ditarik tim ini dari PRD |
| **[VALIDATE]** | Rekomendasi yang memerlukan konfirmasi manusia |
 
Keputusan diberi nomor **D1–D12**. Pertanyaan terbuka diberi nomor **Q1–Q14** (bagian 18). File lain merujuk ID ini.
 
---
 
## 1. Ringkasan eksekutif
 
PanenBridge adalah **jaringan B2B untuk penggabungan pasokan (supply-pooling) dan layanan pertanian**. Seorang pembeli memposting permintaan; beberapa pemasok lokal berkontribusi padanya; penyedia layanan pascapanen (QC, hub pengumpulan, pengemasan, dll.) mendukung pemenuhan; dan setiap batch pasokan dicatat serta diinspeksi sehingga pembeli dapat melihat apa yang dikomitmenkan, diterima, dan lolos QC — tiga angka yang terpisah **[PRD §3, §5.3]**.
 
Proyek saat ini **hanya berupa landing page publik** untuk presentasi kompetisi. PRD menjelaskan platform lengkap (autentikasi, empat dasbor, alur kerja RFQ/penawaran/pemesanan, basis data); hampir semuanya berada di luar cakupan dan hanya boleh muncul sebagai mockup ilustratif yang diberi label jelas.
 
**Kesimpulan strategis utama**
 
1. **Bangun satu situs landing page satu halaman dengan navigasi anchor** (D1). Delapan rute publik dalam PRD dikonsolidasikan; tidak ada subhalaman yang dibenarkan untuk MVP kompetisi.
2. **Dahulukan proposisi bisnis, bukan citra pertanian.** Halaman harus meyakinkan tiga audiens berbeda (pembeli, pemasok, penyedia layanan) bahwa satu alur kerja yang terhubung lebih baik daripada sourcing ad hoc (D3, D6).
3. **Pembeda utamanya adalah *disiplin tiga angka*:** Committed ≠ Received ≠ QC-Passed. Ini adalah ide PRD yang paling khas, dapat didemonstrasikan, dan kredibel. Walkthrough interaktif "2.000 kg cabai merah" harus menjadi pusat halaman (D7).
4. **Kepercayaan harus dibangun dari prinsip desain, bukan bukti rekaan.** PRD tidak memuat pelanggan, statistik, mitra, sertifikasi, atau testimoni, sehingga tidak satu pun boleh ditampilkan (D8). Kepercayaan datang dari transparansi: label demo, penafian PanenProof "bukan sertifikat ekspor", pemisahan verifikasi dari rating, dan "pembeli tetap menjadi pengambil keputusan akhir".
5. **Konversi utama adalah formulir minat "Join PanenBridge" berbasis peran** (D3), karena tidak ada produk yang aktif, tidak ada autentikasi, dan tidak ada backend dalam proyek ini (D4, D10).
6. **Bahasa utama Inggris** dengan padanan singkat dalam bahasa Indonesia untuk jargon seperti RFQ (D2, menunggu persetujuan Q1).
 
---
 
## 2. Pemahaman produk
 
### 2.1 Apa itu PanenBridge **[PRD §1.1]**
Jaringan Rantai Pasok & Layanan Pertanian B2B yang menghubungkan petani, kelompok tani, koperasi, dan pemasok lokal dengan pembeli yang lebih besar (eksportir, importir, distributor, pengolah pangan, pembeli grosir/institusional), ditambah penyedia layanan pascapanen.
 
### 2.2 Kumpulan masalah **[PRD §1.2, semua HYP]**
| # | Masalah | Pembingkaian bahasa sederhana |
|---|---|---|
| 1 | Fragmentasi pasokan | Satu pemasok kecil tidak dapat memenuhi pesanan besar sendirian |
| 2 | Kualitas & ketertelusuran | Pembeli membutuhkan asal, kuantitas, dan hasil inspeksi per batch |
| 3 | Aksesibilitas operasional | Pengumpulan, inspeksi, pengemasan, penyimpanan membutuhkan mitra yang tepat di tempat yang tepat |
 
### 2.3 Kumpulan solusi **[PRD §1.3]**
| Modul | Pertanyaan yang dijawab | Fungsi satu baris |
|---|---|---|
| **PanenPool** | Siapa yang memasok permintaan? | Menggabungkan kontribusi dari banyak pemasok terhadap satu permintaan pembeli |
| **PanenProof** | Dapatkah pasokan memenuhi standar? | Mencatat asal, kuantitas yang diterima, dan hasil inspeksi per batch |
| **PanenPartner** | Siapa yang membantu memenuhi permintaan? | Direktori + penawaran harga + pemesanan dengan penyedia layanan pascapanen |
 
### 2.4 Aturan produk yang tidak dapat ditawar dan memengaruhi landing page **[PRD §0.2, §5.3, §4.2]**
- Ini adalah B2B, bukan marketplace konsumen.
- PanenPool dibuat **dari permintaan pembeli**, bukan oleh pemasok.
- Kuantitas Committed, Received, dan QC-Passed tidak pernah digabung menjadi satu angka atau satu bilah progres.
- PanenProof adalah **catatan inspeksi internal/operasional**, bukan sertifikat ekspor atau fitosanitari maupun jaminan kepatuhan.
- Rating dan verifikasi adalah hal yang berbeda; rating tinggi tidak pernah menyiratkan akreditasi.
- Pembeli adalah pengambil keputusan akhir atas pemasok dan penyedia.
- Tidak ada payment gateway dalam MVP; tidak ada data live palsu; data demo harus diberi label.
 
---
 
## 3. Analisis PRD yang ada
 
### 3.1 Apa yang kuat (gunakan langsung)
- Penamaan modul yang jelas dan pembingkaian "tiga pertanyaan" — sangat baik untuk landing page.
- Skenario demo yang dikerjakan penuh (§5, §15) dengan angka yang konsisten: penawaran 500/700/800 kg → 2.000 kg committed; diterima 2.000 kg; lolos 1.820 kg; ditolak 180 kg; tingkat kelulusan 91%; rincian per batch.
- Arah visual, token warna, aksesibilitas, dan aturan responsif (§9).
- Batasan kejujuran yang eksplisit (label demo, tanpa klaim dampak, redaksi penafian).
- Daftar bagian halaman Home (§7.1.1) — titik awal yang baik.
 
### 3.2 Apa yang hilang atau lemah *untuk landing page*
| Celah | Konsekuensi | Penanganan yang direkomendasikan |
|---|---|---|
| Tidak ada model pendapatan yang dinyatakan | Juri kompetisi akan bertanya "bagaimana ini menghasilkan uang?" | **Jangan** mengarangnya di halaman. Siapkan jawaban lisan terpisah (hanya hipotesis) — lihat §5.4 dan Q7 |
| Tidak ada pelanggan, pilot, mitra, metrik yang disebutkan | Tidak ada bukti sosial yang tersedia | Bangun kepercayaan lewat mekanisme transparansi (§11); jangan pernah mengarang bukti |
| Tidak ada daftar komoditas selain cabai merah | Bagian komoditas tidak dapat diisi dengan setia | Berpusat pada cabai merah; sisanya memerlukan masukan manusia (Q5) |
| Tidak ada kanal kontak, badan hukum, tautan sosial | Footer/kontak tidak lengkap | Placeholder diberi tanda; kontak berbasis formulir (Q3, Q4) |
| Hanya ada struktur, tidak ada copy | Halaman akan berakhir dengan copy generik | Kerangka copy di §10 dan §12 |
| Tidak ada kriteria atau tenggat kompetisi yang eksplisit | Tidak dapat menyesuaikan penekanan atau jadwal | Q2, Q11 |
| "Global Opportunities" dalam tagline | Menyiratkan jangkauan ekspor yang tidak dibuktikan PRD | Pertahankan tagline sebagai brand line; jangan dielaborasi menjadi klaim (D6) |
| Beberapa rute (How It Works, Buyers, Suppliers, Partners, About, Contact) | Memecah halaman melemahkan demo kompetisi | Konsolidasikan (D1) |
 
### 3.3 Disposisi per bagian dari halaman Home PRD **[PRD §7.1.1]**
| Bagian asli | Disposisi |
|---|---|
| Navbar (dengan Login + "Join PanenBridge") | **Dipertahankan, disederhanakan.** Login dihapus (tanpa autentikasi). Hanya tautan anchor |
| Hero | **Dipertahankan, diposisikan ulang.** Headline ditulis ulang; tagline dipertahankan sebagai brand line |
| Problem | **Dipertahankan.** Dibingkai sebagai hipotesis, bukan fakta universal |
| Solution / Value Proposition | **Digabung** dengan Three Core Modules menjadi satu bagian "ekosistem" |
| Three Core Modules | **Dipertahankan** (digabung seperti di atas); tautan menuju pratinjau di halaman, bukan rute lain |
| How It Works | **Dipertahankan dan dipromosikan** menjadi walkthrough interaktif yang digerakkan skenario 2.000 kg |
| For Each Audience | **Dipertahankan** sebagai bagian bertab; menyerap `/buyers`, `/suppliers`, `/partners` |
| Example / Impact Illustration | **Digabung** ke walkthrough How It Works dan Product Preview; diberi label "Ilustratif / data demo" |
| Supported Commodities | **Disederhanakan** dan diturunkan prioritasnya (Should/Could) menunggu daftar nyata |
| Trust & Transparency | **Dipertahankan dan diperkuat**; dipindah lebih awal dari yang tersirat dalam PRD |
| FAQ | **Dipertahankan** (akordeon) |
| Final CTA | **Dipertahankan dan digabung** dengan formulir minat |
| Footer | **Dipertahankan**, minimal |
| `/about`, `/contact` | **Digabung**: pernyataan singkat "Mengapa PanenBridge" ada di area Solution/Trust; Contact menjadi formulir Final CTA |
| `/commodities` | **Diubah** menjadi strip ringkas di halaman |
| Login, Register, pemilihan peran, dasbor | **Dihapus** dari cakupan; hanya muncul sebagai mockup ilustratif yang tidak berfungsi |
 
---
 
## 4. Pemisahan cakupan landing page vs aplikasi penuh
 
### 4.1 A. Cakupan Landing Page — PROYEK SAAT INI
Pengenalan brand · positioning · proposisi nilai · pembingkaian masalah · penjelasan solusi · penjelasan modul · visualisasi alur kerja · segmentasi audiens · pembangunan kepercayaan · mockup produk ilustratif · CTA dan formulir minat · pengalaman responsif · perjalanan berorientasi pemasaran · FAQ · footer.
 
### 4.2 B. Aplikasi Penuh — MASA DEPAN (tidak dibangun, tidak disimulasikan sebagai fungsional)
| Kapabilitas | Ref PRD | Perlakuan di landing page |
|---|---|---|
| Autentikasi, registrasi, akses berbasis peran | §4, §7.2 | **Di luar cakupan.** Jangan tampilkan tombol login/register |
| Dasbor Buyer / Supplier / Provider / Admin | §7.3–7.6 | Hanya **panel mockup ilustratif** statis, diberi label |
| Pembuatan dan pengelolaan RFQ | §5.1, §7.3 | Dijelaskan dalam copy; paling banyak berupa gambar pratinjau formulir statis |
| Penawaran pemasok, terima/tolak | §5.2, §6.3 | Ditampilkan sebagai status dalam walkthrough, tidak dapat dioperasikan |
| Alur kerja operasional PanenPool dan perhitungan progres | §3.1, §5.3 | Demonstrasi visual dengan angka demo tetap |
| Manajemen inspeksi PanenProof | §3.2, §6.5 | Mockup tabel batch statis |
| Penawaran harga dan pemesanan PanenPartner | §3.3, §6.6 | Mockup kartu penyedia statis |
| Rating, ulasan, alur verifikasi, admin | §4.2, §6.7, §7.6 | Disebut sebagai prinsip desain di bagian Trust |
| Basis data, API, notifikasi, model keamanan | §10–§14 | Tidak berlaku |
| Payment gateway, logistik, peta, penilaian AI | §2.2, §16 P2 | Tidak disebut kecuali untuk menghindari kesan ketersediaan |
 
**Aturan representasi [PRD §0.1 #7]:** sebuah mockup tidak boleh pernah tampak seperti fitur yang berfungsi. Setiap mockup membawa tag persisten "Pratinjau ilustratif — data demo".
 
### 4.3 Keputusan routing (D1)
**Satu situs landing page satu halaman dengan navigasi anchor.**
Alasan: (a) tujuan kompetisi adalah narasi kohesif yang dapat di-scroll oleh presenter; (b) tim yang terdiri dari empat orang lebih diuntungkan oleh satu halaman terintegrasi daripada delapan; (c) tiga halaman audiens menjadi tipis tanpa registrasi di belakangnya; (d) setiap CTA bermuara pada satu formulir. **Tidak ada halaman pendukung** yang direkomendasikan. Halaman privasi/ketentuan adalah satu-satunya kandidat dan hanya jika formulir mengumpulkan data pribadi di produksi (Q12).
 
---
 
## 5. Analisis model bisnis
 
### 5.1 Kategori **[ANALYSIS]**
**Jaringan koordinasi sourcing pertanian** B2B (agregasi berbasis permintaan + catatan kualitas + direktori layanan). Bukan marketplace B2C, bukan penyedia logistik, bukan lembaga sertifikasi.
 
### 5.2 Pembeda dari marketplace pertanian konvensional **[ANALYSIS]**
| Marketplace konvensional | PanenBridge (sebagaimana didefinisikan dalam PRD) |
|---|---|
| Pemasok mendaftar, pembeli menelusuri | **Pembeli memposting permintaan terlebih dahulu**; pemasok merespons |
| Satu listing ↔ satu pembeli | **Banyak pemasok digabung** ke dalam satu permintaan |
| Stok ditampilkan sebagai ketersediaan | Memisahkan **committed / received / QC-passed** |
| Kualitas = rating atau foto | **Catatan tingkat batch** yang terikat pada spesifikasi mutu pembeli |
| Logistik/QC ada "di tempat lain" | **Penyedia layanan berada di dalam jaringan** |
| Reputasi mendorong kepercayaan | **Verifikasi dan rating dijaga tetap berbeda** |
 
### 5.3 Hubungan ekosistem
- **Pembeli** memulai permintaan dan mengambil keputusan.
- **Pemasok** beragregasi untuk memenuhi permintaan itu; volumenya dikomitmenkan hanya setelah penerimaan pembeli dan konfirmasi pemasok.
- **Penyedia layanan** memungkinkan pemenuhan dan verifikasi (menerima, menginspeksi, mengemas, menyimpan).
- Ketiga sisi saling memperkuat: lebih banyak pemasok membuat pooling layak; penyedia membuat kualitas terlihat; keterlihatan menarik pembeli.
 
### 5.4 Monetisasi **[VALIDATE]**
PRD tidak menetapkan pendapatan. *Hipotesis* yang masuk akal (bukan untuk halaman): biaya transaksi/koordinasi, biaya listing atau langganan penyedia, analitik premium. **Rekomendasi:** jauhkan monetisasi dari landing page; siapkan jawaban lisan untuk juri yang diberi label jelas sebagai hipotesis (Q7).
 
### 5.5 Mengapa ini menarik secara komersial **[ANALYSIS, HYP]**
Pembeli besar menghargai volume, konsistensi, dan ketertelusuran; pemasok kecil tidak dapat memenuhi volume secara individu; kapasitas layanan tersebar secara geografis. Lapisan koordinasi yang membuat pasokan gabungan terukur dan dapat diinspeksi menjawab celah yang masuk akal. Ini tetap merupakan hipotesis yang memerlukan validasi pelanggan (PRD §1.2).
 
---
 
## 6. Segmentasi audiens
 
Semua motivasi di bawah ini adalah **[ANALYSIS/HYP]** yang disimpulkan dari PRD; tidak ada yang merupakan temuan riset.
 
### 6.1 Pembeli (eksportir, importir, distributor, pengolah, grosir/institusional)
| Dimensi | Analisis |
|---|---|
| Karakteristik | Membutuhkan volume dan konsistensi; bertanggung jawab kepada pelanggan hilir |
| Kebutuhan utama | Menjangkau banyak pemasok untuk satu volume; mengetahui apa yang benar-benar tiba dan lolos |
| Titik masalah | Pasokan terfragmentasi; kualitas tidak jelas sampai terlambat; mencari mitra QC/hub/pengemasan |
| Motivasi | Mengurangi upaya sourcing dan kejutan kualitas; mempertahankan kendali atas keputusan |
| Hambatan | Kepercayaan pada pemasok yang belum dikenal; kekhawatiran akan lock-in platform; "apakah ini sudah nyata?" |
| Hasil yang diinginkan | Pandangan jelas tentang volume yang diamankan dan kualitas yang diverifikasi, per batch |
| Pesan kunci | "Posting satu permintaan. Gabungkan pasokan dari banyak pemasok. Lihat volume committed, received, dan QC-passed secara terpisah." |
| Manfaat relevan | PanenPool, PanenProof, PanenPartner, penerimaan yang dikendalikan pembeli |
| CTA | **"Join as a Buyer"** (memilih Buyer secara otomatis di formulir) |
 
### 6.2 Pemasok pertanian (petani, kelompok tani, koperasi, pemasok lokal)
| Dimensi | Analisis |
|---|---|
| Karakteristik | Volume lebih kecil; kematangan digital bervariasi; kemungkinan mobile-first **[VALIDATE]** |
| Kebutuhan utama | Menemukan pembeli dengan permintaan nyata; bergabung dengan pesanan yang lebih besar; memahami ketentuan dan proses |
| Titik masalah | Tidak dapat memenuhi volume besar sendirian; persyaratan pembeli tidak jelas; hasil kualitas yang buram |
| Motivasi | Mengakses pesanan yang lebih besar tanpa menanggung seluruh risiko volume |
| Hambatan | Kepercayaan rendah pada platform baru; literasi digital; takut penolakan/penalti; aturan komitmen tidak jelas |
| Hasil yang diinginkan | Permintaan yang jelas untuk direspons, peran yang jelas di dalamnya, dan hasil batch yang terlihat |
| Pesan kunci | "Berkontribusilah pada permintaan pembeli yang lebih besar — dan lihat bagaimana batch Anda diterima dan diinspeksi." |
| Manfaat relevan | Menemukan permintaan, mengajukan kontribusi (penawaran), melacak batch dan hasil QC, profil terverifikasi |
| CTA | **"Join as a Supplier"** |
| Aturan copy | Bahasa sederhana; tanpa jargon; hindari menjanjikan pesanan atau pendapatan |
 
### 6.3 Penyedia layanan (QC, hub pengumpulan, rumah pengemasan, lab, penyimpanan dingin, pascapanen)
| Dimensi | Analisis |
|---|---|
| Karakteristik | Perusahaan dengan kapasitas dan lokasi; menginginkan utilisasi |
| Kebutuhan utama | Dapat ditemukan oleh pembeli yang membutuhkan layanan; permintaan terstruktur |
| Titik masalah | Permintaan datang secara ad hoc; penawaran harga dan pelaporan dilakukan manual **[HYP]** |
| Motivasi | Klien baru; alur penawaran harga → pemesanan → laporan yang terorganisir |
| Hambatan | Takut perbandingan harga; kredibilitas platform; upaya onboarding |
| Hasil yang diinginkan | Permintaan relevan yang sesuai dengan jenis layanan, area, dan kapasitas mereka |
| Pesan kunci | "Temukan peluang untuk layanan yang Anda tawarkan — terima permintaan terstruktur, kirim penawaran harga, sampaikan laporan." |
| Manfaat relevan | Profil direktori, kotak masuk permintaan layanan, penawaran harga, pemesanan, unggah laporan; kualifikasi ditampilkan terpisah dari rating |
| CTA | **"Join as a Service Partner"** |
 
### 6.4 Pesan ekosistem terpadu
Tab audiens berbagi satu bingkai: **"Satu permintaan. Banyak pemasok. Batch terverifikasi. Mitra tepercaya."** Tab-tab tersebut berbeda dalam manfaat, kosakata, dan CTA, bukan dalam gaya visual.
 
---
 
## 7. Positioning produk
 
### 7.1 Pernyataan positioning **[ANALYSIS]**
> Bagi eksportir, importir, distributor, dan pengolah pangan yang membutuhkan volume pertanian yang tidak dapat dipenuhi oleh satu pemasok lokal saja, **PanenBridge** adalah jaringan penggabungan pasokan dan layanan B2B yang menggabungkan komitmen dari banyak pemasok ke dalam satu permintaan, mencatat kuantitas dan kualitas batch demi batch, dan menghubungkan pembeli dengan penyedia layanan pascapanen. Berbeda dari marketplace pertanian umum, PanenBridge dimulai dari permintaan pembeli dan menjaga **volume committed, received, dan QC-passed tetap terpisah**.
 
### 7.2 Pilar pendukung
1. **Sourcing kolektif** — gabungkan banyak pemasok ke dalam satu permintaan.
2. **Visibilitas tingkat batch** — asal, kuantitas, dan hasil inspeksi per batch.
3. **Jaringan layanan** — temukan dan pesan mitra yang dibutuhkan pemenuhan.
4. **Kendali pembeli** — pembeli yang memutuskan; tidak ada yang disetujui otomatis.
 
### 7.3 Keputusan tagline (D6)
"Connecting Local Harvests to Global Opportunities." **dipertahankan sebagai brand line** (di dekat navbar atau eyebrow hero dan footer) tetapi **tidak digunakan sebagai satu-satunya headline**: tagline ini emosional, dan "Global Opportunities" dapat terbaca sebagai janji akses ekspor. Headline sebagai gantinya menyatakan mekanisme yang konkret (bagian 10).
 
---
 
## 8. Proposisi nilai
 
| Audiens | Proposisi nilai (kredibel, tanpa jaminan hasil) |
|---|---|
| Pembeli | Jangkau lebih dari satu pemasok dan lihat volume gabungan, penerimaan, dan kualitas sebagai angka yang terpisah dan dapat diperiksa |
| Pemasok | Bergabunglah dengan permintaan pembeli yang lebih besar dengan kontribusi yang ditentukan, dan lihat bagaimana batch Anda diterima dan diinspeksi |
| Penyedia layanan | Dapat ditemukan untuk layanan Anda dan tangani permintaan, penawaran harga, pemesanan, dan laporan dalam satu alur |
| Ekosistem | Satu alur kerja yang terhubung, bukan percakapan, spreadsheet, dan chat yang terpisah **[HYP — redaksi tidak boleh mengklaim perilaku pengguna saat ini]** |
 
---
 
## 9. Strategi pemasaran
 
**Penekanan utama: pemasaran digital bisnis.** Halaman ini adalah aset persuasi untuk konsep B2B, bukan brosur.
 
### 9.1 Ringkasan strategi
- **Hierarki pesan:** Mekanisme (pool → prove → partner) → Manfaat per audiens → Kredibilitas melalui transparansi → Aksi.
- **Strategi bukti tanpa bukti:** *tunjukkan logikanya* (skenario demo), *tunjukkan pagar pengamannya* (penafian, verifikasi ≠ rating), *tunjukkan bentuk produknya* (mockup).
- **Nada:** profesional, sederhana, percaya diri tetapi tidak menjanjikan; kosakata B2B dengan padanan singkat.
- **Peran kanal halaman:** tujuan untuk pitch/demo dan untuk outreach ke tiga audiens (halaman itu sendiri tidak menjalankan kampanye).
 
### 9.2 Penanganan keberatan
| Keberatan yang mungkin muncul | Di mana/bagaimana ditangani |
|---|---|
| "Apakah ini sudah live? Siapa yang menggunakannya?" | Baris status yang jujur di bagian Trust dan FAQ ("konsep tahap awal; contoh bersifat ilustratif") — redaksi memerlukan konfirmasi Q9 |
| "Bagaimana saya tahu data kualitasnya nyata?" | Catatan batch terikat pada spesifikasi pembeli; inspektur/penyedia dicatat; apa yang **bukan** PanenProof (bagian Trust) |
| "Apakah PanenProof sertifikat ekspor?" | Tidak, secara eksplisit, di Trust dan FAQ |
| "Apakah pemasok benar-benar akan berkomitmen?" | Komitmen dihitung hanya setelah penerimaan pembeli + konfirmasi pemasok; ditampilkan dalam walkthrough |
| "Bisakah rating tinggi menyembunyikan penyedia yang buruk?" | Verifikasi dan kualifikasi terpisah dari rating; filter wajib sebelum pemeringkatan **[PRD §13.3]** |
| "Apakah saya kehilangan kendali?" | Pembeli adalah pengambil keputusan akhir |
| "Apakah ini marketplace konsumen?" | Redaksi B2B; tanpa keranjang/kartu harga; tanpa citra konsumen |
| "Berapa biayanya?" | Jawaban FAQ: harga belum ditentukan (Q7) — jangan mengarang |
 
---
 
## 10. Funnel konversi & strategi CTA
 
### 10.1 Funnel
**Awareness → Interest → Understanding → Trust → Action**
 
| Tahap | Pertanyaan pengguna | Bagian | Sinyal keberhasilan |
|---|---|---|---|
| Awareness | Apa ini? | Hero | Men-scroll melewati hero |
| Interest | Apakah ini masalah saya? | Problem | Melanjutkan ke solusi |
| Understanding | Bagaimana cara kerjanya, secara konkret? | Ecosystem (modul), walkthrough How It Works, Product Preview | Berinteraksi dengan walkthrough |
| Trust | Dapatkah saya memercayai ini? Apakah ini untuk saya? | Tab audiens, Trust & Transparency, Commodities, FAQ | Membuka FAQ / tab audiens |
| Action | Apa yang harus saya lakukan selanjutnya? | Final CTA + formulir (dan CTA nav yang sticky) | Pengiriman formulir |
 
### 10.2 Tujuan dan hierarki CTA (D3)
| Tingkat | Item |
|---|---|
| **Tujuan konversi utama** | Mengirim formulir minat "Join PanenBridge", dengan peran dipilih |
| **Tujuan sekunder** | Mencapai dan berinteraksi dengan walkthrough How It Works; membuka tab audiens; membaca FAQ |
| **CTA utama** | **"Join PanenBridge"** → `#join` (formulir). Di nav, hero, dan final CTA |
| **CTA sekunder** | **"See how it works"** → `#how-it-works` (gaya teks/ghost) |
| **Tersier (kontekstual audiens)** | "Join as a Buyer / Supplier / Service Partner" — tombol di dalam tab audiens yang melompat ke `#join` dengan peran terpilih |
 
**Penyimpangan dari PRD (tandai):** PRD mengusulkan "Explore How It Works" sebagai CTA hero utama. Kami merekomendasikan menukarnya, karena tujuan konversi proyek adalah minat berpartisipasi dan walkthrough dapat dijangkau dengan scroll dan lewat CTA sekunder. Perlu persetujuan (Q10).
 
### 10.3 Aturan
- Maksimum **satu tombol bergaya utama per viewport**.
- Label utama yang sama di mana-mana ("Join PanenBridge"); CTA peran kontekstual hanya di tab audiens.
- Tidak ada CTA yang boleh menyiratkan fungsionalitas yang tidak ada ("Log in", "Create RFQ", "Book now").
- Formulir singkat (lihat §13, S11) untuk mengurangi friksi.
 
### 10.4 Titik friksi dan mitigasinya
| Friksi | Mitigasi |
|---|---|
| Tidak jelas apa yang terjadi setelah submit | Copy konfirmasi menyatakan apa yang akan dilakukan tim (Q4 harus mendefinisikan) |
| Terlalu banyak kolom | 5 kolom + pesan opsional |
| Kebingungan peran | Peran adalah pemilih 3 opsi dengan deskripsi satu baris |
| Jangkauan CTA di mobile | CTA mobile yang sticky/menonjol |
| Keraguan atas keaslian | Label demo + pernyataan kejujuran di dekat formulir |
 
---
 
## 11. Strategi kepercayaan (tanpa bukti rekaan)
 
| Elemen kepercayaan | Dasar | Penempatan |
|---|---|---|
| Pelabelan demo/contoh di mana-mana | PRD §0.1 #10 | Walkthrough, mockup, angka |
| "PanenProof bukan sertifikat ekspor" | PRD §0.2, §7.3.7 | Bagian Trust, FAQ, di dekat mockup PanenProof |
| Verifikasi ≠ rating; kualifikasi terpisah | PRD §4.2 | Bagian Trust |
| Catatan tingkat batch (asal, inspektur, snapshot standar) | PRD §3.2 | Product Preview |
| Keputusan yang dikendalikan pembeli | PRD §0.2 | Tab audiens, Trust |
| Komitmen hanya setelah penerimaan + konfirmasi | PRD §5.2 | Walkthrough |
| Status yang jujur ("tahap awal, contoh ilustratif") | Q9 | Trust, FAQ, catatan footer |
 
**Dilarang:** logo pelanggan, testimoni, "dipercaya oleh", lencana mitra, klaim pemerintah/ISO/ekspor, statistik pendapatan/dampak, "dijamin", "tersertifikasi", "pemasok terverifikasi" sebagai fakta saat ini (katakan "verifikasi profil dirancang sebagai status terpisah").
 
---
 
## 12. Strategi copywriting
 
**Bahasa (D2): Inggris sebagai utama**, karena tagline, nama modul, CTA PRD, dan tujuan demo (Singapura) berbahasa Inggris dan pembingkaian ekspor B2B bersifat internasional. Padanan bahasa Indonesia digunakan secukupnya (mis., "RFQ — Request for Quotation / permintaan pasokan"). i18n dwibahasa penuh adalah P2. Perlu persetujuan (Q1); jika bahasa Indonesia dipilih, seluruh copy di bawah diturunkan ulang dari satu putaran terjemahan yang dimiliki WS-A.
 
**Aturan suara:** kata kerja aktif; kata benda konkret (request, batch, kg, provider); tanpa superlatif; tanpa kata kerja jaminan; manfaat sebelum fitur; satu ide per kalimat.
 
### 12.1 Copy inti yang direkomendasikan
 
**Hero**
- Eyebrow (brand line): *Connecting Local Harvests to Global Opportunities.*
- **H1:** *Pool supply from many local suppliers. See quality batch by batch.*
- **Subheadline:** *PanenBridge is a B2B network that helps buyers combine commitments from multiple suppliers, track what was received and what passed quality checks, and find post-harvest service partners — in one workflow.*
- CTA utama: **Join PanenBridge** · Sekunder: **See how it works**
- Microcopy di bawah CTA: *For buyers, agricultural suppliers and service providers.*
- Alasan: menyebut mekanisme dan pembeda dalam satu baris; menghindari janji ekspor. Audiens: Pembeli lebih dulu, semua peran kedua. Respons yang dimaksud: "Ini alat sourcing B2B; saya ingin melihat caranya."
 
**Bagian Problem**
- Heading: *Sourcing agricultural volume is harder than it looks.*
- Intro (pembingkaian hipotesis): *These are the challenges PanenBridge is designed around.*
- Kartu: **Supply is fragmented** — *One local supplier often can't fill a large order alone.* · **Quality is hard to trace** — *Buyers need to know where each batch came from and how it was inspected.* · **Services are hard to reach** — *Collection, inspection, packing and storage need the right partner in the right place.*
 
**Ecosystem (solusi + modul)**
- Heading: *One connected workflow, three modules.*
- Lead: *Each module answers one question every buyer asks.*
- **PanenPool — Who supplies the demand?** *Turn one buyer request into a pool that several suppliers contribute to, with commitments counted only once confirmed.*
- **PanenProof — Can the supply meet the standard?** *Record each batch's origin, received quantity and inspection result against the buyer's quality specification.*
- **PanenPartner — Who helps fulfil the demand?** *Find QC, collection hub, packing and other post-harvest partners, request quotations and track bookings.*
- Baris penghubung: *Pool → Prove → Partner: the output of each step feeds the next.*
 
**How It Works**
- Heading: *From one request to inspected supply.*
- Subhead: *Step through an illustrative example: 2,000 kg of red chili for Singapore. Sample data, not live results.*
- Langkah: 1 **Buyer posts a request** · 2 **Suppliers contribute** · 3 **Services support fulfilment** · 4 **Batches are inspected** · 5 **Buyer reviews results**.
- Keterangan metrik: *Committed, received and QC-passed are tracked separately — one does not imply the others.*
 
**Tab audiens** (heading: *Built for each side of the supply chain.*)
- Buyer: *Source beyond a single supplier — and stay in control.* 
- Supplier: *Contribute to larger requests with a clear role and clear results.*
- Service Partner: *Be found for the services you offer.*
 
**Bagian Trust** — heading: *Designed for transparency, not hype.*
- *Illustrative examples are labelled as demo data.* 
- *PanenProof records are operational inspection records. They are not export certificates or phytosanitary certification.* 
- *Verification status and ratings are separate. A high rating never replaces verification.* 
- *Buyers make the final decision on suppliers and service providers.*
 
**Final CTA** — heading: *Tell us how you'd like to take part.* · Isi: *Share your role and what you work with. We'll get back to you about next steps.* (**janji tindak lanjut memerlukan Q4**) · Tombol: **Join PanenBridge**.
 
**Pustaka microcopy:** label formulir, sukses *"Thanks — your interest has been recorded."* (hanya jika benar-benar tercatat; jika tidak *"Demo mode: your message was not sent."*), pesan kesalahan, tag demo *"Illustrative preview — demo data"*.
 
### 12.2 Set FAQ (direkomendasikan)
| Q | A (ringkasan; teks lengkap disusun oleh WS-A) |
|---|---|
| What is PanenBridge? | Jaringan B2B untuk menggabungkan pasokan, mencatat kualitas batch, dan menemukan layanan pascapanen |
| Who is it for? | Pembeli, pemasok pertanian, penyedia layanan |
| Is PanenBridge a marketplace? | Bukan marketplace konsumen; dimulai dari permintaan pembeli, bukan katalog produk |
| What is PanenPool? | …kontribusi gabungan terhadap satu permintaan; komitmen dihitung setelah penerimaan pembeli + konfirmasi pemasok |
| What does "committed vs received vs QC-passed" mean? | Tiga angka terpisah, dengan ilustrasi 2.000 kg |
| Is PanenProof an export certificate? | Tidak. Hanya catatan inspeksi operasional |
| Does a high rating mean a provider is accredited? | Tidak; verifikasi dan kualifikasi terpisah dari rating |
| Is the platform live? Does it cost anything? | Status dan harga sesuai Q7/Q9; sampai ditentukan: "This page presents the concept; examples are illustrative" |
| How do I get involved? | Gunakan formulir |
 
---
 
## 13. Arsitektur informasi landing page yang direkomendasikan
 
Urutan disusun menurut funnel konversi, **bukan** urutan PRD. ID bagian S01–S12 digunakan dalam `planning.md`.
 
```
S01 Navbar            (sticky)
S02 Hero
S03 Problem
S04 Ecosystem         (solusi + tiga modul)
S05 How It Works      (walkthrough interaktif 2.000 kg)
S06 Product Preview   (mockup dasbor ilustratif)
S07 Audiences         (bertab: Buyers / Suppliers / Service Partners)
S08 Trust & Transparency
S09 Commodities       (strip ringkas)
S10 FAQ
S11 Final CTA + formulir Join
S12 Footer
```
 
**Mengapa urutan ini:** masalah singkat dan cepat (interest) → modul memberi kosakata (understanding) → walkthrough *membuktikan mekanismenya* → pratinjau menunjukkan bentuk produk → audiens mempersonalisasi → trust menghilangkan keraguan → komoditas dan FAQ menangani pertanyaan sisa → aksi. Trust berada sebelum FAQ sehingga keberatan dijawab lebih dulu di halaman, bukan hanya saat diminta.
 
### 13.1 Spesifikasi bagian (ringkasan)
 
| ID | Bagian | Tujuan | Audiens | Tujuan pemasaran | Pesan utama | Pola UI | CTA | Aset yang diperlukan | Prioritas |
|---|---|---|---|---|---|---|---|---|---|
| S01 | Navbar | Orientasi, CTA persisten | Semua | Mengurangi friksi | Brand + anchor + Join | Bar sticky; menu mobile (disclosure) | **Join PanenBridge** | Logo (Q6) | **Must** |
| S02 | Hero | Menyatakan proposisi | Semua, Pembeli dulu | Awareness → Interest | Gabungkan pasokan, lihat kualitas batch demi batch | Dua kolom: copy + visual produk | Utama + sekunder | Visual hero: foto pertanian atau panel mockup tersusun | **Must** |
| S03 | Problem | Menciptakan relevansi | Semua | Interest | Tiga tantangan sourcing (hipotesis) | 3 kartu fitur | Tidak ada | 3 ikon | **Must** |
| S04 | Ecosystem | Menjelaskan modul sebagai satu sistem | Semua | Understanding | Pool → Prove → Partner | 3 kartu modul + konektor | Tautan teks ke S05 | Ikon modul, grafik konektor | **Must** |
| S05 | How It Works | Membuktikan mekanisme | Pembeli, juri | Understanding | Committed ≠ received ≠ QC-passed | Stepper + panel metrik (5 status) | Sekunder: Join | Set data demo (pusat) | **Must** |
| S06 | Product Preview | Menunjukkan bentuk produk | Pembeli, Penyedia | Understanding/Trust | Seperti apa tampilan layarnya | Bingkai mockup bertab (Pool, Proof, Partner) dengan tag demo | Tidak ada | 3 mockup yang didesain | **Should** |
| S07 | Audiences | Mempersonalisasi manfaat | Masing-masing | Trust → Action | Nilai khusus peran | Tab dengan manfaat + CTA peran | **Join as {role}** | Ikon per peran | **Must** |
| S08 | Trust & Transparency | Menghilangkan keraguan dengan jujur | Semua | Trust | Transparan sejak desain | Kartu prinsip + panel perbandingan "apa itu / bukan" PanenProof | Tidak ada | Ikon | **Must** |
| S09 | Commodities | Menunjukkan cakupan | Pembeli, Pemasok | Trust | Fokus awal cabai merah; lebih banyak direncanakan (Q5) | Strip tag/kartu ringkas | Tidak ada | Gambar (berlisensi) | **Could** |
| S10 | FAQ | Menyelesaikan keberatan | Semua | Trust | Jawaban lugas | Akordeon (buka tunggal/ganda) | Tautan ke formulir | Copy | **Must** |
| S11 | Final CTA + Join | Mengonversi | Semua | Action | Ceritakan bagaimana Anda ingin berpartisipasi | Banner CTA + formulir singkat | **Join PanenBridge** | Logika formulir | **Must** |
| S12 | Footer | Menutup, navigasi, legal | Semua | Kredibilitas | Brand, anchor, kontak | Footer sederhana | — | Kontak (Q3) | **Must** |
 
### 13.2 Persyaratan konten per bagian (detail kunci)
- **Visual hero S02:** pilihan utama = panel produk tersusun (mockup PoolProgress dengan tag demo) daripada foto pertanian; foto mendukung, tidak pernah menggantikan informasi (PRD §9.4). Lisensi foto: Q7.
- **Status walkthrough S05 (semua data demo tetap):**
 
| Langkah | Committed | Received | QC-Passed | Detail yang terlihat |
|---|---|---|---|---|
| 1 Buyer posts request | 0 kg | 0 kg | 0 kg | Red Chili · Target 2.000 kg · Tujuan Singapura · layanan: QC, hub pengumpulan, pengemasan (ilustratif) |
| 2 Suppliers contribute | 2.000 kg *(setelah penerimaan pembeli + konfirmasi pemasok)* | 0 kg | 0 kg | Penawaran 500 / 700 / 800 kg (A/B/C); penawaran tertunda tidak dihitung |
| 3 Services support fulfilment | 2.000 kg | 2.000 kg | 0 kg | Batch diterima di hub pengumpulan; penyedia dipilih oleh pembeli |
| 4 Batches are inspected | 2.000 kg | 2.000 kg | 1.820 kg | Ditolak 180 kg; tingkat kelulusan 91% |
| 5 Buyer reviews results | 2.000 kg | 2.000 kg | 1.820 kg | Tabel per batch; **kekurangan 180 kg terhadap target; pembeli dapat membuka kembali penerimaan** |
 
  *Selalu tiga bilah/metrik terpisah. Jangan pernah satu bilah gabungan.*
- **S06 Product Preview:** (1) panel progres PanenPool (tiga bilah terpisah + tabel kontribusi), (2) tabel batch PanenProof (Batch / Supplier / Received / Passed / Rejected / badge Result) + penafian, (3) kartu penyedia PanenPartner (jenis layanan, cakupan, kapasitas, label status verifikasi, **tanpa rating nyata**). Semuanya "Illustrative preview — demo data".
- **S08:** menyertakan panel **Is / Is not** untuk PanenProof.
- **S09:** hanya komoditas yang dikonfirmasi tim; sampai saat itu, cabai merah sebagai "fokus awal" (Q5). Tanpa harga, tanpa stok, tanpa ketersediaan.
- **Kolom formulir S11:** Name · Organisation · Work email · Role (Buyer / Supplier / Service Partner) · What do you work with? (komoditas atau layanan) · Message (opsional). Validasi + status sukses/galat; penanganan sesuai Q4.
 
---
 
## 14. Strategi komunikasi PanenPool, PanenProof, PanenPartner
 
| | **PanenPool** | **PanenProof** | **PanenPartner** |
|---|---|---|---|
| Pertanyaan | Siapa yang memasok permintaan? | Dapatkah pasokan memenuhi standar? | Siapa yang membantu memenuhi permintaan? |
| Masalah bisnis | Fragmentasi pasokan | Celah kualitas dan ketertelusuran | Layanan pascapanen yang sulit dijangkau |
| Fungsi inti | Menggabungkan kontribusi multi-pemasok terhadap satu permintaan pembeli | Mencatat asal, kuantitas diterima, inspeksi per batch | Direktori, penawaran harga, pemesanan, laporan |
| Manfaat pengguna | Pembeli: menjangkau lebih dari satu pemasok. Pemasok: berkontribusi sebagian | Pembeli: melihat kualitas per batch. Pemasok: melihat hasilnya | Pembeli: menemukan mitra. Penyedia: ditemukan |
| Nilai bisnis | Kelayakan volume | Visibilitas dan akuntabilitas | Kapasitas pemenuhan |
| Visual | Tiga bilah progres terpisah + tabel kontribusi | Tabel batch dengan badge hasil + chip penafian | Kartu penyedia dengan tag jenis layanan |
| Copy | "Turn one buyer request into a pool…" | "Record each batch against the buyer's standard." | "Find partners, request quotations, track bookings." |
| Kaitan dengan yang lain | Menghasilkan batch yang diinspeksi PanenProof | Menginformasikan apakah pool perlu dibuka kembali; menginformasikan pilihan penyedia | Penyedia melakukan penerimaan, inspeksi, pengemasan untuk pool |
 
**Aturan integrasi:** modul disajikan sebagai rantai kiri-ke-kanan dengan panah (S04) dan sebagai tiga tab dari skenario demo yang sama (S06). Set data cabai merah 2.000 kg adalah sumber tunggal untuk keduanya.
 
**Pelabelan wajib:** "Demo data" pada setiap angka; PanenProof adalah "not an export certificate or phytosanitary certification"; committed/received/QC-passed selalu dipisahkan.
 
---
 
## 15. Definisi MVP landing page
 
**Definisi:** situs pemasaran satu halaman, responsif, static-first dengan narasi persuasif, satu walkthrough interaktif yang digerakkan data mock pusat, mockup ilustratif, FAQ, dan formulir minat berbasis peran. **Tanpa autentikasi, dasbor, logika bisnis backend, atau basis data.**
 
### 15.1 Apa yang benar-benar harus berfungsi
- Navigasi anchor + navbar sticky + menu mobile.
- Semua CTA men-scroll ke target yang benar (dan memilih peran sebelumnya jika dirancang demikian).
- Stepper walkthrough mengubah metrik dan detail yang ditampilkan.
- Tab audiens, akordeon FAQ.
- Formulir: validasi sisi klien, status galat/sukses, pemilihan peran awal; pengiriman sesuai Q4 (penangkapan **nyata** hanya jika endpoint yang disetujui ada; jika tidak, diberi label demo dengan jelas).
- Aksesibilitas keyboard dan fokus yang terlihat.
 
### 15.2 Apa yang boleh tetap berupa ilustrasi
Mockup produk (statis), angka demo (konstanta tetap), kartu penyedia, tabel batch, kartu komoditas, visual "dasbor" apa pun.
 
### 15.3 Matriks prioritas fitur
 
| Fitur | Deskripsi | Prioritas | Alasan | Cakupan implementasi |
|---|---|---|---|---|
| Navigasi responsif | Nav sticky, anchor, menu mobile | **P0** | Kegunaan inti | Interaktif, nyata |
| Hero + CTA | Headline, subhead, dua CTA, visual | **P0** | Kesan pertama, konversi | Statis + anchor |
| Navigasi anchor/scroll | Smooth scroll, penyorotan bagian aktif | **P0** | Arsitektur satu halaman | Nyata; aman untuk reduced-motion |
| Bagian Problem | 3 kartu | **P0** | Relevansi | Statis |
| Kartu modul (S04) | 3 kartu + konektor | **P0** | Konsep inti | Statis |
| Alur kerja interaktif (S05) | Stepper 5 langkah + panel metrik | **P0** | Demo pembeda terkuat | State frontend saja, data mock |
| Bagian khusus audiens (S07) | Tab + CTA peran | **P0** | Segmentasi | State frontend |
| Bagian Trust (S08) | Prinsip + Is/Is-not | **P0** | Kredibilitas | Statis |
| Akordeon FAQ | Disclosure yang aksesibel | **P0** | Penanganan keberatan | State frontend |
| Formulir Join | Tervalidasi, berbasis peran | **P0** | Konversi utama | Validasi nyata; pengiriman sesuai Q4 |
| Footer | Nav, kontak, hak cipta | **P0** | Kelengkapan | Statis |
| Pratinjau dasbor ilustratif (S06) | 3 bingkai mockup | **P1** | Bentuk produk, efek wow | Panel didesain statis |
| Strip komoditas (S09) | Kartu ringkas | **P1** | Kejelasan cakupan | Statis; daftar menunggu Q5 |
| Animasi scroll-reveal halus | Fade/slide saat masuk | **P1** | Kerapian | CSS/IntersectionObserver; menghormati `prefers-reduced-motion` |
| Penyorotan nav bagian aktif | Scrollspy | **P1** | Orientasi | JS ringan |
| Transisi metrik beranimasi | Easing angka/bilah di S05 | **P1** | Kejelasan | CSS |
| Toggle dwibahasa (ID/EN) | Pengalih bahasa | **P2** | Jangkauan | Masa depan; perlu i18n |
| Analitik (menghormati privasi) | Pelacakan CTA/formulir dasar | **P2** | Pengukuran | Perlu keputusan persetujuan/kebijakan |
| Halaman About / tambahan khusus | Rute terpisah | **P2** | Tidak diperlukan | Masa depan |
| Pencarian | Pencarian situs/komoditas | **Di luar cakupan** | Volume konten tidak ada | — |
| Autentikasi, registrasi, login | | **Di luar cakupan** | Aplikasi penuh | — |
| Dasbor (fungsional) | | **Di luar cakupan** | Aplikasi penuh | Hanya mockup |
| Logika RFQ / penawaran / batch / pemesanan | | **Di luar cakupan** | Aplikasi penuh | — |
| Backend nyata, basis data, admin | | **Di luar cakupan** | Aplikasi penuh | — |
| Pembayaran, peta, logistik, penilaian AI | | **Di luar cakupan** | PRD §2.2 | — |
 
---
 
## 16. Rekomendasi UI/UX
 
Titik awal: PRD §9 (profesional, tepercaya, segar, modern, aksesibel, B2B). Spesifikasi lengkap di `planning.md` §5–§6; sorotan:
 
1. **Hierarki:** satu H1; setiap bagian = eyebrow + H2 + lead 1–2 baris + konten; satu aksi utama per viewport.
2. **Bahasa visual:** palet hijau/netral yang tenang, whitespace lega, satu gaya kartu, border tipis, bayangan minimal; tanpa pola marketplace konsumen (tanpa keranjang, label harga, baris bintang).
3. **Penyempurnaan aksesibilitas warna (verifikasi dengan pemeriksa kontras):**
   - `#166534` pada putih ≈ 7:1 → aman untuk teks/CTA.
   - `#16A34A` pada putih ≈ 3,3:1 → **tidak aman untuk teks ukuran isi**; gunakan untuk ikon, isian dengan teks gelap, elemen besar, atau aksen sukses dengan label teks/ikon.
   - `#64748B` pada `#F8FAF7` ≈ 4,5:1 → borderline; pertahankan untuk teks sekunder ≥14px saja; pertimbangkan warna muted yang sedikit lebih gelap untuk teks kecil.
   - `#F59E0B` berkontras rendah dengan putih; gunakan sebagai isian dengan teks gelap dan ikon, jangan pernah sebagai teks pada putih.
   - Status tidak pernah disampaikan hanya lewat warna (PRD §9.6).
4. **Tipografi:** maksimum dua keluarga (PRD §9.3). Direkomendasikan: sans humanis untuk heading + sans netral untuk isi; pilihan akhir pada fase desain.
5. **Responsif:** lebar uji wajib 360–390 / 768 / 1280–1440 (PRD §9.5); tabel menjadi kartu atau di-scroll dalam kontainernya sendiri; tanpa overflow horizontal halaman.
6. **Aksesibilitas:** landmark semantik, skip link, input berlabel dengan galat inline, tab/akordeon/menu yang dapat dioperasikan keyboard, teks alt pada gambar informatif, dukungan reduced-motion.
7. **Arah gambar (PRD §9.4):** citra nyata pertanian, pengumpulan, pengemasan, dan QC; tanpa stok yang tidak relevan; placeholder konsisten jika gambar berlisensi belum siap; gambar tidak pernah membawa informasi kunci.
8. **Pelabelan demo:** satu komponen tag "Illustrative preview — demo data" yang dapat digunakan ulang pada setiap mockup/angka.
 
---
 
## 17. Dimensi evaluasi (ringkasan)
 
Daftar periksa lengkap ada di `planning.md` §17–§18. Dimensi: **Bisnis** (model jelas, pembeda, kepercayaan yang kredibel) · **Pemasaran** (positioning, copy, funnel, CTA, friksi) · **UI/UX** (hierarki, konsistensi, responsivitas, aksesibilitas) · **Produk** (representasi akurat, hubungan antarmodul, tanpa fungsionalitas yang menyesatkan) · **Engineering** (arsitektur yang dapat digunakan ulang, kemudahan pemeliharaan, kepemilikan, kriteria yang dapat diuji).
 
---
 
## 18. Risiko, asumsi, dan pertanyaan yang belum terselesaikan
 
### 18.1 Keputusan yang dibuat (default yang direkomendasikan, menunggu persetujuan)
| ID | Keputusan | Alasan |
|---|---|---|
| D1 | Landing page tunggal dengan navigasi anchor; tanpa subhalaman | §4.3 |
| D2 | Inggris sebagai utama; padanan bahasa Indonesia; i18n kemudian | §12 |
| D3 | Konversi utama = formulir minat "Join PanenBridge" berbasis peran; label CTA utama tetap | §10 |
| D4 | Tanpa UI Login/Register/autentikasi | Tidak ada autentikasi dalam cakupan |
| D5 | Dasbor hanya muncul sebagai mockup statis yang diberi tag | §4.2 |
| D6 | Tagline dipertahankan sebagai brand line, bukan headline | §7.3 |
| D7 | Walkthrough + mockup selalu menampilkan tiga metrik terpisah dari satu set data demo pusat | §13.2 |
| D8 | Tanpa statistik, logo, testimoni, mitra, sertifikasi rekaan | §11 |
| D9 | Komoditas dibatasi pada yang dikonfirmasi tim; cabai merah sebagai fokus default | Q5 |
| D10 | Tanpa backend; formulir nyata hanya jika ada endpoint tanpa-backend yang disetujui, jika tidak diberi label demo | Q4 |
| D11 | Rating/verifikasi hanya disebut sebagai prinsip desain | PRD §4.2 |
| D12 | Nama pihak demo default generik "Supplier A/B/C" (nama fiktif PRD opsional, diberi label) | Menghindari kesan pelanggan nyata |
 
### 18.2 Risiko
| Risiko | Dampak | Mitigasi |
|---|---|---|
| Halaman terbaca seperti brosur pertanian generik | Kasus bisnis lemah | Dahulukan mekanisme; walkthrough sebagai pusat |
| Mockup disangka produk live | Klaim menyesatkan | Tag demo persisten; tanpa tombol yang tampak berfungsi di dalam mockup |
| Menyiratkan ekspor/sertifikasi | Risiko kredibilitas/hukum | Penafian; tanpa bahasa sertifikasi |
| Implementasi tidak konsisten di antara 4 orang | Penyimpangan visual/copy | Satu file token, spesifikasi komponen, file konten, matriks kepemilikan |
| Animasi berlebihan | Gangguan, performa | Anggaran animasi; reduced-motion |
| Formulir menjanjikan tindak lanjut tanpa pemilik | Kerusakan kepercayaan | Q4 harus diselesaikan sebelum peluncuran |
| Lisensi gambar | Hukum | Q7 |
| Juri kompetisi menanyakan model pendapatan | Tanya-jawab lemah | Siapkan jawaban hipotesis di luar halaman |
 
### 18.3 Asumsi
A1 Tidak ada repositori yang diasumsikan sampai diaudit. A2 Tidak ada tenggat yang diketahui; peta jalan diurutkan berdasarkan upaya, bukan tanggal. A3 Audiens adalah juri kompetisi ditambah calon peserta B2B. A4 Mockup didesain oleh tim (tidak ada tangkapan layar nyata). A5 Hosting bersifat statis.
 
### 18.4 Pertanyaan yang belum terselesaikan (memerlukan masukan manusia)
| ID | Pertanyaan | Default yang direkomendasikan |
|---|---|---|
| Q1 | Bahasa utama: Inggris atau Indonesia? | Inggris + padanan bahasa Indonesia |
| Q2 | Tanggal kompetisi, format (demo langsung / deck / keduanya), batas waktu? | Rencanakan scroll-through 3–5 menit |
| Q3 | Email kontak, tautan sosial, nama badan hukum? | Placeholder diberi tanda; tanpa kontak palsu |
| Q4 | Ke mana data formulir pergi? Siapa yang menindaklanjuti? | Layanan formulir tanpa-backend yang disetujui; jika tidak, diberi label demo |
| Q5 | Komoditas apa saja selain cabai merah? | Hanya cabai merah sampai dikonfirmasi |
| Q6 | Apakah ada logo / identitas brand? | Wordmark dalam token jika tidak ada |
| Q7 | Model pendapatan / pernyataan harga; lisensi gambar? | Jangan ditampilkan; FAQ menyatakan "belum ditentukan" |
| Q8 | Apakah ada repositori / stack? | Audit terlebih dahulu (prompt Fase 0) |
| Q9 | Redaksi status yang jujur ("konsep tahap awal"/"siap pilot")? | "Konsep tahap awal; contoh bersifat ilustratif" |
| Q10 | Setujui menukar CTA hero (Join utama, How it works sekunder)? | Ya |
| Q11 | Kriteria/tema penjurian kompetisi? | Beri bobot pada kejelasan bisnis dan kredibilitas demo |
| Q12 | Tautan privasi/ketentuan diperlukan? | Placeholder footer + catatan privasi singkat jika formulir mengumpulkan data |
| Q13 | Apakah demo aplikasi penuh terpisah akan menyertai halaman? | Landing page berdiri sendiri |
| Q14 | Target hosting/deployment? | Host statis |
 
---
 
## 19. Rekomendasi cakupan akhir
 
**Bangun:** satu situs satu halaman yang responsif, bagian S01–S12, Inggris sebagai utama, satu set data demo pusat, satu walkthrough interaktif, tiga mockup ilustratif, akordeon FAQ, formulir minat berbasis peran, satu sumber design-token, satu sumber konten.
 
**Jangan bangun:** autentikasi, dasbor, logika RFQ/penawaran/pemesanan, basis data, admin, pembayaran, peta, pencarian, rute multi-halaman, bukti rekaan.
 
**P0 (wajib untuk kompetisi):** S01, S02, S03, S04, S05, S07, S08, S10, S11, S12 — dengan tata letak responsif, dasar aksesibilitas, dan CTA/validasi formulir yang berfungsi.
**P1 (jika waktu memungkinkan):** mockup S06 (sangat direkomendasikan, peringkat pertama di antara P1), S09, scroll reveal, scrollspy, animasi metrik.
**P2:** toggle dwibahasa, analitik, halaman tambahan.
 
**Langkah berikutnya:** tinjauan dan persetujuan manusia atas D1–D12, jawaban (atau default yang diterima) untuk Q1–Q14, lalu mulai Fase 1 dan pembekuan token Fase 3 secara paralel (lihat `planning.md` §11).
 
### 19.1 Tinjauan konsistensi yang dilakukan
- Landing page vs aplikasi penuh: dipisahkan di §4 dan §15 ✔
- Pemasaran digital bisnis sebagai penekanan utama: §9–§12 ✔
- Copy khusus audiens: §6, §12, S07 ✔
- Koherensi funnel: §10 memetakan setiap bagian ke satu tahap ✔
- Realisme MVP: daftar P0 hanya menggunakan pekerjaan statis/state-frontend ✔
- Klaim dikualifikasi: daftar terlarang §11; label demo ✔
- `planning.md` mengikuti D1–D12 dan penomoran S01–S12 ✔
 
