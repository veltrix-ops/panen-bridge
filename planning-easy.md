# PanenBridge Landing Page — Rencana Kerja Versi Mudah

> Ringkasan dari `analysis.md` dan `planning.md`, ditulis supaya cepat dipahami.
> Kalau ada beda dengan dokumen lengkap, **dokumen lengkap yang menang**.
> Istilah seperti D1–D12 (keputusan) dan Q1–Q14 (pertanyaan terbuka) merujuk ke dokumen lengkap.

---

## 1. Kita sebenarnya membangun apa?

**Satu halaman web (landing page)** untuk presentasi kompetisi. Bukan aplikasi lengkap.

- Tidak ada login, dasbor, database, atau backend.
- Halaman berisi **12 bagian** (S01–S12) yang di-scroll dari atas ke bawah.
- Tujuan halaman: meyakinkan **pembeli, pemasok, dan penyedia layanan** untuk klik **"Join PanenBridge"** dan mengisi formulir minat.
- Bagian andalan: **walkthrough interaktif 2.000 kg cabai merah** yang menunjukkan bahwa *Committed ≠ Received ≠ QC-Passed* (tiga angka yang tidak boleh digabung).

**Tiga aturan yang tidak boleh dilanggar siapa pun:**
1. Jangan mengarang bukti (tanpa statistik, pelanggan, logo, testimoni, sertifikasi).
2. Semua angka contoh wajib diberi label **"Demo data"**.
3. PanenProof **bukan** sertifikat ekspor. Tiga angka kuantitas jangan pernah digabung jadi satu bar.

---

## 2. Jawaban singkat: bergilir atau bersamaan?

**Keduanya. Modelnya campuran (hybrid):**

- **Awal: bareng berempat** (rapat singkat untuk kunci keputusan).
- **Tengah: sebagian besar paralel.** Empat orang kerja di waktu yang sama, tapi masing-masing di "jalurnya" sendiri.
- **Ada beberapa titik temu (gerbang)** di mana pekerjaan satu orang harus selesai dulu sebelum orang lain bisa lanjut. Di titik itu terjadi "estafet".
- **Akhir: bareng lagi** untuk uji dan latihan presentasi.

Kenapa tidak estafet murni (A → B → C → D)? Karena D baru mulai setelah C selesai, C baru mulai setelah B selesai, dan seterusnya, sehingga tiga orang menganggur di setiap saat. Terlalu lambat.

Kenapa tidak paralel penuh tanpa aturan? Karena C tidak bisa membangun tampilan kalau B belum menentukan warna dan ukuran, dan tidak bisa menulis teks kalau A belum menulis copy. Hasilnya saling tabrak.

**Solusinya:** bagi pekerjaan berdasarkan **"siapa memiliki file apa"**, lalu tetapkan **beberapa gerbang** sebagai titik tunggu.

---

## 3. Empat peran (jalur kerja)

| Anggota | Peran | Pegang apa | Kata kuncinya |
|---|---|---|---|
| **A** | Konten & Strategi | Semua teks (copy), FAQ, data demo, cek klaim, bahan presentasi | "Apa yang dikatakan halaman" |
| **B** | Desain | Warna/font/spasi (token), spesifikasi komponen, mockup, ikon & gambar | "Seperti apa tampilannya" |
| **C** | Pembangun Halaman | Setup proyek, komponen dasar, 12 bagian dalam versi statis | "Menyusun halamannya" |
| **D** | Interaksi, QA & Integrasi | Hal yang bisa diklik (stepper, tab, FAQ, menu, formulir), tes, merge akhir | "Membuatnya hidup & memastikan tidak rusak" |

> Siapa mengisi peran apa ditentukan koordinator. Kalau tim kekurangan tenaga, satu orang boleh memegang lebih dari satu peran.

---

## 4. Rundown proyek (urutan kerja)

Belum ada tenggat resmi, jadi rundown dibuat dalam **tahap**, bukan tanggal. Isi kolom "Perkiraan porsi waktu" setelah tenggat diketahui.

