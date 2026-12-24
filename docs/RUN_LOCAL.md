# Menjalankan PanenBridge dengan Docker

Frontend, API, dan MySQL dijalankan sebagai container. MySQL tidak perlu dipasang atau dijalankan dari service Windows, Laragon, XAMPP, atau database lokal lainnya.

## Prasyarat

- Docker Desktop dengan Docker Compose v2 aktif.
- Browser web.

Verifikasi Docker tersedia:

```powershell
docker --version
docker compose version
```

## Persiapan konfigurasi

Dari PowerShell pada folder repository:

```powershell
Copy-Item .env.docker.example .env.docker
```

`.env.docker` berisi kredensial development untuk container MySQL dan alamat koneksi aplikasi. Nilai contoh hanya untuk penggunaan lokal; ganti password jika lingkungan ini dapat diakses pihak lain. Jangan commit file `.env.docker`. `DOCKER_MYSQL_NETWORK=true` hanya mengizinkan pengambilan public key MySQL untuk hostname internal Compose `db`; koneksi remote lain tetap tidak mendapat izin tersebut.

Penting: hostname database dalam `DATABASE_URL` adalah `db`, yaitu nama service Docker Compose. Jangan ganti menjadi `localhost` atau `127.0.0.1` dari dalam container aplikasi.

## Jalankan aplikasi dan database

```powershell
docker compose up --build -d
docker compose ps
docker compose logs -f app db
```

Compose menunggu MySQL berstatus healthy sebelum menjalankan aplikasi. Layanan yang tersedia:

- Aplikasi web: <http://localhost:5173>
- API: diakses melalui proxy web, misalnya <http://localhost:5173/api/health>; port internal API tidak dipublikasikan ke host.
- MySQL: hanya tersedia di jaringan internal Docker Compose; port database tidak dipublikasikan ke host.

## Buat schema dan data demo (pertama kali)

Setelah container aktif:

```powershell
docker compose exec app npm run db:up
docker compose exec app npm run db:init
docker compose exec app npm run db:verify
```

`db:init` membuat ulang tabel dan mengisi data demo. Jika dijalankan lagi pada database berisi data yang ingin dipertahankan, data tabel terkait akan terhapus dan di-seed ulang. Volume Docker mempertahankan database setelah container dihentikan.

Akun demo tersedia di halaman login. Password semua akun demo: `Demo1234!`. Data akun seed bersifat fiktif.

## Pengembangan dan pemeriksaan

Source repository di-mount ke container aplikasi, sehingga perubahan kode dapat dimuat ulang oleh Vite. Perintah pemeriksaan dijalankan di container agar memakai environment yang sama:

```powershell
docker compose exec app npm run typecheck
docker compose exec app npm run test
docker compose exec app npm run build
```

Jika mengubah `package.json` atau `package-lock.json`, rebuild image:

```powershell
docker compose up --build -d
```

## Menghentikan aplikasi

Hentikan container tanpa menghapus database:

```powershell
docker compose down
```

Data MySQL tersimpan di named volume `mysql-data` dan tetap ada setelah `down`. Untuk menghapus volume beserta seluruh data database secara permanen:

```powershell
docker compose down -v
```

Perintah `down -v` bersifat destruktif. Setelah menghapus volume, jalankan lagi `docker compose up -d` lalu langkah `db:init` untuk membuat ulang database demo.

## Troubleshooting

| Gejala | Solusi |
|---|---|
| Docker daemon tidak berjalan | Buka Docker Desktop dan tunggu sampai engine aktif. |
| `env file .env.docker not found` | Jalankan `Copy-Item .env.docker.example .env.docker`. |
| `db` belum healthy | Lihat `docker compose logs db`; pastikan port dan resource Docker Desktop tersedia. |
| Login menghasilkan 500 / API gagal terhubung ke MySQL | Pastikan `.env.docker` memiliki `DATABASE_URL` dengan host `db`, lalu jalankan `docker compose ps` dan `docker compose logs app db`. |
| Login menyatakan email/password tidak cocok | Pastikan `db:init` dan `db:verify` sudah berhasil; akun berasal dari seed demo. |
| Port 5173 sudah digunakan | Hentikan aplikasi yang menggunakan port 5173 atau ubah pemetaan port web di `compose.yaml`. Port API tidak memerlukan port host tersendiri. |
| Ingin mengulang data demo dari awal | Jalankan `docker compose exec app npm run db:init` (menghapus dan membuat ulang tabel/data terkait). |

Semua angka demo dan akun bersifat fiktif. PanenProof merupakan catatan inspeksi operasional, bukan sertifikat ekspor atau fitosanitari.
