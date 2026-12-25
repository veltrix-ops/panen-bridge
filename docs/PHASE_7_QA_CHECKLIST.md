# Phase 7 — QA Integrasi, Visual Polish, dan Rehearsal

Tanggal verifikasi: 25 Desember 2026
Acuan: `docs/PANENBRIDGE_MVP_ROADMAP.md` Phase 7 (P7.1–P7.30), `docs/PANENBRIDGE_PRODUCT_SPEC.md`

## Ringkasan hasil

| Pemeriksaan | Hasil |
|---|---|
| `npm run typecheck` | Lolos |
| `npm run test` | 11 file, 76 tes lolos |
| `npm run build` | Lolos |
| `npm run db:init` / `npm run db:reset` | 9 user, 6 offer, 5 batch, 9 wilayah, 2 penugasan, 1 group chat, 4 rating, 2 transaksi tertutup |
| `npm run db:verify` | 86/86 lolos |
| `npm run api:verify` | 43/43 lolos (read-only, DB seed) |
| `npm run ui:check` | 115/115 lolos (360/390/768/1280/1440) |
| `npm run qa:phase7:api` (baru) | **108/108** lolos (rehearsal API end-to-end, DB di-reset sesudahnya) |
| `npm run qa:phase7:ui` (baru) | **293/293** lolos (crawl semua route, CTA, form, role, responsive, privasi, rehearsal UI; DB di-reset sesudahnya) |

Catatan: tidak ada script `lint` di `package.json`; pemeriksaan statis yang tersedia adalah `typecheck` dan `build` (keduanya lolos).

Skrip baru:

- `scripts/verify-phase7.ts` (`npm run qa:phase7:api`) — role access matrix, validasi form/API, filter supplier, minimum quantity, Group Chat, accept/commit, service request/quotation/booking/report, penutupan transaksi, rating opsional, kontak/privacy, riwayat 3 role. Skrip ini menulis data.
- `scripts/ui-check-phase7.ts` (`npm run qa:phase7:ui`) — crawl seluruh route public + dashboard per role, navigasi sidebar, CTA landing, guard role, empty/error/success state, rating-first preview, privasi kontak, responsive halaman chat/filter/riwayat/profil (360/390/768/1440), dan rehearsal UI live (buat RFQ → filter → offer → accept → komitmen → Group Chat). Skrip ini menulis satu RFQ + offer + chat.

## Urutan menjalankan QA Phase 7

```powershell
# 0. Prasyarat: API + web berjalan, lalu reset data demo
npm run db:init

# 1. Rehearsal API (menulis data) — butuh 6 login, jalankan dengan rate limit segar
npm run qa:phase7:api
npm run db:init

# 2. Restart API (membersihkan rate-limit login in-memory), lalu audit UI
npm run qa:phase7:ui
npm run db:init

# 3. Regresi akhir pada seed bersih
npm run typecheck
npm run test
npm run build
npm run db:verify
npm run api:verify
npm run ui:check
```

Rate limit login in-memory = 10 percobaan / 5 menit / IP. Restart API (atau tunggu jendela reset) sebelum menjalankan skrip berikutnya bila sudah banyak login.

## Cakupan task Phase 7