| Tahap | Nama | Perkiraan porsi waktu | Cara kerja |
|---|---|---|---|
| 0 | Sepakat bersama | ± 5% | **Berempat bareng** |
| 1 | Fondasi | ± 15% | **Paralel**, tiap orang jalur sendiri |
| 2 | Bangun kerangka | ± 25% | **Paralel + estafet ringan** (C menunggu B dan A) |
| 3 | Gabung & cek kerangka | ± 5% | **Berempat bareng** (checkpoint) |
| 4 | Hidupkan halaman | ± 30% | **Paralel**, D memimpin |
| 5 | Uji & siap presentasi | ± 20% | **Berempat bareng** |

*(Porsi waktu hanya perkiraan awal, bukan angka pasti.)*

### Tahap 0 — Sepakat bersama (bareng berempat)

**Tujuan:** semua punya pegangan yang sama sebelum mulai.

Yang dilakukan bersama:
- Baca dan **setujui keputusan D1–D12** (misalnya: satu halaman saja, tanpa login, tanpa bukti palsu).
- Jawab pertanyaan terbuka yang paling menghambat (sisanya pakai jawaban default):

| Pertanyaan | Default kalau tidak dijawab |
|---|---|
| Q1 Bahasa utama halaman? | Inggris + padanan Indonesia singkat |
| Q4 Data formulir dikirim ke mana, siapa yang menindaklanjuti? | Formulir mode demo (tulisan jelas "tidak terkirim") |
| Q5 Komoditas selain cabai merah? | Hanya cabai merah |
| Q3 Email/kontak yang dipakai? | Placeholder, tanpa kontak palsu |
| Q2 Tanggal dan durasi presentasi? | Siapkan scroll-through 3–5 menit |

- Tunjuk **koordinator** (yang memutuskan kalau ada beda pendapat).

**Selesai bila:** koordinator menyatakan **CP0 — Cakupan terkunci**.

### Tahap 1 — Fondasi (paralel, semua langsung kerja)

Semua mulai bersamaan karena **tidak saling menunggu** di tahap ini.

| Anggota | Mengerjakan |
|---|---|
| **A** | Menulis copy semua bagian (hero, problem, modul, walkthrough, audiens, trust, FAQ, form). Menyusun spesifikasi data demo. Mulai catatan klaim. |
| **B** | **Membekukan token desain** (warna, font, spasi) dan cek kontras. Menyusun peta anchor/CTA dan daftar interaksi. Mulai spesifikasi komponen. |
| **C** | Memeriksa repositori (kalau ada) atau mengusulkan stack, lalu menyiapkan proyek kosong. *Menunggu token dari B untuk memasangnya.* |
| **D** | Membuat modul `demoData` (angka 2.000 / 1.820 / 180 / 91%) beserta tesnya. Membuat pustaka validasi formulir. Menyiapkan alat lint/tes. |

**Titik temu kecil:** begitu B selesai membekukan token (**CP3a**), C langsung memasangnya. Ini estafet pertama dan hanya sebentar.

**Selesai bila:** copy v1 ada, token v1.0 beku, proyek bisa dijalankan, `demoData` lulus tes.

### Tahap 2 — Bangun kerangka (paralel, dengan beberapa tunggu-an)

| Anggota | Mengerjakan | Perlu menunggu apa? |
|---|---|---|
| **A** | Merapikan copy sesuai batas panjang, menulis FAQ dan pesan formulir, menyelesaikan catatan klaim | Tidak ada |
| **B** | Spesifikasi semua komponen, tata letak 12 bagian (mobile, tablet, desktop), **desain 3 mockup** (Pool, Proof, Partner), pilih ikon dan gambar | Copy v1 dari A (untuk panjang teks) |
| **C** | Membangun komponen dasar (tombol, kartu, badge, tabel, tag demo), lalu 12 bagian dalam **versi statis** yang membaca copy dari file konten | Token dari B, spesifikasi komponen dari B, copy dari A |
| **D** | Menyiapkan tempat (slot) untuk komponen interaktif bersama C, menyiapkan kerangka tes, mulai memeriksa form | Struktur halaman dari C |

