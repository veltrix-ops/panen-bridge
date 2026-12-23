# Menjalankan PanenBridge di Local

Panduan ini hanya membutuhkan **Node.js** dan **MySQL lokal**. Tidak ada Docker, tidak ada Vercel, dan tidak ada path instalasi MySQL yang di-hardcode — semua ditentukan oleh `DATABASE_URL` di `.env`.

## 1. Prasyarat

| Kebutuhan | Versi / catatan |
|---|---|
| Node.js + npm | Node 22+, npm 11+ |
| MySQL server | MySQL 8.x, berjalan di host/port yang Anda tentukan |
| Browser | Chrome/Chromium (untuk `npm run ui:check` opsional) |

Repo **tidak** menyalakan MySQL sendiri. Nyalakan server MySQL sesuai cara di perangkat Anda (Services `MySQL80` di Windows, Laragon/XAMPP, `brew services start mysql` di macOS, `systemctl start mysql` di Linux, atau `mysqld` manual), lalu arahkan `DATABASE_URL` ke server tersebut.

## 2. Install dependency

```bash
npm install
```

## 3. Buat file `.env`

Windows (Command Prompt / PowerShell):

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```bash
cp .env.example .env
```

Isi minimal:

```ini
DATABASE_URL=mysql://USER:PASSWORD@HOST:PORT/panenbridge
PORT=8787
APP_ORIGIN=http://localhost:5173
SESSION_COOKIE_NAME=pb_session
```

### Format DATABASE_URL

```
mysql://USER:PASSWORD@HOST:PORT/NAMA_DATABASE
```

| Contoh | Arti |
|---|---|
| `mysql://root:rahasia@127.0.0.1:3306/panenbridge` | root tanpa karakter khusus |
| `mysql://root:123%21@127.0.0.1:3306/panenbridge` | password `123!` (`!` di-encode jadi `%21`) |
| `mysql://app:pass%40word@192.168.1.10:3307/panenbridge` | password `pass@word`, port 3307 |

Catatan penting:

- **Nama database harus `panenbridge`** karena `database/schema.sql` membuat dan memakai database dengan nama itu. Jika ingin nama lain, ubah `CREATE DATABASE`/`USE` di file tersebut.
- Karakter khusus pada password wajib di-encode: `!` → `%21`, `@` → `%40`, `#` → `%23`, `/` → `%2F`, `:` → `%3A`.
- Untuk host loopback (`localhost`, `127.0.0.1`, atau `::1`), aplikasi mengizinkan MySQL mengambil public key saat autentikasi `caching_sha2_password`. Koneksi ke host lain tidak mengaktifkan opsi ini; gunakan TLS dengan sertifikat tepercaya untuk MySQL remote.
- `.env` sudah masuk `.gitignore`. Jangan commit kredensial.
- Jika Vite berjalan di port selain 5173 (mis. 5174 karena 5173 dipakai), ubah `APP_ORIGIN` agar sesuai; kalau tidak, request login akan ditolak oleh pemeriksaan origin.

## 4. Cek koneksi database

```bash
npm run db:up
```

Perintah ini hanya membaca `DATABASE_URL`, lalu:

- berhasil → menampilkan `MySQL terhubung ... Database 'panenbridge' tersedia.` atau memberi tahu jika database belum dibuat;
- gagal → menampilkan host/port yang dicoba beserta saran perbaikan. Tidak ada asumsi path instalasi atau nama service.

## 5. Buat schema + data demo

```bash
npm run db:init
```

Yang dijalankan:

1. `database/schema.sql` — membuat database `panenbridge`, 22 tabel, enum, foreign key, constraint, dan index.
2. `database/seed.sql` — 9 akun demo (4 di antaranya Service Provider), 1 RFQ 2.000 kg (minimum request 500 kg, wilayah DI Yogyakarta -> Sleman -> Depok), 3 offer, 3 batch, 3 inspeksi, 5 offering, 9 wilayah referensi, 2 penugasan provider, 1 group chat demo (4 pesan), 1 service request/quotation/booking.

Perintah terkait:

| Perintah | Efek |
|---|---|
| `npm run db:init` | Membuat ulang seluruh tabel lalu mengisi seed (data lama pada tabel tersebut terhapus) |
| `npm run db:reset` | `DROP DATABASE` lalu init ulang dari nol |
| `npm run db:verify` | Memeriksa konsistensi data demo (2.000 / 1.820 / 180 / 91%) |
| `npm run db:down` | Mengirim `SHUTDOWN` ke MySQL lewat `DATABASE_URL` |

> `npm run db:down` menghentikan **server MySQL**, bukan hanya aplikasi. Jangan jalankan jika server yang sama dipakai aplikasi lain.

## 6. Jalankan aplikasi

```bash
npm run dev
```

- Frontend (Vite): <http://localhost:5173>
- API (Hono): <http://localhost:8787> — Vite mem-proxy `/api` ke sini

Pastikan terminal menampilkan **dua** baris kesiapan:

```text
[web]   ➜  Local:   http://localhost:5173/
[api] PanenBridge API (dev) berjalan di http://localhost:8787
```

