-- ============================================================================
-- PanenBridge — Skema database MVP (MySQL 8+)
-- ----------------------------------------------------------------------------
-- File ini adalah DDL yang dapat dibaca langsung di GitHub.
-- Jalankan lewat: `npm run db:init` (butuh MySQL lokal sudah berjalan).
-- `db:init` mengganti nama database `panenbridge` di bawah dengan nama dari `DATABASE_URL`;
-- file ini sendiri tetap menargetkan `panenbridge` bila dijalankan manual.
-- Skema Drizzle di server/db/schema.ts mencerminkan file ini.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS panenbridge
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE panenbridge;

-- FK check dimatikan sebentar supaya urutan DROP tidak rewel. Hati-hati: semua data lama hilang.
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS buyer_addresses;
DROP TABLE IF EXISTS private_chat_messages;
DROP TABLE IF EXISTS private_chats;
DROP TABLE IF EXISTS group_chat_messages;
DROP TABLE IF EXISTS group_chat_members;
DROP TABLE IF EXISTS group_chats;
DROP TABLE IF EXISTS ratings;
DROP TABLE IF EXISTS request_service_assignments;
DROP TABLE IF EXISTS service_reports;
DROP TABLE IF EXISTS quality_inspections;
DROP TABLE IF EXISTS service_bookings;
DROP TABLE IF EXISTS service_quotations;
DROP TABLE IF EXISTS service_requests;
DROP TABLE IF EXISTS service_locations;
DROP TABLE IF EXISTS service_offerings;
DROP TABLE IF EXISTS supply_batches;
DROP TABLE IF EXISTS supplier_offers;
DROP TABLE IF EXISTS panen_pools;
DROP TABLE IF EXISTS buyer_requests;
DROP TABLE IF EXISTS service_provider_profiles;
DROP TABLE IF EXISTS supplier_profiles;
DROP TABLE IF EXISTS buyer_profiles;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS regions;

SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- Akun & sesi
-- ----------------------------------------------------------------------------
-- Akun login semua peran. Detail per peran ada di tabel profile masing-masing.
CREATE TABLE users (
  id CHAR(36) NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('buyer', 'supplier', 'service_provider', 'admin') NOT NULL,
  account_status ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
  email_verified_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE = InnoDB;

-- Sesi login, yang disimpan cuma hash token-nya.
CREATE TABLE sessions (
  id CHAR(64) NOT NULL COMMENT 'SHA-256 hex dari token sesi (token asli hanya di cookie)',
  user_id CHAR(36) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sessions_user (user_id),
  KEY idx_sessions_expires (expires_at),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- Referensi wilayah Indonesia (v1.1)
-- ----------------------------------------------------------------------------
-- Wilayah bertingkat (provinsi, kabupaten, kecamatan) lewat self reference parent_code.
CREATE TABLE regions (
  code VARCHAR(10) NOT NULL,
  name VARCHAR(120) NOT NULL,
  level ENUM('province', 'regency', 'district') NOT NULL,
  parent_code VARCHAR(10) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (code),
  KEY idx_regions_level (level),
  KEY idx_regions_parent (parent_code),
  CONSTRAINT fk_regions_parent FOREIGN KEY (parent_code) REFERENCES regions (code)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- Profil per peran
-- ----------------------------------------------------------------------------
-- Profil pembeli, 1 user 1 profil.
CREATE TABLE buyer_profiles (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  company_name VARCHAR(160) NOT NULL,
  country VARCHAR(80) NOT NULL,
  business_type VARCHAR(80) NOT NULL,
  contact_person VARCHAR(120) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  address VARCHAR(255) NOT NULL,
  verification_status ENUM('unverified', 'pending', 'verified', 'rejected') NOT NULL DEFAULT 'unverified',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_buyer_profiles_user (user_id),
  CONSTRAINT fk_buyer_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- Profil pemasok/petani, termasuk perkiraan kapasitas panen.
CREATE TABLE supplier_profiles (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  supplier_name VARCHAR(160) NOT NULL,
  supplier_type VARCHAR(80) NOT NULL,
  location VARCHAR(160) NOT NULL,
  contact_person VARCHAR(120) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  estimated_capacity DECIMAL(12, 2) NULL,
  capacity_unit VARCHAR(16) NOT NULL DEFAULT 'kg',
  verification_status ENUM('unverified', 'pending', 'verified', 'rejected') NOT NULL DEFAULT 'unverified',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_supplier_profiles_user (user_id),
  CONSTRAINT fk_supplier_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- Profil Mitra Layanan (logistik, gudang, inspeksi, dll).
CREATE TABLE service_provider_profiles (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  company_name VARCHAR(160) NOT NULL,
  contact_person VARCHAR(120) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  description TEXT NULL,
  verification_status ENUM('unverified', 'pending', 'verified', 'rejected') NOT NULL DEFAULT 'unverified',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_provider_profiles_user (user_id),
  CONSTRAINT fk_provider_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- PanenPool: RFQ -> pool -> offer
-- ----------------------------------------------------------------------------
-- Buku alamat pembeli, alamatnya JSON biar fleksibel.
CREATE TABLE buyer_addresses (
  id CHAR(36) NOT NULL,
  buyer_profile_id CHAR(36) NOT NULL,
  label VARCHAR(60) NOT NULL,
  address JSON NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_buyer_addresses_buyer (buyer_profile_id),
  CONSTRAINT fk_buyer_addresses_buyer FOREIGN KEY (buyer_profile_id) REFERENCES buyer_profiles (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- RFQ dari pembeli. Snapshot JSON menjaga spek dan alamat saat transaksi berjalan.
CREATE TABLE buyer_requests (
  id CHAR(36) NOT NULL,
  buyer_profile_id CHAR(36) NOT NULL,
  title VARCHAR(160) NOT NULL,
  target_quantity DECIMAL(12, 2) NOT NULL,
  min_request_quantity DECIMAL(12, 2) NULL,
  unit VARCHAR(16) NOT NULL DEFAULT 'kg',
  target_price_min DECIMAL(12, 2) NULL,
  target_price_max DECIMAL(12, 2) NULL,
  quality_specification JSON NOT NULL,
  quality_specification_snapshot JSON NULL,
  destination VARCHAR(160) NOT NULL,
  delivery_address JSON NULL,
  region_province_code VARCHAR(10) NULL,
  region_regency_code VARCHAR(10) NULL,
  region_district_code VARCHAR(10) NULL,
  use_service_provider BOOLEAN NOT NULL DEFAULT FALSE,
  deadline DATE NOT NULL,
  required_services JSON NOT NULL,
  notes TEXT NULL,
  status ENUM('draft', 'open', 'partially_fulfilled', 'fulfilled', 'closed', 'cancelled') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_buyer_requests_buyer (buyer_profile_id),
  KEY idx_buyer_requests_status (status),
  KEY idx_buyer_requests_region (region_province_code, region_regency_code, region_district_code),
  CONSTRAINT chk_buyer_requests_target CHECK (target_quantity > 0),
  CONSTRAINT chk_buyer_requests_min CHECK (
    min_request_quantity IS NULL OR (min_request_quantity > 0 AND min_request_quantity <= target_quantity)
  ),
  CONSTRAINT fk_buyer_requests_buyer FOREIGN KEY (buyer_profile_id) REFERENCES buyer_profiles (id),
  CONSTRAINT fk_buyer_requests_province FOREIGN KEY (region_province_code) REFERENCES regions (code),
  CONSTRAINT fk_buyer_requests_regency FOREIGN KEY (region_regency_code) REFERENCES regions (code),
  CONSTRAINT fk_buyer_requests_district FOREIGN KEY (region_district_code) REFERENCES regions (code)
) ENGINE = InnoDB;

-- Pool penampung kontribusi pemasok, 1 RFQ = 1 pool.
CREATE TABLE panen_pools (
  id CHAR(36) NOT NULL,
  buyer_request_id CHAR(36) NOT NULL,
  status ENUM('open', 'target_reached', 'intake_closed', 'in_collection', 'quality_check', 'completed', 'reopened', 'cancelled')
    NOT NULL DEFAULT 'open',
  intake_open BOOLEAN NOT NULL DEFAULT TRUE,
  closed_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_panen_pools_request (buyer_request_id),
  KEY idx_panen_pools_closed_at (closed_at),
  CONSTRAINT fk_panen_pools_request FOREIGN KEY (buyer_request_id) REFERENCES buyer_requests (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- Penugasan Service Provider per request Buyer (v1.1)
-- ----------------------------------------------------------------------------
-- Siapa Mitra yang pegang layanan apa di satu RFQ (1 jenis layanan = 1 mitra).
CREATE TABLE request_service_assignments (
  id CHAR(36) NOT NULL,
  buyer_request_id CHAR(36) NOT NULL,
  service_type VARCHAR(80) NOT NULL,
  provider_profile_id CHAR(36) NOT NULL,
  status ENUM('assigned', 'accepted', 'rejected', 'cancelled') NOT NULL DEFAULT 'assigned',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_request_service_assignment (buyer_request_id, service_type),
  KEY idx_request_service_assignments_provider (provider_profile_id),
  CONSTRAINT fk_request_service_assignments_request FOREIGN KEY (buyer_request_id) REFERENCES buyer_requests (id) ON DELETE CASCADE,
  CONSTRAINT fk_request_service_assignments_provider FOREIGN KEY (provider_profile_id) REFERENCES service_provider_profiles (id)
) ENGINE = InnoDB;

-- Penawaran pemasok ke pool. Kolom pending_* menampung revisi yang belum disetujui pembeli.
CREATE TABLE supplier_offers (
  id CHAR(36) NOT NULL,
  panen_pool_id CHAR(36) NOT NULL,
  supplier_profile_id CHAR(36) NOT NULL,
  offered_quantity DECIMAL(12, 2) NOT NULL,
  accepted_quantity DECIMAL(12, 2) NULL,
  committed_quantity DECIMAL(12, 2) NOT NULL DEFAULT 0,
  proposed_price DECIMAL(12, 2) NULL,
  availability_date DATE NULL,
  initial_quantity DECIMAL(12,2) NULL,
  pending_quantity DECIMAL(12,2) NULL,
  pending_price DECIMAL(12,2) NULL,
  change_decision ENUM('accepted','rejected') NULL,
  notes TEXT NULL,
  rejection_reason TEXT NULL,
  status ENUM(
    'submitted', 'pending_approval', 'accepted', 'rejected', 'committed',
    'harvesting', 'ready_for_pickup', 'partially_received', 'received',
    'cancelled', 'failed'
  ) NOT NULL DEFAULT 'submitted',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_supplier_offers_pool_supplier (panen_pool_id, supplier_profile_id),
  KEY idx_supplier_offers_pool (panen_pool_id),
  KEY idx_supplier_offers_supplier (supplier_profile_id),
  KEY idx_supplier_offers_status (status),
  CONSTRAINT chk_supplier_offers_offered CHECK (offered_quantity > 0),
  CONSTRAINT chk_supplier_offers_accepted CHECK (accepted_quantity IS NULL OR accepted_quantity >= 0),
  CONSTRAINT chk_supplier_offers_committed CHECK (committed_quantity >= 0),
  CONSTRAINT fk_supplier_offers_pool FOREIGN KEY (panen_pool_id) REFERENCES panen_pools (id) ON DELETE CASCADE,
  CONSTRAINT fk_supplier_offers_supplier FOREIGN KEY (supplier_profile_id) REFERENCES supplier_profiles (id)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- PanenProof: batch & inspeksi mutu
-- ----------------------------------------------------------------------------
-- Batch barang fisik yang diterima, dasar untuk inspeksi mutu.
CREATE TABLE supply_batches (
  id CHAR(36) NOT NULL,
  supplier_offer_id CHAR(36) NOT NULL,
  panen_pool_id CHAR(36) NOT NULL,
  supplier_profile_id CHAR(36) NOT NULL,
  batch_code VARCHAR(40) NOT NULL,
  expected_quantity DECIMAL(12, 2) NULL,
  received_quantity DECIMAL(12, 2) NOT NULL DEFAULT 0,
  received_at TIMESTAMP NULL DEFAULT NULL,
  location VARCHAR(190) NULL,
  packaging_condition VARCHAR(160) NULL,
  photos JSON NULL,
  status ENUM('expected', 'received', 'inspection_pending', 'partially_passed', 'passed', 'rejected', 'reinspection_required')
    NOT NULL DEFAULT 'expected',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_supply_batches_code (batch_code),
  KEY idx_supply_batches_pool (panen_pool_id),
  KEY idx_supply_batches_offer (supplier_offer_id),
  CONSTRAINT chk_supply_batches_received CHECK (received_quantity >= 0),
  CONSTRAINT fk_supply_batches_offer FOREIGN KEY (supplier_offer_id) REFERENCES supplier_offers (id),
  CONSTRAINT fk_supply_batches_pool FOREIGN KEY (panen_pool_id) REFERENCES panen_pools (id),
  CONSTRAINT fk_supply_batches_supplier FOREIGN KEY (supplier_profile_id) REFERENCES supplier_profiles (id)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- PanenPartner: layanan, permintaan, penawaran, booking
-- ----------------------------------------------------------------------------
-- Katalog jasa milik Mitra Layanan.
CREATE TABLE service_offerings (
  id CHAR(36) NOT NULL,
  provider_profile_id CHAR(36) NOT NULL,
  service_type VARCHAR(80) NOT NULL,
  name VARCHAR(160) NOT NULL,
  description TEXT NULL,
  capacity DECIMAL(12, 2) NULL,
  capacity_unit VARCHAR(40) NULL,
  coverage_areas VARCHAR(255) NULL,
  indicative_price DECIMAL(14, 2) NULL,
  availability VARCHAR(160) NULL,
  qualification_details TEXT NULL,
  status ENUM('active', 'archived') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_service_offerings_provider (provider_profile_id),
  KEY idx_service_offerings_type (service_type),
  CONSTRAINT fk_service_offerings_provider FOREIGN KEY (provider_profile_id) REFERENCES service_provider_profiles (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- Lokasi operasional Mitra (gudang, hub, dll).
CREATE TABLE service_locations (
  id CHAR(36) NOT NULL,
  provider_profile_id CHAR(36) NOT NULL,
  name VARCHAR(160) NOT NULL,
  address VARCHAR(255) NOT NULL,
  city VARCHAR(80) NOT NULL,
  province VARCHAR(80) NOT NULL,
  country VARCHAR(80) NOT NULL DEFAULT 'Indonesia',
  latitude DECIMAL(10, 6) NULL,
  longitude DECIMAL(10, 6) NULL,
  capacity DECIMAL(12, 2) NULL,
  operating_hours VARCHAR(160) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_service_locations_provider (provider_profile_id),
  CONSTRAINT fk_service_locations_provider FOREIGN KEY (provider_profile_id) REFERENCES service_provider_profiles (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- Permintaan jasa yang menempel ke pool tertentu.
CREATE TABLE service_requests (
  id CHAR(36) NOT NULL,
  panen_pool_id CHAR(36) NOT NULL,
  buyer_profile_id CHAR(36) NOT NULL,
  service_type VARCHAR(80) NOT NULL,
  location VARCHAR(190) NOT NULL,
  required_schedule DATE NULL,
  scope TEXT NULL,
  status ENUM('requested', 'quoted', 'accepted', 'declined', 'cancelled') NOT NULL DEFAULT 'requested',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_service_requests_pool (panen_pool_id),
  KEY idx_service_requests_buyer (buyer_profile_id),
  CONSTRAINT fk_service_requests_pool FOREIGN KEY (panen_pool_id) REFERENCES panen_pools (id) ON DELETE CASCADE,
  CONSTRAINT fk_service_requests_buyer FOREIGN KEY (buyer_profile_id) REFERENCES buyer_profiles (id)
) ENGINE = InnoDB;

-- Penawaran harga dari Mitra untuk satu service request.
CREATE TABLE service_quotations (
  id CHAR(36) NOT NULL,
  service_request_id CHAR(36) NOT NULL,
  provider_profile_id CHAR(36) NOT NULL,
  price DECIMAL(14, 2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'IDR',
  cost_breakdown JSON NULL,
  scope_of_work TEXT NULL,
  proposed_schedule DATE NULL,
  valid_until DATE NULL,
  notes TEXT NULL,
  status ENUM('submitted', 'accepted', 'rejected', 'expired') NOT NULL DEFAULT 'submitted',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_service_quotations_request (service_request_id),
  KEY idx_service_quotations_provider (provider_profile_id),
  CONSTRAINT chk_service_quotations_price CHECK (price >= 0),
  CONSTRAINT fk_service_quotations_request FOREIGN KEY (service_request_id) REFERENCES service_requests (id) ON DELETE CASCADE,
  CONSTRAINT fk_service_quotations_provider FOREIGN KEY (provider_profile_id) REFERENCES service_provider_profiles (id)
) ENGINE = InnoDB;

-- Booking = quotation yang sudah diterima, lalu dikerjakan sampai selesai.
CREATE TABLE service_bookings (
  id CHAR(36) NOT NULL,
  service_request_id CHAR(36) NOT NULL,
  service_quotation_id CHAR(36) NOT NULL,
  provider_profile_id CHAR(36) NOT NULL,
  buyer_profile_id CHAR(36) NOT NULL,
  panen_pool_id CHAR(36) NOT NULL,
  schedule DATE NULL,
  status ENUM('scheduled', 'in_progress', 'report_submitted', 'accepted_by_client', 'completed', 'disputed', 'cancelled')
    NOT NULL DEFAULT 'scheduled',
  payment_status VARCHAR(60) NULL COMMENT 'Informatif saja; tidak ada payment gateway di MVP',
  closed_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_service_bookings_provider (provider_profile_id),
  KEY idx_service_bookings_buyer (buyer_profile_id),
  KEY idx_service_bookings_pool (panen_pool_id),
  KEY idx_service_bookings_closed_at (closed_at),
  CONSTRAINT fk_service_bookings_request FOREIGN KEY (service_request_id) REFERENCES service_requests (id),
  CONSTRAINT fk_service_bookings_quotation FOREIGN KEY (service_quotation_id) REFERENCES service_quotations (id),
  CONSTRAINT fk_service_bookings_provider FOREIGN KEY (provider_profile_id) REFERENCES service_provider_profiles (id),
  CONSTRAINT fk_service_bookings_buyer FOREIGN KEY (buyer_profile_id) REFERENCES buyer_profiles (id),
  CONSTRAINT fk_service_bookings_pool FOREIGN KEY (panen_pool_id) REFERENCES panen_pools (id)
) ENGINE = InnoDB;

-- Hasil cek mutu per batch: berapa lolos, berapa ditolak.
CREATE TABLE quality_inspections (
  id CHAR(36) NOT NULL,
  supply_batch_id CHAR(36) NOT NULL,
  service_booking_id CHAR(36) NULL,
  inspector_user_id CHAR(36) NOT NULL,
  inspection_date TIMESTAMP NOT NULL,
  standard_snapshot JSON NULL,
  passed_quantity DECIMAL(12, 2) NOT NULL DEFAULT 0,
  rejected_quantity DECIMAL(12, 2) NOT NULL DEFAULT 0,
  result ENUM('passed', 'partially_passed', 'rejected') NULL,
  grade VARCHAR(40) NULL,
  photos JSON NULL,
  notes TEXT NULL,
  status ENUM('draft', 'submitted', 'reviewed', 'reinspection_required', 'voided') NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_quality_inspections_batch (supply_batch_id),
  KEY idx_quality_inspections_booking (service_booking_id),
  CONSTRAINT chk_quality_inspections_passed CHECK (passed_quantity >= 0),
  CONSTRAINT chk_quality_inspections_rejected CHECK (rejected_quantity >= 0),
  CONSTRAINT fk_quality_inspections_batch FOREIGN KEY (supply_batch_id) REFERENCES supply_batches (id) ON DELETE CASCADE,
  CONSTRAINT fk_quality_inspections_booking FOREIGN KEY (service_booking_id) REFERENCES service_bookings (id) ON DELETE SET NULL,
  CONSTRAINT fk_quality_inspections_inspector FOREIGN KEY (inspector_user_id) REFERENCES users (id)
) ENGINE = InnoDB;

-- Laporan kerja Mitra untuk satu booking.
CREATE TABLE service_reports (
  id CHAR(36) NOT NULL,
  service_booking_id CHAR(36) NOT NULL,
  submitted_by CHAR(36) NOT NULL,
  report_data JSON NOT NULL,
  attachments JSON NULL,
  status ENUM('draft', 'submitted', 'accepted', 'revision_requested') NOT NULL DEFAULT 'submitted',
  submitted_at TIMESTAMP NULL DEFAULT NULL,
  reviewed_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_service_reports_booking (service_booking_id),
  CONSTRAINT fk_service_reports_booking FOREIGN KEY (service_booking_id) REFERENCES service_bookings (id) ON DELETE CASCADE,
  CONSTRAINT fk_service_reports_submitter FOREIGN KEY (submitted_by) REFERENCES users (id)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- Rating opsional transaksi tertutup (v1.2)
-- ----------------------------------------------------------------------------
-- Rating: nempel ke salah satu saja (offer ATAU booking), dan tidak bisa menilai diri sendiri.
CREATE TABLE ratings (
  id CHAR(36) NOT NULL,
  reviewer_user_id CHAR(36) NOT NULL,
  reviewed_user_id CHAR(36) NOT NULL,
  review_type ENUM('supplier', 'buyer', 'service_provider') NOT NULL,
  related_offer_id CHAR(36) NULL,
  related_booking_id CHAR(36) NULL,
  score TINYINT UNSIGNED NOT NULL,
  message VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_ratings_reviewer_offer (reviewer_user_id, related_offer_id),
  UNIQUE KEY uq_ratings_reviewer_booking (reviewer_user_id, related_booking_id),
  KEY idx_ratings_reviewed (reviewed_user_id, created_at),
  CONSTRAINT chk_ratings_score CHECK (score BETWEEN 1 AND 5),
  CONSTRAINT chk_ratings_self CHECK (reviewer_user_id <> reviewed_user_id),
  CONSTRAINT chk_ratings_activity CHECK ((related_offer_id IS NULL) <> (related_booking_id IS NULL)),
  CONSTRAINT fk_ratings_reviewer FOREIGN KEY (reviewer_user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_ratings_reviewed FOREIGN KEY (reviewed_user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_ratings_offer FOREIGN KEY (related_offer_id) REFERENCES supplier_offers (id) ON DELETE CASCADE,
  CONSTRAINT fk_ratings_booking FOREIGN KEY (related_booking_id) REFERENCES service_bookings (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- Group Chat Buyer dan Supplier (v1.1)
-- ----------------------------------------------------------------------------
-- Ruang chat grup, konteks request/pool boleh kosong (free chat).
CREATE TABLE group_chats (
  id CHAR(36) NOT NULL,
  buyer_request_id CHAR(36) NULL,
  panen_pool_id CHAR(36) NULL,
  title VARCHAR(160) NOT NULL,
  created_by_user_id CHAR(36) NOT NULL,
  status ENUM('open', 'archived') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_group_chats_request (buyer_request_id),
  KEY idx_group_chats_pool (panen_pool_id),
  CONSTRAINT fk_group_chats_request FOREIGN KEY (buyer_request_id) REFERENCES buyer_requests (id) ON DELETE CASCADE,
  CONSTRAINT fk_group_chats_pool FOREIGN KEY (panen_pool_id) REFERENCES panen_pools (id) ON DELETE SET NULL,
  CONSTRAINT fk_group_chats_creator FOREIGN KEY (created_by_user_id) REFERENCES users (id)
) ENGINE = InnoDB;

-- Anggota grup, PK gabungan supaya tidak dobel.
CREATE TABLE group_chat_members (
  chat_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  member_role ENUM('buyer', 'supplier', 'service_provider') NOT NULL,
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (chat_id, user_id),
  KEY idx_group_chat_members_user (user_id),
  CONSTRAINT fk_group_chat_members_chat FOREIGN KEY (chat_id) REFERENCES group_chats (id) ON DELETE CASCADE,
  CONSTRAINT fk_group_chat_members_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- Isi pesan grup, di-index per waktu.
CREATE TABLE group_chat_messages (
  id CHAR(36) NOT NULL,
  chat_id CHAR(36) NOT NULL,
  sender_user_id CHAR(36) NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_group_chat_messages_chat (chat_id, created_at),
  CONSTRAINT fk_group_chat_messages_chat FOREIGN KEY (chat_id) REFERENCES group_chats (id) ON DELETE CASCADE,
  CONSTRAINT fk_group_chat_messages_sender FOREIGN KEY (sender_user_id) REFERENCES users (id)
) ENGINE = InnoDB;

-- Chat 1 lawan 1, group_chat_id boleh NULL untuk DM bebas.
CREATE TABLE private_chats (
  id CHAR(36) NOT NULL,
  group_chat_id CHAR(36) NULL,
  user_one_id CHAR(36) NOT NULL,
  user_two_id CHAR(36) NOT NULL,
  created_by_user_id CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_private_chats_group_pair (group_chat_id, user_one_id, user_two_id),
  KEY idx_private_chats_user_one (user_one_id),
  KEY idx_private_chats_user_two (user_two_id),
  CONSTRAINT chk_private_chats_distinct_users CHECK (user_one_id <> user_two_id),
  CONSTRAINT fk_private_chats_group FOREIGN KEY (group_chat_id) REFERENCES group_chats (id) ON DELETE CASCADE,
  CONSTRAINT fk_private_chats_user_one FOREIGN KEY (user_one_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_private_chats_user_two FOREIGN KEY (user_two_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_private_chats_creator FOREIGN KEY (created_by_user_id) REFERENCES users (id)
) ENGINE = InnoDB;

-- Isi pesan private.
CREATE TABLE private_chat_messages (
  id CHAR(36) NOT NULL,
  chat_id CHAR(36) NOT NULL,
  sender_user_id CHAR(36) NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_private_chat_messages_chat (chat_id, created_at),
  CONSTRAINT fk_private_chat_messages_chat FOREIGN KEY (chat_id) REFERENCES private_chats (id) ON DELETE CASCADE,
  CONSTRAINT fk_private_chat_messages_sender FOREIGN KEY (sender_user_id) REFERENCES users (id)
) ENGINE = InnoDB;