> **Supaya C tidak menganggur:** C boleh mulai dari hal yang tidak bergantung pada desain final (struktur proyek, navbar, footer, anchor), lalu sambung ke bagian lain setelah spesifikasi B keluar.

**Selesai bila:** semua bagian P0 tampil statis dan responsif (sampai lebar 360px), tidak ada teks atau warna yang ditulis langsung di komponen.

### Tahap 3 — Gabung & cek kerangka (bareng berempat, **CP4**)

Rapat singkat sambil membuka halaman yang sudah jalan.

- **B** cek tampilan terhadap desain (QA desain).
- **A** cek teks terhadap copy final (QA copy).
- **D** pastikan semuanya ter-merge dan build lolos.
- **C** mencatat apa yang perlu diperbaiki.
- **Copy freeze:** setelah titik ini teks tidak diubah sembarangan, hanya perbaikan salah tulis atau klaim bermasalah.

### Tahap 4 — Hidupkan halaman (paralel, D memimpin)

| Anggota | Mengerjakan |
|---|---|
| **D** | Stepper walkthrough 5 langkah (tiga angka terpisah), tab audiens (tombol "Join as…" memilih peran di formulir), akordeon FAQ, menu mobile, scroll halus, formulir lengkap dengan status sukses/galat |
| **C** | Memperbaiki masalah tampilan di berbagai ukuran layar yang ditemukan D dan B |
| **B** | QA desain: cek konsistensi (spasi, warna, tombol), cek aksesibilitas visual, finalisasi mockup |
| **A** | Cek klaim di seluruh halaman, siapkan **bahan presentasi** (pitch 60 detik, skrip demo 3–5 menit, jawaban pertanyaan juri) |

Bagian P1 (kalau waktu cukup): animasi scroll halus, animasi angka, scrollspy.

**Selesai bila (CP5):** semua tombol, tab, dan formulir berfungsi dengan mouse, sentuh, dan keyboard; tidak ada error di konsol.

### Tahap 5 — Uji & siap presentasi (bareng berempat, **CP6**)

- **D** memimpin pengujian: fungsi, keyboard, tiga ukuran layar, kecepatan, lintas browser.
- **A** menjalankan audit klaim final dan memeriksa konsistensi bahasa.
- **B** memeriksa konsistensi akhir dan visual untuk presentasi.
- **C** memperbaiki cacat yang muncul.
- **Semua** latihan presentasi: siapa yang bicara, siapa yang menggerakkan halaman, siapa yang menjawab tanya-jawab. Siapkan **cadangan offline** (folder build, tangkapan layar, atau rekaman layar).

**Selesai bila:** tidak ada cacat P0, koordinator menyatakan **siap rilis**.

---

## 5. Gambaran waktu (siapa kerja kapan)

`█` = sedang kerja aktif, `░` = kerja ringan/membantu, `·` = menunggu atau tidak ada tugas utama

```
              Tahap 0   Tahap 1   Tahap 2   Tahap 3   Tahap 4   Tahap 5
              (bareng)  (paralel) (paralel) (bareng)  (paralel) (bareng)

A Konten        █         █████     ███░░      █        ░░░██     ████
B Desain        █         █████     █████      █        ███░░     ███░
C Pembangun     █         ██░··     █████      █        ███░░     ███░
D Interaksi/QA  █         ████░     ██░░░      █        █████     █████
                          │         │          │        │         │
                      Gerbang:    Gerbang:   Gerbang:  Gerbang:  Gerbang:
                      Token beku  Copy v1 +  CP4        CP5       CP6
                      (B → C)     spesifikasi (cek      (semua    (siap
                                  (A,B → C)   kerangka) interaktif) rilis)
```

