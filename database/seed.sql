-- ============================================================================
-- PanenBridge — Seed data demo (MySQL 8+)
-- ----------------------------------------------------------------------------
-- Semua nama aktor adalah fiktif dan seluruh angka adalah data demo,
-- mengikuti PANENBRIDGE_PRODUCT_SPEC.md §15 dan skenario 2.000 kg.
--
-- Acuan produk: PANENBRIDGE_PRODUCT_SPEC.md
-- Akun demo (password sama untuk semua): Demo1234!
--   buyer@demo.panenbridge.id        Nusantara Fresh Export
--   tani.makmur@demo.panenbridge.id  Tani Makmur
--   sejahtera@demo.panenbridge.id    Kelompok Tani Sejahtera
--   agro.mandiri@demo.panenbridge.id Koperasi Agro Mandiri
--   qc@demo.panenbridge.id           FreshCheck QC Services
--   hub@demo.panenbridge.id          AgroHub Collection Center
--   logistik@demo.panenbridge.id     CV Logistik Tani (v1.1)
--   pengering@demo.panenbridge.id    CV Pengering Nusantara (v1.1)
--   admin@demo.panenbridge.id        Admin PanenBridge
-- ============================================================================

USE panenbridge;

SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE ratings;
TRUNCATE TABLE group_chat_messages;
TRUNCATE TABLE group_chat_members;
TRUNCATE TABLE group_chats;
TRUNCATE TABLE request_service_assignments;
TRUNCATE TABLE service_reports;
TRUNCATE TABLE quality_inspections;
TRUNCATE TABLE service_bookings;
TRUNCATE TABLE service_quotations;
TRUNCATE TABLE service_requests;
TRUNCATE TABLE service_locations;
TRUNCATE TABLE service_offerings;
TRUNCATE TABLE supply_batches;
TRUNCATE TABLE supplier_offers;
TRUNCATE TABLE panen_pools;
TRUNCATE TABLE buyer_requests;
TRUNCATE TABLE commodities;
TRUNCATE TABLE service_provider_profiles;
TRUNCATE TABLE supplier_profiles;
TRUNCATE TABLE buyer_profiles;
TRUNCATE TABLE sessions;
TRUNCATE TABLE users;
TRUNCATE TABLE regions;

SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- Akun demo
-- ----------------------------------------------------------------------------
INSERT INTO users (id, name, email, password_hash, role, account_status) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Nusantara Fresh Export', 'buyer@demo.panenbridge.id',
   '$argon2id$v=19$m=19456,t=2,p=1$WrVSX5V4Q7L7ERPszw0pmQ$aq7mHKxrSew1mJJu+JEHGhJ0bnW9gj7qTqRhewaQX/U', 'buyer', 'active'),
  ('11111111-1111-4111-8111-111111111102', 'Tani Makmur', 'tani.makmur@demo.panenbridge.id',
   '$argon2id$v=19$m=19456,t=2,p=1$WrVSX5V4Q7L7ERPszw0pmQ$aq7mHKxrSew1mJJu+JEHGhJ0bnW9gj7qTqRhewaQX/U', 'supplier', 'active'),
  ('11111111-1111-4111-8111-111111111103', 'Kelompok Tani Sejahtera', 'sejahtera@demo.panenbridge.id',
   '$argon2id$v=19$m=19456,t=2,p=1$WrVSX5V4Q7L7ERPszw0pmQ$aq7mHKxrSew1mJJu+JEHGhJ0bnW9gj7qTqRhewaQX/U', 'supplier', 'active'),
  ('11111111-1111-4111-8111-111111111104', 'Koperasi Agro Mandiri', 'agro.mandiri@demo.panenbridge.id',
   '$argon2id$v=19$m=19456,t=2,p=1$WrVSX5V4Q7L7ERPszw0pmQ$aq7mHKxrSew1mJJu+JEHGhJ0bnW9gj7qTqRhewaQX/U', 'supplier', 'active'),
  ('11111111-1111-4111-8111-111111111105', 'FreshCheck QC Services', 'qc@demo.panenbridge.id',
   '$argon2id$v=19$m=19456,t=2,p=1$WrVSX5V4Q7L7ERPszw0pmQ$aq7mHKxrSew1mJJu+JEHGhJ0bnW9gj7qTqRhewaQX/U', 'service_provider', 'active'),
  ('11111111-1111-4111-8111-111111111106', 'AgroHub Collection Center', 'hub@demo.panenbridge.id',
   '$argon2id$v=19$m=19456,t=2,p=1$WrVSX5V4Q7L7ERPszw0pmQ$aq7mHKxrSew1mJJu+JEHGhJ0bnW9gj7qTqRhewaQX/U', 'service_provider', 'active'),
  ('11111111-1111-4111-8111-111111111107', 'Admin PanenBridge', 'admin@demo.panenbridge.id',
   '$argon2id$v=19$m=19456,t=2,p=1$WrVSX5V4Q7L7ERPszw0pmQ$aq7mHKxrSew1mJJu+JEHGhJ0bnW9gj7qTqRhewaQX/U', 'admin', 'active'),
  ('11111111-1111-4111-8111-111111111108', 'CV Logistik Tani', 'logistik@demo.panenbridge.id',
   '$argon2id$v=19$m=19456,t=2,p=1$WrVSX5V4Q7L7ERPszw0pmQ$aq7mHKxrSew1mJJu+JEHGhJ0bnW9gj7qTqRhewaQX/U', 'service_provider', 'active'),
  ('11111111-1111-4111-8111-111111111109', 'CV Pengering Nusantara', 'pengering@demo.panenbridge.id',
   '$argon2id$v=19$m=19456,t=2,p=1$WrVSX5V4Q7L7ERPszw0pmQ$aq7mHKxrSew1mJJu+JEHGhJ0bnW9gj7qTqRhewaQX/U', 'service_provider', 'active');