| Task | Status | Bukti |
|---|---|---|
| P7.1 Periksa seluruh route public dan dashboard | [x] | `ui:phase7` crawl `/`, `/login`, `/403`, 404, dan semua route buyer/supplier/provider/admin (heading, URL, tanpa error konsol, tanpa overflow) |
| P7.2 Periksa semua CTA dan navigasi | [x] | CTA landing "Masuk demo" → `/login`, anchor `#how-it-works`/`#join`, sidebar buyer 8 item, link daftar → detail kontribusi/booking/assignment |
| P7.3 Periksa semua form dan validasinya | [x] | Create request (min > target, wilayah invalid, provider kosong/salah, deadline), offer (min/over), quotation, chat 1–2000, rating, laporan; validasi UI + API |
| P7.4 Periksa loading/empty/success/error state | [x] | Empty chat supplier B, filter kosong, profil belum ada rating, pool/profil 404, error non-anggota chat, success offer/chat/FK; state loading ditambahkan pada halaman yang belum punya |
| P7.5 Periksa role access pada setiap dashboard | [x] | 3 role × 3 dashboard salah → `/403`; guest → `/login?redirect`; admin hanya `/app/admin`; matriks endpoint API 401/403 |
| P7.6 Periksa konsistensi status dan angka lintas halaman | [x] | `db:verify` 86/86; pool detail 2000/2000/1820/91% = PanenProof; riwayat memakai `getPoolSummary`; rehearsal committed 2000 → history 2000 |
| P7.7 Responsive mobile 360–390 px | [x] | `ui:check` 115/115 + `ui:phase7` chat/filter/riwayat/profil/detail di 360 & 390 |
| P7.8 Responsive tablet ~768 px | [x] | `ui:check` + `ui:phase7` di 768 |
| P7.9 Desktop 1280–1440 px | [x] | `ui:check` + `ui:phase7` di 1280 & 1440 |
| P7.10 Landing page sebelum/sesudah | [x] | Heading, navbar, footer, anchor, form join, CTA, tanpa overflow, tanpa error konsol di 360–1440 |
| P7.11 Jalankan lint/typecheck/build | [x] | `typecheck` lolos, `build` lolos, 76 tes lolos; tidak ada script lint |
| P7.12 Perbaiki error/gap dari perubahan MVP | [x] | Lihat "Temuan dan perbaikan Phase 7" di bawah |
| P7.13 Siapkan akun demo dan reset data demo | [x] | 9 akun demo + password `Demo1234!`; `db:init` dan `db:reset` menghasilkan dataset konsisten |
| P7.14 Rehearsal alur demo awal–akhir | [x] | `qa:phase7:api` 108/108 + `qa:phase7:ui` rehearsal live 293/293 |
| P7.15 Siapkan fallback presentasi | [x] | Lihat "Fallback presentasi" di bawah |
| P7.16 Uji minimum quantity create request + submit offer | [x] | API 400 (min > target, offer < min), UI error "Minimum quantity tidak boleh melebihi target quantity." dan "Offer minimal 500 kg." |
| P7.17 Uji cascade wilayah + filter Supplier + reset | [x] | UI pilih DI Yogyakarta → Sleman → Depok; kombinasi wilayah + kuantitas + pencarian; empty state; Reset memuat ulang daftar |
| P7.18 Uji request dengan dan tanpa Service Provider | [x] | Tanpa provider: RFQ → filter → offer → accept → komitmen → chat (UI + API) → cancel. Dengan provider: 2 assignment → provider melihat penugasan → service request → quotation → booking → report → completed |
| P7.19 Uji akses Group Chat | [x] | Demo chat tampil di buyer + supplier A, supplier B ditolak 403, provider non-anggota 403, chat tidak dikenal 404, pesan 1–2000 char, banyak chat per request |
| P7.20 Responsive halaman Chat & filter request | [x] | 360/390/768/1440 chat list/detail + filter supplier tanpa overflow |
| P7.21 Landing & `/` setelah integrasi v1.1 | [x] | Regresi landing lolos di semua viewport; route `/` utuh |
| P7.22 Perbarui rehearsal demo v1.1 | [x] | Runbook rehearsal + `qa:phase7:api`/`ui` mencakup filter, min quantity, provider opsional, Group Chat |
| P7.23 Uji riwayat 3 role completed/cancelled | [x] | `api:verify` 43/43 + `qa:phase7:api` + UI: badge Dibatalkan, read-only, tanpa rating |
| P7.24 Uji rating opsional, skip, duplikat | [x] | Rating hanya transaksi completed; supplier C dibiarkan belum dinilai; duplikat 409; cancelled 409; provider tidak menilai buyer 403 |
| P7.25 Rating terlihat semua user login + admin 404 | [x] | `profiles/:id/ratings` 200 untuk user login tanpa email; profil admin `/app/profile/:id` & `/api/profiles` 404 |
| P7.26 Uji urutan rating-first preview B/S/P | [x] | `ui:phase7` ukur posisi Y rating < link/detail pada picker provider, preview buyer (request supplier), preview supplier (offer + dialog accept), direktori, profil |
| P7.27 Uji privasi kontak | [x] | Kontak tampil untuk counterparty; provider tanpa relasi `contact = null`; email tidak pernah muncul di DTO/UI/landing |
| P7.28 Responsive riwayat, profil, preview 360–1440 | [x] | `ui:check` 115/115 + `ui:phase7` 360/390/768/1440 |
| P7.29 Regresi landing + seluruh alur v1.1 | [x] | `ui:check` + `ui:phase7` + `qa:phase7:api` + 76 unit test lolos |
| P7.30 Perbarui rehearsal dengan riwayat/rating/profil | [x] | Runbook rehearsal di bawah + `docs/checkpoint.md` + bukti `api:verify`/`qa:phase7` |