Jika baris `[api]` tidak muncul, frontend akan gagal memanggil API (`ECONNREFUSED`). Lihat bagian troubleshooting.

Buka <http://localhost:5173> untuk landing page, lalu <http://localhost:5173/login> untuk masuk dashboard demo.

### Akun demo

Password semua akun: **`Demo1234!`**

| Peran | Email | Aktor fiktif |
|---|---|---|
| Pembeli | `buyer@demo.panenbridge.id` | Nusantara Fresh Export |
| Pemasok | `tani.makmur@demo.panenbridge.id` | Tani Makmur |
| Pemasok | `sejahtera@demo.panenbridge.id` | Kelompok Tani Sejahtera |
| Pemasok | `agro.mandiri@demo.panenbridge.id` | Koperasi Agro Mandiri |
| Mitra Layanan | `qc@demo.panenbridge.id` | FreshCheck QC Services |
| Mitra Layanan | `hub@demo.panenbridge.id` | AgroHub Collection Center |
| Admin | `admin@demo.panenbridge.id` | Admin PanenBridge |

Halaman login menampilkan daftar akun ini; klik salah satu untuk mengisi email otomatis.

## 7. Menjalankan versi build (satu server)

```bash
npm run build
npm run serve
```

`npm run serve` menjalankan Hono yang menyajikan `dist/` sekaligus API di `http://localhost:8787`.

Karena frontend dan API berada di origin yang sama, request mutasi (login, logout, dsb.) otomatis diizinkan. `APP_ORIGIN` hanya perlu diisi jika frontend berjalan di origin lain (mis. Vite di 5173 saat `npm run dev`).

Jangan set `NODE_ENV=production` saat mengakses lewat HTTP lokal: cookie sesi memakai flag `Secure` dan browser tidak akan menyimpannya. Jika perlu, set `COOKIE_SECURE=false`.

## 8. Perintah lain

| Perintah | Fungsi |
|---|---|
| `npm run dev:web` | Jalankan Vite saja |
| `npm run dev:api` | Jalankan API saja (tanpa auto-reload; restart manual setelah mengubah file server) |
| `npm run typecheck` | Cek tipe seluruh frontend, server, dan script |
| `npm run test` | Unit test (landing, router guard, login, domain kuantitas, validasi) |
| `npm run db:verify` | Verifikasi angka demo dari database |
| `npm run ui:check` | Uji browser headless 390/768/1280 px (**butuh `npm run dev` berjalan** dan Chrome terpasang) |
| `npm run preview` | Preview hasil build Vite tanpa API |

## 9. Troubleshooting

| Gejala | Penyebab umum | Solusi |
|---|---|---|
| Vite error `http proxy error: /api/... AggregateError [ECONNREFUSED]` | API di port 8787 tidak berjalan (baris `[api]` tidak muncul) | Hentikan `npm run dev`, lalu jalankan `npm run dev:api` di terminal terpisah untuk melihat error aslinya |
| `Tidak dapat terhubung ke MySQL di 127.0.0.1:3306` | Server MySQL belum jalan / port salah | Nyalakan MySQL, cek host & port di `DATABASE_URL` |
| Error `caching_sha2_password` meminta RSA public key | Autentikasi MySQL lokal memakai `caching_sha2_password` tanpa TLS | Pastikan host di `DATABASE_URL` adalah `127.0.0.1`, `localhost`, atau `::1`; koneksi loopback mengaktifkan pengambilan key secara otomatis |
| `Access denied for user ...` | Password salah atau belum di-encode | Perbaiki password di `.env` (encode karakter khusus) |
| `Unknown database 'panenbridge'` / peringatan dari `db:up` | Belum `db:init` | `npm run db:init` |
| Login selalu `Email atau password tidak cocok` | Seed belum masuk | `npm run db:init`, pastikan 9 user |
| Login 403 `Origin tidak diizinkan` | Frontend diakses dari origin yang tidak terdaftar | Same-origin otomatis diizinkan; untuk origin lain (port/domain berbeda) tambahkan ke `APP_ORIGIN` |
| Port 5173/8787 dipakai proses lain | Dev server sebelumnya masih hidup | Tutup proses lama, atau ubah `PORT`/port Vite |
| `npm run ui:check` gagal membuka Chrome | Chrome tidak terpasang | Pasang Google Chrome, atau ubah `channel` di `scripts/ui-check.ts` |
| Data demo berubah/rusak saat presentasi | Eksperimen di database lokal | `npm run db:reset` |

## 10. Checklist cepat setelah setup

```bash
npm run db:up        # koneksi database
npm run db:init      # schema + seed
npm run typecheck    # tipe
npm run test         # 33 tes
npm run db:verify    # 28 pemeriksaan data
npm run build        # build produksi
npm run dev          # jalankan aplikasi
# opsional, saat dev berjalan:
npm run ui:check     # 33 pemeriksaan UI
```

Semua angka demo dan akun bersifat fiktif. PanenProof adalah catatan inspeksi operasional, bukan sertifikat ekspor atau fitosanitari.