-- ----------------------------------------------------------------------------
-- Referensi wilayah demo (v1.1)
-- ----------------------------------------------------------------------------
INSERT INTO regions (code, name, level, parent_code) VALUES
  ('34', 'DI Yogyakarta', 'province', NULL),
  ('33', 'Jawa Tengah', 'province', NULL),
  ('35', 'Jawa Timur', 'province', NULL),
  ('3404', 'Kabupaten Sleman', 'regency', '34'),
  ('3308', 'Kabupaten Magelang', 'regency', '33'),
  ('3507', 'Kabupaten Malang', 'regency', '35'),
  ('3404010', 'Kecamatan Gamping', 'district', '3404'),
  ('3404020', 'Kecamatan Mlati', 'district', '3404'),
  ('3404070', 'Kecamatan Depok', 'district', '3404');

-- ----------------------------------------------------------------------------
-- Profil per peran
-- ----------------------------------------------------------------------------
INSERT INTO buyer_profiles
  (id, user_id, company_name, country, business_type, contact_person, phone, address, verification_status)
VALUES
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'Nusantara Fresh Export', 'Indonesia',
   'Eksportir', 'Dewi Lestari', '+62 21 5550 0101', 'Jakarta Selatan', 'verified');

INSERT INTO supplier_profiles
  (id, user_id, supplier_name, supplier_type, location, contact_person, phone, estimated_capacity, capacity_unit, verification_status)
VALUES
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111102', 'Tani Makmur', 'Kelompok Tani',
   'Sleman, DI Yogyakarta', 'Budi Santoso', '+62 812 5550 0102', 800.00, 'kg', 'verified'),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111103', 'Kelompok Tani Sejahtera', 'Kelompok Tani',
   'Magelang, Jawa Tengah', 'Sri Wahyuni', '+62 812 5550 0103', 1200.00, 'kg', 'verified'),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111104', 'Koperasi Agro Mandiri', 'Koperasi',
   'Malang, Jawa Timur', 'Agus Hermawan', '+62 812 5550 0104', 1500.00, 'kg', 'verified');

INSERT INTO service_provider_profiles
  (id, user_id, company_name, contact_person, phone, description, verification_status)
VALUES
  ('22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111105', 'FreshCheck QC Services', 'Andi Pratama',
   '+62 812 5550 0105', 'Penyedia layanan pemeriksaan mutu hasil pertanian (data demo).', 'verified'),
  ('22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111106', 'AgroHub Collection Center', 'Siti Rahma',
   '+62 812 5550 0106', 'Hub pengumpulan, sortir, dan pengemasan (data demo).', 'verified'),
  ('22222222-2222-4222-8222-222222222207', '11111111-1111-4111-8111-111111111108', 'CV Logistik Tani', 'Rudi Hartono',
   '+62 812 5550 0107', 'Distribusi dan logistik hasil pertanian antar kota (data demo).', 'verified'),
  ('22222222-2222-4222-8222-222222222208', '11111111-1111-4111-8111-111111111109', 'CV Pengering Nusantara', 'Maya Kusuma',
   '+62 812 5550 0108', 'Pengeringan pascapanen untuk komoditas hortikultura (data demo).', 'verified');