## Rehearsal runbook presentasi (v1.0 + v1.1 + v1.2)

Gunakan urutan ini setelah `npm run db:init`:

1. Buka `/` — tunjukkan landing, navbar, footer, CTA "Masuk demo" → `/login`.
2. Login Buyer (`buyer@demo.panenbridge.id`) → `/app/buyer` (KPI 2.000/2.000/1.820).
3. Buat RFQ: target 2.000 kg, minimum 500 kg, wilayah DI Yogyakarta → Sleman → Depok, pilih Service Provider QC + Transportasi (atau "Tidak menggunakan" untuk skenario alternatif) → detail RFQ + PanenPool.
4. Login Supplier (Tani Makmur / Kelompok Tani Sejahtera / Koperasi Agro Mandiri) → `/app/supplier/requests` → filter wilayah + kuantitas + cari → detail (min 500 + wilayah + preview Buyer rating-first) → kirim offer 500/700/800 kg.
5. Buyer → detail RFQ → Terima offer (preview supplier + rating di depan) → supplier konfirmasi komitmen → committed 2.000 kg; pool `target_reached`, intake tertutup.
6. Buyer → tombol "Buat Group Chat" di panel persetujuan → buka chat → kirim pesan; login Supplier A → balas di chat yang sama (polling async).
7. Buyer → PanenPool Detail (committed/received/QC-passed terpisah) → PanenProof (PB-001/002/003, 1.820 lolos, 180 ditolak, 91%, disclaimer operasional).
8. Buyer → Mitra layanan (rating + preview provider) → detail provider → permintaan layanan → Provider (FreshCheck QC) → penugasan dari request Buyer → quotation → Buyer terima → booking otomatis → Provider update status + laporan → Buyer melihat status yang sama.
9. Riwayat: Buyer `/app/buyer/history` tab PanenPool + Layanan (`completed` dan `cancelled` dengan badge **Dibatalkan**), Supplier `/app/supplier/history`, Provider `/app/provider/history` (booking completed, laporan, rating diterima, tanpa aksi menilai Buyer).
10. Rating: Buyer menilai supplier/provider, Supplier menilai Buyer; biarkan satu counterparty belum dinilai untuk membuktikan rating opsional; rating tampil `4.5 (2 rating)` dan dapat dilihat semua user login.
11. Profil: `/app/profile` (rating di paling atas, kontak sendiri), `/app/profile/:userId` (non-admin, rating-first, kontak digate relasi), `/app/profile/:idAdmin` → 404.
12. Opsional (bukti fallback): login Supplier B → `/app/supplier/chats` empty state; buka demo chat → 403 "bukan anggota chat ini".

## Fallback presentasi