Cara membacanya: di Tahap 1, C hanya aktif penuh setelah B membekukan token; di Tahap 2, C baru ngebut setelah A dan B menyerahkan bahan; di Tahap 4, D paling sibuk sementara yang lain membantu.

---

## 6. Titik estafet (kapan harus menunggu)

Ini satu-satunya tempat di mana pekerjaan **harus** menunggu:

| Gerbang | Siapa menunggu siapa | Yang harus ada dulu |
|---|---|---|
| **G1 — Token beku (CP3a)** | C menunggu B | Warna/font/spasi final (`tokens v1.0`) |
| **G2 — Copy v1** | B dan C menunggu A | Teks versi pertama (untuk panjang teks dan isi komponen) |
| **G3 — Spesifikasi komponen** | C menunggu B | Cara kerja dan tampilan tiap komponen |
| **G4 — Kerangka jadi (CP4)** | D menunggu C | Halaman statis sudah ter-merge |
| **G5 — Interaksi jadi (CP5)** | Semua menunggu D | Fitur selesai sebelum QA akhir |
| **G6 — Rilis (CP6)** | Koordinator | Semua checklist lolos |

Di luar gerbang ini, **tidak perlu menunggu siapa pun**.

### Kalau menunggu, kerjakan apa?

| Anggota | Boleh dikerjakan sambil menunggu |
|---|---|
| A | Menyusun bahan presentasi dan jawaban pertanyaan juri lebih awal; menyiapkan terjemahan jika bahasa diganti |
| B | Memilih ikon dan gambar, mengecek lisensi, mulai desain mockup |
| C | Setup proyek, navbar, footer, anchor, struktur folder |
| D | Menulis tes untuk `demoData`, membuat pustaka validasi formulir, menyiapkan daftar QA |

---

## 7. Tugas per anggota (ringkas)

### A — Konten & Strategi
- **Tahap 1:** tulis semua copy dan FAQ, siapkan data demo, mulai catatan klaim.
- **Tahap 2:** rapikan sesuai batas panjang, selesaikan catatan klaim.
- **Tahap 3:** QA copy, lalu **copy freeze**.
- **Tahap 4:** audit klaim seluruh halaman, siapkan bahan presentasi.
- **Tahap 5:** audit klaim final, latihan presentasi.
- **Memiliki:** `content/*`, nilai data demo, `claims-log.md`, `analysis.md`.
- **Jangan:** mengubah teks langsung di komponen. Kirim permintaan perubahan.

### B — Desain
- **Tahap 1:** bekukan token, peta anchor/CTA, daftar interaksi.
- **Tahap 2:** spesifikasi komponen, tata letak 12 bagian, 3 mockup, ikon dan gambar.
- **Tahap 3:** QA desain.
- **Tahap 4:** QA desain lanjutan, finalisasi mockup.
- **Tahap 5:** cek konsistensi akhir, visual presentasi.
- **Memiliki:** `design/*`, file token, `public/assets/*` (beserta catatan lisensi).
- **Jangan:** mengutak-atik kode halaman. Beri spesifikasi lalu tinjau hasilnya.

### C — Pembangun Halaman
- **Tahap 1:** audit/setup proyek, pasang token setelah beku.
- **Tahap 2:** komponen dasar, 12 bagian statis, hubungkan ke file konten.
- **Tahap 3:** catat perbaikan dari checkpoint.
- **Tahap 4:** perbaikan responsif.
- **Tahap 5:** perbaiki cacat.
- **Memiliki:** `src/components/ui/*`, `src/components/sections/*`, layout, konfigurasi build.
- **Jangan:** menambah warna/font baru atau mengedit komponen interaktif milik D.