-- ----------------------------------------------------------------------------
-- Komoditas
-- ----------------------------------------------------------------------------
INSERT INTO commodities (id, name, category, description, image_url, is_active) VALUES
  ('33333333-3333-4333-8333-333333333301', 'Cabai Merah', 'Hortikultura',
   'Komoditas fokus untuk skenario demo MVP.', NULL, TRUE);

-- ----------------------------------------------------------------------------
-- Skenario demo: RFQ 2.000 kg cabai merah untuk Singapura
-- ----------------------------------------------------------------------------
INSERT INTO buyer_requests
  (id, buyer_profile_id, title, commodity_id, target_quantity, unit, min_request_quantity,
   target_price_min, target_price_max, quality_specification, quality_specification_snapshot,
   destination, region_province_code, region_regency_code, region_district_code,
   use_service_provider, deadline, required_services, notes, status)
VALUES
  ('44444444-4444-4444-8444-444444444401', '22222222-2222-4222-8222-222222222201',
   'Cabai merah 2.000 kg untuk Singapura', '33333333-3333-4333-8333-333333333301', 2000.00, 'kg', 500.00,
   NULL, NULL,
   JSON_OBJECT('grade', 'A', 'ukuran', '10-12 cm', 'catatan', 'Spesifikasi contoh — data demo'),
   JSON_OBJECT('grade', 'A', 'ukuran', '10-12 cm', 'catatan', 'Spesifikasi contoh — data demo'),
   'Singapura', '34', '3404', '3404070',
   TRUE, '2026-12-30', JSON_ARRAY('Quality Inspection', 'Transportasi & Logistik'),
   'Data demo untuk presentasi kompetisi.', 'partially_fulfilled');

INSERT INTO panen_pools (id, buyer_request_id, status, intake_open) VALUES
  ('55555555-5555-4555-8555-555555555501', '44444444-4444-4444-8444-444444444401', 'quality_check', FALSE);

-- ----------------------------------------------------------------------------
-- Penugasan Service Provider untuk request demo (v1.1)
-- ----------------------------------------------------------------------------
INSERT INTO request_service_assignments
  (id, buyer_request_id, service_type, provider_profile_id, status)
VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeee01', '44444444-4444-4444-8444-444444444401',
   'Quality Inspection', '22222222-2222-4222-8222-222222222205', 'assigned'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeee02', '44444444-4444-4444-8444-444444444401',
   'Transportasi & Logistik', '22222222-2222-4222-8222-222222222207', 'assigned');

INSERT INTO supplier_offers
  (id, panen_pool_id, supplier_profile_id, offered_quantity, accepted_quantity, committed_quantity,
   proposed_price, availability_date, notes, status)
VALUES
  ('66666666-6666-4666-8666-666666666601', '55555555-5555-4555-8555-555555555501',
   '22222222-2222-4222-8222-222222222202', 500.00, 500.00, 500.00, 15000.00, '2026-12-18',
   'Data demo.', 'received'),
  ('66666666-6666-4666-8666-666666666602', '55555555-5555-4555-8555-555555555501',
   '22222222-2222-4222-8222-222222222203', 700.00, 700.00, 700.00, 14500.00, '2026-12-19',
   'Data demo.', 'received'),
  ('66666666-6666-4666-8666-666666666603', '55555555-5555-4555-8555-555555555501',
   '22222222-2222-4222-8222-222222222204', 800.00, 800.00, 800.00, 15250.00, '2026-12-19',
   'Data demo.', 'received');

-- ----------------------------------------------------------------------------
-- Batch & hasil PanenProof
-- ----------------------------------------------------------------------------
INSERT INTO supply_batches
  (id, supplier_offer_id, panen_pool_id, supplier_profile_id, batch_code, expected_quantity,
   received_quantity, received_at, location, packaging_condition, photos, status)
VALUES
  ('77777777-7777-4777-8777-777777777701', '66666666-6666-4666-8666-666666666601',
   '55555555-5555-4555-8555-555555555501', '22222222-2222-4222-8222-222222222202', 'PB-001', 500.00,
   500.00, '2026-12-20 09:00:00', 'AgroHub Collection Center, Sleman', 'Kardus berventilasi (demo)',
   JSON_ARRAY(), 'partially_passed'),
  ('77777777-7777-4777-8777-777777777702', '66666666-6666-4666-8666-666666666602',
   '55555555-5555-4555-8555-555555555501', '22222222-2222-4222-8222-222222222203', 'PB-002', 700.00,
   700.00, '2026-12-20 10:30:00', 'AgroHub Collection Center, Sleman', 'Kardus berventilasi (demo)',
   JSON_ARRAY(), 'passed'),
  ('77777777-7777-4777-8777-777777777703', '66666666-6666-4666-8666-666666666603',
   '55555555-5555-4555-8555-555555555501', '22222222-2222-4222-8222-222222222204', 'PB-003', 800.00,
   800.00, '2026-12-20 13:15:00', 'AgroHub Collection Center, Sleman', 'Kardus berventilasi (demo)',
   JSON_ARRAY(), 'partially_passed');