| Risiko | Fallback |
|---|---|
| Data demo berubah saat gladi | Jalankan `npm run db:reset` sebelum presentasi; seed berisi skenario 2.000 kg, chat demo, transaksi completed/cancelled, dan 4 rating |
| Login kena rate limit (10 percobaan/5 menit) | Restart API (`npm run dev:api`) atau tunggu jendela reset; gunakan akun demo yang sudah dipilih di halaman login |
| Interaksi live offer gagal | Gunakan data seed: RFQ 2.000 kg sudah memiliki 3 offer committed, batch/QC lengkap; tunjukkan PanenPool + PanenProof langsung |
| Chat live gagal | Buka chat demo seed (`/app/buyer/chats` → chat "Cabai Merah 2.000 kg - Nusantara Fresh Export x Tani Makmur") yang berisi 4 pesan |
| Quotation/booking live gagal | Gunakan booking seed `Quality Inspection` di `/app/buyer/bookings` dan `/app/provider/bookings` |
| Riwayat/rating live gagal | Gunakan dua transaksi tertutup seed: completed (riwayat + rating `4.5 (2 rating)`) dan cancelled (badge **Dibatalkan**) |
| Provider demo berbeda kategori | Akun: QC `qc@demo`, Collection Hub `hub@demo`, Transportasi `logistik@demo`, Pengeringan `pengering@demo` — semua password `Demo1234!` |

## Temuan dan perbaikan Phase 7

- `AdminOverviewPage.vue` sebelumnya kosong (`<div />`) padahal route `/app/admin` dapat dibuka. Ditambahkan ringkasan sederhana (jumlah user/RFQ/pool/penawaran + aktivitas data demo) memakai `/api/demo/summary` dengan state loading/error/empty. Fitur P1 lain (moderasi, verifikasi akun, notifikasi) tetap belum dikerjakan.
- `BuyerPoolDetailPage.vue`: ditambahkan state loading dan empty/not-found; sebelumnya hanya header kosong selama fetch.
- `SupplierContributionDetailPage.vue`: status mentah (`committed`) diganti `StatusBadge` sesuai kontrak status; ditambahkan loading, empty state, dan link kembali.
- `SupplierContributionsPage.vue`: ditambahkan link "Lihat detail" ke halaman detail kontribusi yang sebelumnya tidak punya pintu masuk dari daftar; `error` di-reset saat reload.
- `SupplierRequestsPage.vue`: `error` di-reset saat filter diterapkan ulang agar error lama tidak menempel pada hasil sukses.
- `SupplierRequestDetailPage.vue`: form offer disembunyikan dan diganti pesan jelas ketika pool/request sudah tidak menerima penawaran (sebelumnya pengguna tetap melihat form lalu mendapat 409).
- `ProviderBookingsPage.vue`: heading "My Bookings" diseragamkan menjadi "Booking layanan".

## Catatan / batasan yang tersisa

- `P1` belum dikerjakan kecuali ringkasan admin sederhana: verifikasi akun, notifikasi, export laporan, bilingual, moderasi rating, multi-kriteria.
- `SupplierDashboardPage` masih berupa kartu navigasi (tanpa KPI agregat milik supplier); data kontribusi detail tersedia di halaman Kontribusi/Batch.
- Provider belum memiliki halaman khusus "daftar layanan yang ditawarkan"; offering tampil di direktori Buyer dan detail provider.
- Pembatalan pool tidak mengubah offer yang sudah `committed` menjadi `cancelled` (status komitmen historis dipertahankan); riwayat menampilkan `poolStatus: cancelled` dan rating tetap ditolak untuk transaksi batal. Perilaku ini dicatat sebagai keputusan, bukan bug blocker.
- Upload foto batch masih placeholder; chat memakai polling 5 detik (bukan WebSocket).
- Rate limit login in-memory memengaruhi eksekusi skrip QA beruntun; restart API diperlukan.
- Setelah menjalankan `qa:phase7:api`, `qa:phase7:ui`, atau `api:verify -- --mutate`, jalankan `npm run db:init` untuk mengembalikan data demo.
