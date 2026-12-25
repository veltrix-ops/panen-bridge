# Phase 6.5 (v1.2) — QA Checklist

Tanggal verifikasi: 25 Desember 2026
Acuan: `docs/PANENBRIDGE_MVP_ROADMAP.md` Phase 6.5, `docs/PANENBRIDGE_PRODUCT_SPEC.md`

## Ringkasan hasil

| Pemeriksaan | Hasil |
|---|---|
| `npm run typecheck` | Lolos |
| `npm run test` | 11 file, 76 tes lolos |
| `npm run build` | Lolos |
| `npm run db:init` | Lolos (4 rating, 2 transaksi tertutup) |
| `npm run db:verify` | 86/86 lolos |
| `npm run api:verify` | 43/43 lolos (read-only) |
| `npm run api:verify -- --mutate` | 46/46 lolos (DB di-reset sesudahnya) |
| `npm run ui:check` | 115/115 lolos (360/390/768/1280/1440) |

Catatan: `npm run api:verify` memerlukan API berjalan (`npm run dev:api`) dan DB seed. Mode `--mutate` membuat satu rating baru; jalankan `npm run db:init` setelahnya untuk mengembalikan data demo. `npm run ui:check` memerlukan `npm run dev` dan sebaiknya dijalankan dengan rate-limit login yang masih segar.

## Cakupan task

### Database & seed (P6R.1–P6R.7)

- [x] `closed_at` nullable + index pada `panen_pools` dan `service_bookings` (SQL + Drizzle).
- [x] Tabel `ratings` dengan `score` 1–5, `message` maks 500, `review_type`, `related_offer_id`/`related_booking_id`, unique per reviewer per aktivitas, check self/target/score/activity.
- [x] Seed transaksi completed: request/pool `...402`/`...502`, 2 supplier offer, batch `PB-004`/`PB-005`, 2 inspeksi, 2 booking completed + laporan accepted.
- [x] Seed transaksi cancelled: request/pool `...403`/`...503`, 1 offer cancelled, tanpa rating.
- [x] Seed 4 rating: buyer -> 2 supplier, buyer -> 1 provider, supplier A -> buyer; booking transport dan supplier B -> buyer belum dinilai.
- [x] `scripts/db-init.ts`, `scripts/verify-demo-data.ts`, `DemoCountsDto` diperbarui tanpa menghapus pemeriksaan lama.
- [x] Skenario utama 2.000 kg tidak ditutup (`closed_at` null, status `quality_check`).

### Penutupan transaksi & riwayat (P6R.8–P6R.15)

- [x] `closed_at` diisi sekali pada transisi terminal booking dan close pool; mutasi setelah tutup -> `409 CLOSED_TRANSACTION` (offers, batches, service request, quotation, bookings, close request).
- [x] `POST /api/pools/:id/close` (`completed`/`cancelled`, buyer/admin) menutup pool, request, dan saat cancel membatalkan offer/service request/booking aktif.
- [x] `GET /api/history` role-scoped; buyer memakai `getPoolSummary` + `shared/quantities.ts`; supplier hanya kontribusi/batch miliknya; provider hanya booking miliknya.
- [x] Halaman `/app/buyer/history` (tab PanenPool/Layanan), `/app/supplier/history`, `/app/provider/history`.
- [x] Transaksi cancelled badge **Dibatalkan**, read-only, tanpa aksi rating.
- [x] Filter status, pencarian judul/komoditas, urut `closed_at DESC`, empty/loading/error, `DemoTag`.

### Rating (P6R.16–P6R.24)

- [x] Repository rating: eligibility, insert, list, rata-rata 1 desimal, batch summary, pending review.
- [x] `GET /api/reviews/pending` (buyer: offer + booking completed belum dinilai; supplier: menilai buyer; provider -> `[]`).
- [x] `POST /api/reviews`: hanya transaksi completed + `closed_at`; participant; bukan diri sendiri; score 1–5 int; pesan maks 500; target dan `review_type` diturunkan server.
- [x] `409 RATING_EXISTS` duplikat, `409 RATING_NOT_ALLOWED` transaksi belum selesai/cancelled, `403` participant tidak sah, `404` aktivitas tidak ada, `400` validasi.
- [x] Rating dapat dilihat semua pengguna login lewat `/api/profiles/:userId/ratings` tanpa email/kontak.
- [x] Komponen `RatingStars`, `RatingSummary`, `ReviewQueue`; rating boleh di-skip.
- [x] Unit test: skor, rata-rata, eligibility, 1 buyer x 20 supplier (opsional), isolasi given/received per viewer.

### Profil & privasi (P6P.1–P6P.13)

- [x] `GET /api/profiles/me`, `GET /api/profiles/:userId`, `GET /api/profiles/:userId/ratings`; admin/unknown -> `404`.
- [x] Gating server-side: contact person/phone/address provider/buyer/supplier hanya self atau counterparty dengan relasi; email tidak pernah ada di DTO; alamat detail lokasi provider disembunyikan di direktori.
- [x] `UserProfilePage.vue` untuk `/app/profile` dan `/app/profile/:userId`, read-only, rating-first sebelum detail.
- [x] Navigasi **Profil** dan **Riwayat** untuk Buyer, Supplier, Provider.
- [x] `ProfilePreviewCard` urutan: nama/role/verifikasi -> rating -> ringkasan -> link profil -> detail lain.
- [x] Preview Buyer di detail request Supplier; preview Supplier di offer Buyer + dialog accept/reject; preview Provider di picker, direktori, detail; rating badge + link di riwayat dan PanenProof (supplier & inspector).
- [x] `ui:check`: urutan rating-first, badge Dibatalkan, empty rating, responsive 360–1440, tidak ada overflow, landing & guard role tetap lolos.

## Bukti acceptance criteria v1.2

- Setiap pengguna non-admin punya profil; admin 404 (`api:verify`).
- Rating selalu sebelum detail profil (`ui:check` posisi Y rating < detail pada buyer/supplier/provider).
- Riwayat completed/cancelled tampil di 3 role (`api:verify` + UI).
- Cancelled read-only tanpa rating: seed cancelled offer -> `409 RATING_NOT_ALLOWED`; UI tidak merender aksi rating.
- Rating hanya transaksi completed, satu per aktivitas, duplikat 409 (`api:verify`).
- Rating bisa di-skip tanpa memblokir alur (ReviewQueue `Lewati`; seed counterparty belum dinilai).
- Rating tampil ke semua pengguna login; admin 404; email tidak pernah muncul.
- Angka riwayat konsisten (`1.200 received`, `93,3%` pass rate pool completed) berasal dari repository yang sama.
- Landing page, route `/`, login/guard/logout tetap lolos di `ui:check` 360–1440.
- `typecheck`, `test`, `build`, `db:init`, `db:verify`, `api:verify`, `ui:check` lolos.

## Tidak diuji / catatan lanjutan

- P7.23–P7.30 (QA akhir dan rehearsal v1.2) sudah dikerjakan dan diverifikasi pada 25 Des 2026; lihat `docs/PHASE_7_QA_CHECKLIST.md`.
- Rating immutability tidak punya endpoint edit/hapus; tidak ada uji negatif tambahan selain tidak tersedianya route.
- Rate limit login in-memory (10 percobaan / 5 menit / IP) dapat memengaruhi `ui:check` yang dijalankan berulang cepat; restart API atau tunggu jendela reset.
- Setelah `npm run api:verify -- --mutate`, jalankan `npm run db:init`.