-- ----------------------------------------------------------------------------
-- PanenPartner: layanan & direktori
-- ----------------------------------------------------------------------------
INSERT INTO service_offerings
  (id, provider_profile_id, service_type, name, description, supported_commodities, capacity,
   capacity_unit, coverage_areas, indicative_price, availability, qualification_details, status)
VALUES
  ('88888888-8888-4888-8888-888888888801', '22222222-2222-4222-8222-222222222205', 'Quality Inspection',
   'QC Inspection Cabai Merah', 'Pemeriksaan mutu per batch terhadap spesifikasi pembeli (data demo).',
   JSON_ARRAY('Cabai Merah'), 2000.00, 'kg/hari', 'DI Yogyakarta', 1500000.00, 'Senin–Sabtu',
   'Data demo — belum ada akreditasi terverifikasi.', 'active'),
  ('88888888-8888-4888-8888-888888888802', '22222222-2222-4222-8222-222222222206', 'Collection Hub',
   'Hub Pengumpulan Sleman', 'Penerimaan, sortir, dan pencatatan batch masuk (data demo).',
   JSON_ARRAY('Cabai Merah'), 3000.00, 'kg/hari', 'DI Yogyakarta dan Jawa Tengah', 1000000.00, 'Setiap hari',
   'Data demo — belum ada akreditasi terverifikasi.', 'active'),
  ('88888888-8888-4888-8888-888888888803', '22222222-2222-4222-8222-222222222206', 'Packing House',
   'Pengemasan dan Sortir', 'Pengemasan sesuai permintaan pembeli (data demo).',
   JSON_ARRAY('Cabai Merah'), 2500.00, 'kg/hari', 'DI Yogyakarta', 800000.00, 'Senin–Sabtu',
   'Data demo — belum ada akreditasi terverifikasi.', 'active'),
  ('88888888-8888-4888-8888-888888888804', '22222222-2222-4222-8222-222222222207', 'Transportasi & Logistik',
   'Distribusi Cabai Antar Kota', 'Pengangkutan hasil panen dari supplier ke hub atau buyer (data demo).',
   JSON_ARRAY('Cabai Merah'), 3000.00, 'kg/hari', 'DI Yogyakarta dan Jawa Tengah', 1200000.00, 'Setiap hari',
   'Data demo — belum ada akreditasi terverifikasi.', 'active'),
  ('88888888-8888-4888-8888-888888888805', '22222222-2222-4222-8222-222222222208', 'Pengeringan',
   'Pengeringan Cabai', 'Pengeringan pascapanen untuk menjaga mutu dan umur simpan (data demo).',
   JSON_ARRAY('Cabai Merah'), 1500.00, 'kg/hari', 'Jawa Timur', 900000.00, 'Senin–Sabtu',
   'Data demo — belum ada akreditasi terverifikasi.', 'active');

INSERT INTO service_locations
  (id, provider_profile_id, name, address, city, province, country, latitude, longitude, capacity, operating_hours)
VALUES
  ('99999999-9999-4999-8999-999999999901', '22222222-2222-4222-8222-222222222205', 'FreshCheck Yogyakarta',
   'Jl. Contoh No. 1 (data demo)', 'Sleman', 'DI Yogyakarta', 'Indonesia', NULL, NULL, 2000.00, '08.00–17.00'),
  ('99999999-9999-4999-8999-999999999902', '22222222-2222-4222-8222-222222222206', 'AgroHub Sleman',
   'Jl. Contoh No. 2 (data demo)', 'Sleman', 'DI Yogyakarta', 'Indonesia', NULL, NULL, 3000.00, '07.00–18.00'),
  ('99999999-9999-4999-8999-999999999903', '22222222-2222-4222-8222-222222222207', 'Gudang Logistik Tani',
   'Jl. Contoh No. 3 (data demo)', 'Sleman', 'DI Yogyakarta', 'Indonesia', NULL, NULL, 3000.00, '08.00–20.00'),
  ('99999999-9999-4999-8999-999999999904', '22222222-2222-4222-8222-222222222208', 'Unit Pengering Malang',
   'Jl. Contoh No. 4 (data demo)', 'Malang', 'Jawa Timur', 'Indonesia', NULL, NULL, 1500.00, '08.00–17.00');