### D — Interaksi, QA & Integrasi
- **Tahap 1:** modul `demoData` + tes, pustaka validasi formulir.
- **Tahap 2:** siapkan slot interaktif dan kerangka tes.
- **Tahap 3:** merge semua ke satu branch, pastikan build lolos.
- **Tahap 4:** semua fitur interaktif dan formulir.
- **Tahap 5:** pengujian lengkap, laporan QA, rilis.
- **Juga:** memperbarui `checkpoint.md` setelah setiap merge.
- **Memiliki:** `src/components/interactive/*`, `src/lib/*`, `qa/*`, branch integrasi.
- **Jangan:** mengubah tata letak bagian milik C. Ajukan isu.

---

## 8. Aturan kerja sama (supaya tidak tabrakan)

1. **Satu file, satu pemilik.** Mau ubah file orang lain? Jangan edit langsung, tulis **permintaan perubahan** (apa, kenapa, file mana).
2. **Satu sumber untuk tiap hal:**
   - warna/font/spasi → hanya di file token (pemegang: B);
   - semua teks → hanya di file konten (pemegang: A);
   - semua angka contoh → hanya di `demoData`.
3. **Branch terpisah per orang** (`ws-a/*`, `ws-b/*`, `ws-c/*`, `ws-d/*`). D yang melakukan merge ke branch utama.
4. **Id anchor, nama key konten, dan nama token tidak boleh diganti diam-diam.** Kalau berubah, beri tahu semua orang.
5. **Setiap selesai tahap, tulis catatan serah terima singkat:** Selesai · Belum selesai · Yang berubah · Pertanyaan · Risiko · Siapa berikutnya.
6. **Tombol, tab, atau kolom yang ditampilkan harus benar-benar berfungsi.** Mockup hanya gambar atau tampilan statis, tidak boleh terlihat seperti fitur hidup.
7. **Kalau berbeda pendapat,** koordinator memutuskan dan mencatatnya di `checkpoint.md`.

---

## 9. Kalau waktu mepet: prioritas

**Wajib (P0):** Navbar, Hero, Problem, Ecosystem, How It Works (walkthrough), Audiences, Trust, FAQ, Final CTA + formulir, Footer. Semuanya responsif, bisa diakses keyboard, dan CTA berfungsi.

**Kalau sempat (P1), urut dari yang paling bernilai:**
1. Product Preview (mockup 3 modul), sangat disarankan
2. Strip komoditas
3. Animasi scroll halus, scrollspy, animasi angka

**Nanti saja (P2):** tombol ganti bahasa ID/EN, analitik, halaman tambahan.

**Yang dipotong lebih dulu saat mepet:** animasi → komoditas → mockup (kalau sudah sangat mepet) → baru sisanya. Walkthrough dan trust **jangan dipotong**, karena itulah pembeda utama.

---

## 10. Checklist cepat per checkpoint

| Checkpoint | Pertanyaan yang harus dijawab "ya" |
|---|---|
| **CP0** | Keputusan D1–D12 disetujui? Q-default diterima? Koordinator ditunjuk? |
| **CP3a** | Token v1.0 beku dan kontras sudah dicek? |
| **CP4** | 12 bagian tampil statis dan rapi di layar 360px? Tidak ada teks/warna yang ditulis langsung? |
| **CP5** | Walkthrough, tab, FAQ, menu, dan formulir berfungsi di mouse, sentuh, dan keyboard? Tidak ada error konsol? |
| **CP6** | Tidak ada klaim terlarang? Tiga angka tidak pernah digabung? Label demo ada di mana-mana? Cadangan offline siap? |

---

## 11. Satu halaman untuk ditempel di grup

> **Cara kerja:** bareng di awal → paralel di tengah → bareng di akhir.
> **A** menulis, **B** mendesain, **C** menyusun halaman, **D** menghidupkan dan menguji.
> **Estafet hanya di 3 titik:** token beku (B → C), copy dan spesifikasi siap (A, B → C), kerangka jadi (C → D).
> **Aturan emas:** satu file satu pemilik; warna di token, teks di konten, angka di demoData; semua contoh diberi label "Demo data"; tidak ada bukti palsu.