-- ----------------------------------------------------------------------------
-- Alur layanan demo: request -> quotation -> booking
-- ----------------------------------------------------------------------------
INSERT INTO service_requests
  (id, panen_pool_id, buyer_profile_id, service_type, location, required_schedule, scope, status)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '55555555-5555-4555-8555-555555555501',
   '22222222-2222-4222-8222-222222222201', 'Quality Inspection', 'Sleman, DI Yogyakarta', '2026-12-22',
   'Pemeriksaan mutu untuk batch PB-001 sampai PB-003 (data demo).', 'accepted');

INSERT INTO service_quotations
  (id, service_request_id, provider_profile_id, price, currency, cost_breakdown, scope_of_work,
   proposed_schedule, valid_until, notes, status)
VALUES
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
   '22222222-2222-4222-8222-222222222205', 1500000.00, 'IDR',
   JSON_OBJECT('inspeksi', 1200000, 'transport', 300000),
   'Inspeksi mutu 3 batch di hub pengumpulan.', '2026-12-22', '2026-12-24', 'Data demo.', 'accepted');

INSERT INTO service_bookings
  (id, service_request_id, service_quotation_id, provider_profile_id, buyer_profile_id, panen_pool_id,
   schedule, status, payment_status)
VALUES
  ('cccccccc-cccc-4ccc-8ccc-cccccccccc01', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
   'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01', '22222222-2222-4222-8222-222222222205',
   '22222222-2222-4222-8222-222222222201', '55555555-5555-4555-8555-555555555501',
   '2026-12-22', 'in_progress', 'Informatif — belum ada pembayaran');

-- ----------------------------------------------------------------------------
-- Hasil inspeksi (1.820 kg lolos, 180 kg ditolak, pass rate 91%)
-- ----------------------------------------------------------------------------
INSERT INTO quality_inspections
  (id, supply_batch_id, service_booking_id, inspector_user_id, inspection_date, standard_snapshot,
   passed_quantity, rejected_quantity, result, grade, photos, notes, status)
VALUES
  ('dddddddd-dddd-4ddd-8ddd-dddddddddd01', '77777777-7777-4777-8777-777777777701',
   'cccccccc-cccc-4ccc-8ccc-cccccccccc01', '11111111-1111-4111-8111-111111111105', '2026-12-20 15:00:00',
   JSON_OBJECT('grade', 'A', 'ukuran', '10-12 cm', 'catatan', 'Spesifikasi contoh — data demo'),
   470.00, 30.00, 'partially_passed', 'A', JSON_ARRAY(), 'Data demo.', 'submitted'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddd02', '77777777-7777-4777-8777-777777777702',
   'cccccccc-cccc-4ccc-8ccc-cccccccccc01', '11111111-1111-4111-8111-111111111105', '2026-12-20 15:30:00',
   JSON_OBJECT('grade', 'A', 'ukuran', '10-12 cm', 'catatan', 'Spesifikasi contoh — data demo'),
   700.00, 0.00, 'passed', 'A', JSON_ARRAY(), 'Data demo.', 'submitted'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddd03', '77777777-7777-4777-8777-777777777703',
   'cccccccc-cccc-4ccc-8ccc-cccccccccc01', '11111111-1111-4111-8111-111111111105', '2026-12-20 16:00:00',
   JSON_OBJECT('grade', 'A', 'ukuran', '10-12 cm', 'catatan', 'Spesifikasi contoh — data demo'),
   650.00, 150.00, 'partially_passed', 'B', JSON_ARRAY(), 'Data demo.', 'submitted');

-- ----------------------------------------------------------------------------
-- Transaksi tertutup selesai (v1.2)
-- ----------------------------------------------------------------------------
INSERT INTO buyer_requests
  (id, buyer_profile_id, title, commodity_id, target_quantity, unit, min_request_quantity,
   target_price_min, target_price_max, quality_specification, quality_specification_snapshot,
   destination, region_province_code, region_regency_code, region_district_code,
   use_service_provider, deadline, required_services, notes, status)
VALUES
  ('44444444-4444-4444-8444-444444444402', '22222222-2222-4222-8222-222222222201',
   'Cabai merah 1.200 kg untuk Batam (selesai)', '33333333-3333-4333-8333-333333333301', 1200.00, 'kg', 300.00,
   NULL, NULL,
   JSON_OBJECT('grade', 'A', 'ukuran', '10-12 cm', 'catatan', 'Spesifikasi contoh — data demo v1.2'),
   JSON_OBJECT('grade', 'A', 'ukuran', '10-12 cm', 'catatan', 'Spesifikasi contoh — data demo v1.2'),
   'Batam', '34', '3404', '3404070',
   TRUE, '2026-12-10', JSON_ARRAY('Quality Inspection', 'Transportasi & Logistik'),
   'Data demo transaksi tertutup selesai (v1.2).', 'closed');

INSERT INTO panen_pools (id, buyer_request_id, status, intake_open, closed_at) VALUES
  ('55555555-5555-4555-8555-555555555502', '44444444-4444-4444-8444-444444444402',
   'completed', FALSE, '2026-12-22 10:00:00');

INSERT INTO supplier_offers
  (id, panen_pool_id, supplier_profile_id, offered_quantity, accepted_quantity, committed_quantity,
   proposed_price, availability_date, notes, status)
VALUES
  ('66666666-6666-4666-8666-666666666604', '55555555-5555-4555-8555-555555555502',
   '22222222-2222-4222-8222-222222222202', 500.00, 500.00, 500.00, 15000.00, '2026-12-14',
   'Data demo transaksi tertutup.', 'received'),
  ('66666666-6666-4666-8666-666666666605', '55555555-5555-4555-8555-555555555502',
   '22222222-2222-4222-8222-222222222203', 700.00, 700.00, 700.00, 14800.00, '2026-12-15',
   'Data demo transaksi tertutup.', 'received');

INSERT INTO supply_batches
  (id, supplier_offer_id, panen_pool_id, supplier_profile_id, batch_code, expected_quantity,
   received_quantity, received_at, location, packaging_condition, photos, status)
VALUES
  ('77777777-7777-4777-8777-777777777704', '66666666-6666-4666-8666-666666666604',
   '55555555-5555-4555-8555-555555555502', '22222222-2222-4222-8222-222222222202', 'PB-004', 500.00,
   500.00, '2026-12-16 09:00:00', 'AgroHub Collection Center, Sleman', 'Kardus berventilasi (demo)',
   JSON_ARRAY(), 'passed'),
  ('77777777-7777-4777-8777-777777777705', '66666666-6666-4666-8666-666666666605',
   '55555555-5555-4555-8555-555555555502', '22222222-2222-4222-8222-222222222203', 'PB-005', 700.00,
   700.00, '2026-12-16 10:30:00', 'AgroHub Collection Center, Sleman', 'Kardus berventilasi (demo)',
   JSON_ARRAY(), 'partially_passed');

INSERT INTO service_requests
  (id, panen_pool_id, buyer_profile_id, service_type, location, required_schedule, scope, status)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', '55555555-5555-4555-8555-555555555502',
   '22222222-2222-4222-8222-222222222201', 'Quality Inspection', 'Sleman, DI Yogyakarta', '2026-12-16',
   'Pemeriksaan mutu batch PB-004 dan PB-005 (data demo v1.2).', 'accepted'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', '55555555-5555-4555-8555-555555555502',
   '22222222-2222-4222-8222-222222222201', 'Transportasi & Logistik', 'Sleman, DI Yogyakarta', '2026-12-17',
   'Pengiriman hasil panen ke Batam (data demo v1.2).', 'accepted');

INSERT INTO service_quotations
  (id, service_request_id, provider_profile_id, price, currency, cost_breakdown, scope_of_work,
   proposed_schedule, valid_until, notes, status)
VALUES
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02',
   '22222222-2222-4222-8222-222222222205', 900000.00, 'IDR',
   JSON_OBJECT('inspeksi', 700000, 'dokumentasi', 200000),
   'Inspeksi mutu 2 batch di hub pengumpulan.', '2026-12-16', '2026-12-18', 'Data demo v1.2.', 'accepted'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb03', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03',
   '22222222-2222-4222-8222-222222222207', 750000.00, 'IDR',
   JSON_OBJECT('angkut', 650000, 'penanganan', 100000),
   'Pengangkutan hasil panen ke pelabuhan.', '2026-12-17', '2026-12-19', 'Data demo v1.2.', 'accepted');

INSERT INTO service_bookings
  (id, service_request_id, service_quotation_id, provider_profile_id, buyer_profile_id, panen_pool_id,
   schedule, status, payment_status, closed_at)
VALUES
  ('cccccccc-cccc-4ccc-8ccc-cccccccccc02', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02',
   'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02', '22222222-2222-4222-8222-222222222205',
   '22222222-2222-4222-8222-222222222201', '55555555-5555-4555-8555-555555555502',
   '2026-12-16', 'completed', 'Informatif — belum ada pembayaran', '2026-12-22 09:30:00'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccc03', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03',
   'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb03', '22222222-2222-4222-8222-222222222207',
   '22222222-2222-4222-8222-222222222201', '55555555-5555-4555-8555-555555555502',
   '2026-12-17', 'completed', 'Informatif — belum ada pembayaran', '2026-12-22 09:45:00');

INSERT INTO service_reports
  (id, service_booking_id, submitted_by, report_data, attachments, status, submitted_at, reviewed_at)
VALUES
  ('fafafafa-fafa-4afa-8afa-fafafafa01', 'cccccccc-cccc-4ccc-8ccc-cccccccccc02',
   '11111111-1111-4111-8111-111111111105',
   JSON_OBJECT('workPerformed', 'Inspeksi mutu batch PB-004 dan PB-005', 'findings', 'Sesuai spesifikasi grade A'),
   JSON_ARRAY(), 'accepted', '2026-12-16 15:00:00', '2026-12-17 09:00:00'),
  ('fafafafa-fafa-4afa-8afa-fafafafa02', 'cccccccc-cccc-4ccc-8ccc-cccccccccc03',
   '11111111-1111-4111-8111-111111111108',
   JSON_OBJECT('workPerformed', 'Pengangkutan hasil panen ke pelabuhan', 'findings', 'Terkirim sesuai jadwal'),
   JSON_ARRAY(), 'accepted', '2026-12-17 18:00:00', '2026-12-18 09:00:00');

INSERT INTO quality_inspections
  (id, supply_batch_id, service_booking_id, inspector_user_id, inspection_date, standard_snapshot,
   passed_quantity, rejected_quantity, result, grade, photos, notes, status)
VALUES
  ('dddddddd-dddd-4ddd-8ddd-dddddddddd04', '77777777-7777-4777-8777-777777777704',
   'cccccccc-cccc-4ccc-8ccc-cccccccccc02', '11111111-1111-4111-8111-111111111105', '2026-12-16 14:00:00',
   JSON_OBJECT('grade', 'A', 'ukuran', '10-12 cm', 'catatan', 'Spesifikasi contoh — data demo v1.2'),
   500.00, 0.00, 'passed', 'A', JSON_ARRAY(), 'Data demo v1.2.', 'submitted'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddd05', '77777777-7777-4777-8777-777777777705',
   'cccccccc-cccc-4ccc-8ccc-cccccccccc02', '11111111-1111-4111-8111-111111111105', '2026-12-16 14:30:00',
   JSON_OBJECT('grade', 'A', 'ukuran', '10-12 cm', 'catatan', 'Spesifikasi contoh — data demo v1.2'),
   620.00, 80.00, 'partially_passed', 'B', JSON_ARRAY(), 'Data demo v1.2.', 'submitted');

-- ----------------------------------------------------------------------------
-- Transaksi tertutup dibatalkan (v1.2)
-- ----------------------------------------------------------------------------
INSERT INTO buyer_requests
  (id, buyer_profile_id, title, commodity_id, target_quantity, unit, min_request_quantity,
   target_price_min, target_price_max, quality_specification, quality_specification_snapshot,
   destination, region_province_code, region_regency_code, region_district_code,
   use_service_provider, deadline, required_services, notes, status)
VALUES
  ('44444444-4444-4444-8444-444444444403', '22222222-2222-4222-8222-222222222201',
   'Cabai merah 400 kg untuk Semarang (dibatalkan)', '33333333-3333-4333-8333-333333333301', 400.00, 'kg', 100.00,
   NULL, NULL,
   JSON_OBJECT('grade', 'A', 'catatan', 'Spesifikasi contoh — data demo v1.2'),
   JSON_OBJECT('grade', 'A', 'catatan', 'Spesifikasi contoh — data demo v1.2'),
   'Semarang', '34', '3404', '3404070',
   FALSE, '2026-12-15', JSON_ARRAY(),
   'Data demo transaksi tertutup dibatalkan (v1.2).', 'cancelled');

INSERT INTO panen_pools (id, buyer_request_id, status, intake_open, closed_at) VALUES
  ('55555555-5555-4555-8555-555555555503', '44444444-4444-4444-8444-444444444403',
   'cancelled', FALSE, '2026-12-14 11:00:00');

INSERT INTO supplier_offers
  (id, panen_pool_id, supplier_profile_id, offered_quantity, accepted_quantity, committed_quantity,
   proposed_price, availability_date, notes, status)
VALUES
  ('66666666-6666-4666-8666-666666666606', '55555555-5555-4555-8555-555555555503',
   '22222222-2222-4222-8222-222222222204', 400.00, NULL, 0.00, 14000.00, '2026-12-13',
   'Data demo transaksi dibatalkan.', 'cancelled');

-- ----------------------------------------------------------------------------
-- Rating demo (v1.2) — rating opsional, sebagian counterparty belum dinilai
-- ----------------------------------------------------------------------------
INSERT INTO ratings
  (id, reviewer_user_id, reviewed_user_id, review_type, related_offer_id, related_booking_id, score, message, created_at)
VALUES
  ('efefefef-efef-4efe-8fef-efefefefef01', '11111111-1111-4111-8111-111111111101',
   '11111111-1111-4111-8111-111111111102', 'supplier',
   '66666666-6666-4666-8666-666666666604', NULL, 5,
   'Kualitas sesuai standar, pengiriman tepat waktu.', '2026-12-22 11:00:00'),
  ('efefefef-efef-4efe-8fef-efefefefef02', '11111111-1111-4111-8111-111111111101',
   '11111111-1111-4111-8111-111111111103', 'supplier',
   '66666666-6666-4666-8666-666666666605', NULL, 4,
   'Sebagian kecil kurang seragam, komunikasi baik.', '2026-12-22 11:05:00'),
  ('efefefef-efef-4efe-8fef-efefefefef03', '11111111-1111-4111-8111-111111111101',
   '11111111-1111-4111-8111-111111111105', 'service_provider',
   NULL, 'cccccccc-cccc-4ccc-8ccc-cccccccccc02', 5,
   'Inspeksi rapi dan laporan lengkap.', '2026-12-22 11:10:00'),
  ('efefefef-efef-4efe-8fef-efefefefef04', '11111111-1111-4111-8111-111111111102',
   '11111111-1111-4111-8111-111111111101', 'buyer',
   '66666666-6666-4666-8666-666666666604', NULL, 5,
   'Koordinasi dan pembayaran jelas.', '2026-12-22 11:15:00');

-- ----------------------------------------------------------------------------
-- Group Chat demo Buyer <-> Supplier (v1.1)
-- ----------------------------------------------------------------------------
INSERT INTO group_chats
  (id, buyer_request_id, panen_pool_id, title, created_by_user_id, status, created_at)
VALUES
  ('abababab-abab-4bab-8bab-ababababab01', '44444444-4444-4444-8444-444444444401',
   '55555555-5555-4555-8555-555555555501',
   'Cabai Merah 2.000 kg - Nusantara Fresh Export x Tani Makmur',
   '11111111-1111-4111-8111-111111111101', 'open', '2026-12-20 09:00:00');

INSERT INTO group_chat_members (chat_id, user_id, member_role, joined_at) VALUES
  ('abababab-abab-4bab-8bab-ababababab01', '11111111-1111-4111-8111-111111111101', 'buyer', '2026-12-20 09:00:00'),
  ('abababab-abab-4bab-8bab-ababababab01', '11111111-1111-4111-8111-111111111102', 'supplier', '2026-12-20 09:00:00');

INSERT INTO group_chat_messages (id, chat_id, sender_user_id, body, created_at) VALUES
  ('acacacac-acac-4cac-8cac-acacacacac01', 'abababab-abab-4bab-8bab-ababababab01',
   '11111111-1111-4111-8111-111111111101',
   'Halo, untuk batch 500 kg dari Tani Makmur, apakah kualitas sudah sesuai standar grade A?',
   '2026-12-20 09:15:00'),
  ('acacacac-acac-4cac-8cac-acacacacac02', 'abababab-abab-4bab-8bab-ababababab01',
   '11111111-1111-4111-8111-111111111102',
   'Halo, sudah. Cabai dipanen H-1 dan sudah disortir, siap dikirim 20 Desember pagi.',
   '2026-12-20 09:22:00'),
  ('acacacac-acac-4cac-8cac-acacacacac03', 'abababab-abab-4bab-8bab-ababababab01',
   '11111111-1111-4111-8111-111111111101',
   'Baik, mohon pastikan kemasan berventilasi dan berat sesuai timbangan saat diterima di hub.',
   '2026-12-20 09:30:00'),
  ('acacacac-acac-4cac-8cac-acacacacac04', 'abababab-abab-4bab-8bab-ababababab01',
   '11111111-1111-4111-8111-111111111102',
   'Siap, kami kirim pukul 07.00 dan akan konfirmasi setelah ditimbang di hub.',
   '2026-12-20 09:37:00');
