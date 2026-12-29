-- ============================================================================
-- PanenBridge — Skema database MVP (PostgreSQL 15+ / Supabase)
-- ----------------------------------------------------------------------------
-- Padanan PostgreSQL dari database/schema.sql (MySQL 8+).
--
-- Cara pakai di Supabase:
--   1. Buka Supabase Dashboard > SQL Editor > New query.
--   2. Tempel seluruh isi file ini, lalu klik Run.
--   3. Lanjutkan dengan database/seed_postgre.sql untuk data demo.
--
-- Atau lewat psql:
--   psql "$DATABASE_URL" -f database/schema_postgre.sql
--
-- Catatan:
--   - Semua objek dibuat di schema `public` (schema bawaan Supabase).
--   - Kolom id memakai tipe UUID dengan default gen_random_uuid().
--   - Enum MySQL dikonversi menjadi tipe ENUM native PostgreSQL.
--   - Kolom JSON MySQL dikonversi menjadi JSONB.
--   - `ON UPDATE CURRENT_TIMESTAMP` diganti trigger `set_updated_at()`.
--   - File ini idempoten: aman dijalankan ulang (objek lama akan dihapus).
--   - Aplikasi tetap memakai tabel `users`/`sessions` sendiri, bukan
--     Supabase Auth, sehingga skema ini tidak bergantung pada `auth.users`.
-- ============================================================================

SET search_path TO public;

-- ----------------------------------------------------------------------------
-- Bersihkan objek lama (urutan terbalik dari dependensi)
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS set_updated_at() CASCADE;

DROP TABLE IF EXISTS group_chat_messages CASCADE;
DROP TABLE IF EXISTS group_chat_members CASCADE;
DROP TABLE IF EXISTS group_chats CASCADE;
DROP TABLE IF EXISTS ratings CASCADE;
DROP TABLE IF EXISTS service_reports CASCADE;
DROP TABLE IF EXISTS quality_inspections CASCADE;
DROP TABLE IF EXISTS service_bookings CASCADE;
DROP TABLE IF EXISTS service_quotations CASCADE;
DROP TABLE IF EXISTS service_requests CASCADE;
DROP TABLE IF EXISTS service_locations CASCADE;
DROP TABLE IF EXISTS service_offerings CASCADE;
DROP TABLE IF EXISTS supply_batches CASCADE;
DROP TABLE IF EXISTS supplier_offers CASCADE;
DROP TABLE IF EXISTS request_service_assignments CASCADE;
DROP TABLE IF EXISTS panen_pools CASCADE;
DROP TABLE IF EXISTS buyer_addresses CASCADE;
DROP TABLE IF EXISTS buyer_requests CASCADE;
DROP TABLE IF EXISTS service_provider_profiles CASCADE;
DROP TABLE IF EXISTS supplier_profiles CASCADE;
DROP TABLE IF EXISTS buyer_profiles CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS regions CASCADE;

DROP TYPE IF EXISTS group_chat_member_role CASCADE;
DROP TYPE IF EXISTS group_chat_status CASCADE;
DROP TYPE IF EXISTS review_type CASCADE;
DROP TYPE IF EXISTS report_status CASCADE;
DROP TYPE IF EXISTS inspection_status CASCADE;
DROP TYPE IF EXISTS inspection_result CASCADE;
DROP TYPE IF EXISTS booking_status CASCADE;
DROP TYPE IF EXISTS quotation_status CASCADE;
DROP TYPE IF EXISTS service_request_status CASCADE;
DROP TYPE IF EXISTS offering_status CASCADE;
DROP TYPE IF EXISTS supply_batch_status CASCADE;
DROP TYPE IF EXISTS supplier_offer_status CASCADE;
DROP TYPE IF EXISTS change_decision CASCADE;
DROP TYPE IF EXISTS assignment_status CASCADE;
DROP TYPE IF EXISTS panen_pool_status CASCADE;
DROP TYPE IF EXISTS buyer_request_status CASCADE;
DROP TYPE IF EXISTS region_level CASCADE;
DROP TYPE IF EXISTS verification_status CASCADE;
DROP TYPE IF EXISTS account_status CASCADE;
DROP TYPE IF EXISTS user_role CASCADE;

-- ----------------------------------------------------------------------------
-- Tipe ENUM
-- ----------------------------------------------------------------------------
CREATE TYPE user_role AS ENUM ('buyer', 'supplier', 'service_provider', 'admin');
CREATE TYPE account_status AS ENUM ('active', 'suspended');
CREATE TYPE verification_status AS ENUM ('unverified', 'pending', 'verified', 'rejected');
CREATE TYPE region_level AS ENUM ('province', 'regency', 'district');
CREATE TYPE buyer_request_status AS ENUM (
  'draft', 'open', 'partially_fulfilled', 'fulfilled', 'closed', 'cancelled'
);
CREATE TYPE panen_pool_status AS ENUM (
  'open', 'target_reached', 'intake_closed', 'in_collection',
  'quality_check', 'completed', 'reopened', 'cancelled'
);
CREATE TYPE assignment_status AS ENUM ('assigned', 'accepted', 'rejected', 'cancelled');
CREATE TYPE change_decision AS ENUM ('accepted', 'rejected');
CREATE TYPE supplier_offer_status AS ENUM (
  'submitted', 'pending_approval', 'accepted', 'rejected', 'committed',
  'harvesting', 'ready_for_pickup', 'partially_received', 'received',
  'cancelled', 'failed'
);
CREATE TYPE supply_batch_status AS ENUM (
  'expected', 'received', 'inspection_pending', 'partially_passed',
  'passed', 'rejected', 'reinspection_required'
);
CREATE TYPE offering_status AS ENUM ('active', 'archived');
CREATE TYPE service_request_status AS ENUM ('requested', 'quoted', 'accepted', 'declined', 'cancelled');
CREATE TYPE quotation_status AS ENUM ('submitted', 'accepted', 'rejected', 'expired');
CREATE TYPE booking_status AS ENUM (
  'scheduled', 'in_progress', 'report_submitted', 'accepted_by_client',
  'completed', 'disputed', 'cancelled'
);
CREATE TYPE inspection_result AS ENUM ('passed', 'partially_passed', 'rejected');
CREATE TYPE inspection_status AS ENUM (
  'draft', 'submitted', 'reviewed', 'reinspection_required', 'voided'
);
CREATE TYPE report_status AS ENUM ('draft', 'submitted', 'accepted', 'revision_requested');
CREATE TYPE review_type AS ENUM ('supplier', 'buyer', 'service_provider');
CREATE TYPE group_chat_status AS ENUM ('open', 'archived');
CREATE TYPE group_chat_member_role AS ENUM ('buyer', 'supplier', 'service_provider');

-- ----------------------------------------------------------------------------
-- Fungsi trigger untuk memperbarui `updated_at` saat UPDATE
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- Akun & sesi
-- ----------------------------------------------------------------------------
CREATE TABLE users (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role user_role NOT NULL,
  account_status account_status NOT NULL DEFAULT 'active',
  email_verified_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_pkey PRIMARY KEY (id),
  CONSTRAINT uq_users_email UNIQUE (email)
);

CREATE TABLE sessions (
  id CHAR(64) NOT NULL, -- SHA-256 hex dari token sesi (token asli hanya di cookie)
  user_id UUID NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT sessions_pkey PRIMARY KEY (id),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_sessions_user ON sessions (user_id);
CREATE INDEX idx_sessions_expires ON sessions (expires_at);

-- ----------------------------------------------------------------------------
-- Referensi wilayah Indonesia (v1.1)
-- ----------------------------------------------------------------------------
CREATE TABLE regions (
  code VARCHAR(10) NOT NULL,
  name VARCHAR(120) NOT NULL,
  level region_level NOT NULL,
  parent_code VARCHAR(10) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT regions_pkey PRIMARY KEY (code),
  CONSTRAINT fk_regions_parent FOREIGN KEY (parent_code)
    REFERENCES regions (code)
);

CREATE INDEX idx_regions_level ON regions (level);
CREATE INDEX idx_regions_parent ON regions (parent_code);

-- ----------------------------------------------------------------------------
-- Profil per peran
-- ----------------------------------------------------------------------------
CREATE TABLE buyer_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  company_name VARCHAR(160) NOT NULL,
  country VARCHAR(80) NOT NULL,
  business_type VARCHAR(80) NOT NULL,
  contact_person VARCHAR(120) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  address VARCHAR(255) NOT NULL,
  verification_status verification_status NOT NULL DEFAULT 'unverified',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT buyer_profiles_pkey PRIMARY KEY (id),
  CONSTRAINT uq_buyer_profiles_user UNIQUE (user_id),
  CONSTRAINT fk_buyer_profiles_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE supplier_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  supplier_name VARCHAR(160) NOT NULL,
  supplier_type VARCHAR(80) NOT NULL,
  location VARCHAR(160) NOT NULL,
  contact_person VARCHAR(120) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  estimated_capacity NUMERIC(12, 2) NULL,
  capacity_unit VARCHAR(16) NOT NULL DEFAULT 'kg',
  verification_status verification_status NOT NULL DEFAULT 'unverified',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT supplier_profiles_pkey PRIMARY KEY (id),
  CONSTRAINT uq_supplier_profiles_user UNIQUE (user_id),
  CONSTRAINT fk_supplier_profiles_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE service_provider_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  company_name VARCHAR(160) NOT NULL,
  contact_person VARCHAR(120) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  description TEXT NULL,
  verification_status verification_status NOT NULL DEFAULT 'unverified',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT service_provider_profiles_pkey PRIMARY KEY (id),
  CONSTRAINT uq_provider_profiles_user UNIQUE (user_id),
  CONSTRAINT fk_provider_profiles_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- PanenPool: RFQ -> pool -> offer
-- ----------------------------------------------------------------------------
CREATE TABLE buyer_addresses (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  buyer_profile_id UUID NOT NULL,
  label VARCHAR(60) NOT NULL,
  address JSONB NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT buyer_addresses_pkey PRIMARY KEY (id),
  CONSTRAINT fk_buyer_addresses_buyer FOREIGN KEY (buyer_profile_id)
    REFERENCES buyer_profiles (id) ON DELETE CASCADE
);

CREATE INDEX idx_buyer_addresses_buyer ON buyer_addresses (buyer_profile_id);

CREATE TABLE buyer_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  buyer_profile_id UUID NOT NULL,
  title VARCHAR(160) NOT NULL,
  target_quantity NUMERIC(12, 2) NOT NULL,
  min_request_quantity NUMERIC(12, 2) NULL,
  unit VARCHAR(16) NOT NULL DEFAULT 'kg',
  target_price_min NUMERIC(12, 2) NULL,
  target_price_max NUMERIC(12, 2) NULL,
  quality_specification JSONB NOT NULL,
  quality_specification_snapshot JSONB NULL,
  destination VARCHAR(160) NOT NULL,
  delivery_address JSONB NULL,
  region_province_code VARCHAR(10) NULL,
  region_regency_code VARCHAR(10) NULL,
  region_district_code VARCHAR(10) NULL,
  use_service_provider BOOLEAN NOT NULL DEFAULT FALSE,
  deadline DATE NOT NULL,
  required_services JSONB NOT NULL,
  notes TEXT NULL,
  status buyer_request_status NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT buyer_requests_pkey PRIMARY KEY (id),
  CONSTRAINT chk_buyer_requests_target CHECK (target_quantity > 0),
  CONSTRAINT chk_buyer_requests_min CHECK (
    min_request_quantity IS NULL
    OR (min_request_quantity > 0 AND min_request_quantity <= target_quantity)
  ),
  CONSTRAINT fk_buyer_requests_buyer FOREIGN KEY (buyer_profile_id)
    REFERENCES buyer_profiles (id),
  CONSTRAINT fk_buyer_requests_province FOREIGN KEY (region_province_code)
    REFERENCES regions (code),
  CONSTRAINT fk_buyer_requests_regency FOREIGN KEY (region_regency_code)
    REFERENCES regions (code),
  CONSTRAINT fk_buyer_requests_district FOREIGN KEY (region_district_code)
    REFERENCES regions (code)
);

CREATE INDEX idx_buyer_requests_buyer ON buyer_requests (buyer_profile_id);
CREATE INDEX idx_buyer_requests_status ON buyer_requests (status);
CREATE INDEX idx_buyer_requests_region
  ON buyer_requests (region_province_code, region_regency_code, region_district_code);

CREATE TABLE panen_pools (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  buyer_request_id UUID NOT NULL,
  status panen_pool_status NOT NULL DEFAULT 'open',
  intake_open BOOLEAN NOT NULL DEFAULT TRUE,
  closed_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT panen_pools_pkey PRIMARY KEY (id),
  CONSTRAINT uq_panen_pools_request UNIQUE (buyer_request_id),
  CONSTRAINT fk_panen_pools_request FOREIGN KEY (buyer_request_id)
    REFERENCES buyer_requests (id) ON DELETE CASCADE
);

CREATE INDEX idx_panen_pools_closed_at ON panen_pools (closed_at);

-- ----------------------------------------------------------------------------
-- Penugasan Service Provider per request Buyer (v1.1)
-- ----------------------------------------------------------------------------
CREATE TABLE request_service_assignments (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  buyer_request_id UUID NOT NULL,
  service_type VARCHAR(80) NOT NULL,
  provider_profile_id UUID NOT NULL,
  status assignment_status NOT NULL DEFAULT 'assigned',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT request_service_assignments_pkey PRIMARY KEY (id),
  CONSTRAINT uq_request_service_assignment UNIQUE (buyer_request_id, service_type),
  CONSTRAINT fk_request_service_assignments_request FOREIGN KEY (buyer_request_id)
    REFERENCES buyer_requests (id) ON DELETE CASCADE,
  CONSTRAINT fk_request_service_assignments_provider FOREIGN KEY (provider_profile_id)
    REFERENCES service_provider_profiles (id)
);

CREATE INDEX idx_request_service_assignments_provider
  ON request_service_assignments (provider_profile_id);

CREATE TABLE supplier_offers (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  panen_pool_id UUID NOT NULL,
  supplier_profile_id UUID NOT NULL,
  offered_quantity NUMERIC(12, 2) NOT NULL,
  accepted_quantity NUMERIC(12, 2) NULL,
  committed_quantity NUMERIC(12, 2) NOT NULL DEFAULT 0,
  proposed_price NUMERIC(12, 2) NULL,
  availability_date DATE NULL,
  initial_quantity NUMERIC(12, 2) NULL,
  pending_quantity NUMERIC(12, 2) NULL,
  pending_price NUMERIC(12, 2) NULL,
  change_decision change_decision NULL,
  notes TEXT NULL,
  rejection_reason TEXT NULL,
  status supplier_offer_status NOT NULL DEFAULT 'submitted',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT supplier_offers_pkey PRIMARY KEY (id),
  CONSTRAINT uniq_supplier_offers_pool_supplier UNIQUE (panen_pool_id, supplier_profile_id),
  CONSTRAINT chk_supplier_offers_offered CHECK (offered_quantity > 0),
  CONSTRAINT chk_supplier_offers_accepted CHECK (
    accepted_quantity IS NULL OR accepted_quantity >= 0
  ),
  CONSTRAINT chk_supplier_offers_committed CHECK (committed_quantity >= 0),
  CONSTRAINT fk_supplier_offers_pool FOREIGN KEY (panen_pool_id)
    REFERENCES panen_pools (id) ON DELETE CASCADE,
  CONSTRAINT fk_supplier_offers_supplier FOREIGN KEY (supplier_profile_id)
    REFERENCES supplier_profiles (id)
);

CREATE INDEX idx_supplier_offers_pool ON supplier_offers (panen_pool_id);
CREATE INDEX idx_supplier_offers_supplier ON supplier_offers (supplier_profile_id);
CREATE INDEX idx_supplier_offers_status ON supplier_offers (status);

-- ----------------------------------------------------------------------------
-- PanenProof: batch & inspeksi mutu
-- ----------------------------------------------------------------------------
CREATE TABLE supply_batches (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  supplier_offer_id UUID NOT NULL,
  panen_pool_id UUID NOT NULL,
  supplier_profile_id UUID NOT NULL,
  batch_code VARCHAR(40) NOT NULL,
  expected_quantity NUMERIC(12, 2) NULL,
  received_quantity NUMERIC(12, 2) NOT NULL DEFAULT 0,
  received_at TIMESTAMPTZ NULL DEFAULT NULL,
  location VARCHAR(190) NULL,
  packaging_condition VARCHAR(160) NULL,
  photos JSONB NULL,
  status supply_batch_status NOT NULL DEFAULT 'expected',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT supply_batches_pkey PRIMARY KEY (id),
  CONSTRAINT uq_supply_batches_code UNIQUE (batch_code),
  CONSTRAINT chk_supply_batches_received CHECK (received_quantity >= 0),
  CONSTRAINT fk_supply_batches_offer FOREIGN KEY (supplier_offer_id)
    REFERENCES supplier_offers (id),
  CONSTRAINT fk_supply_batches_pool FOREIGN KEY (panen_pool_id)
    REFERENCES panen_pools (id),
  CONSTRAINT fk_supply_batches_supplier FOREIGN KEY (supplier_profile_id)
    REFERENCES supplier_profiles (id)
);

CREATE INDEX idx_supply_batches_pool ON supply_batches (panen_pool_id);
CREATE INDEX idx_supply_batches_offer ON supply_batches (supplier_offer_id);

-- ----------------------------------------------------------------------------
-- PanenPartner: layanan, permintaan, penawaran, booking
-- ----------------------------------------------------------------------------
CREATE TABLE service_offerings (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  provider_profile_id UUID NOT NULL,
  service_type VARCHAR(80) NOT NULL,
  name VARCHAR(160) NOT NULL,
  description TEXT NULL,
  capacity NUMERIC(12, 2) NULL,
  capacity_unit VARCHAR(40) NULL,
  coverage_areas VARCHAR(255) NULL,
  indicative_price NUMERIC(14, 2) NULL,
  availability VARCHAR(160) NULL,
  qualification_details TEXT NULL,
  status offering_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT service_offerings_pkey PRIMARY KEY (id),
  CONSTRAINT fk_service_offerings_provider FOREIGN KEY (provider_profile_id)
    REFERENCES service_provider_profiles (id) ON DELETE CASCADE
);

CREATE INDEX idx_service_offerings_provider ON service_offerings (provider_profile_id);
CREATE INDEX idx_service_offerings_type ON service_offerings (service_type);

CREATE TABLE service_locations (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  provider_profile_id UUID NOT NULL,
  name VARCHAR(160) NOT NULL,
  address VARCHAR(255) NOT NULL,
  city VARCHAR(80) NOT NULL,
  province VARCHAR(80) NOT NULL,
  country VARCHAR(80) NOT NULL DEFAULT 'Indonesia',
  latitude NUMERIC(10, 6) NULL,
  longitude NUMERIC(10, 6) NULL,
  capacity NUMERIC(12, 2) NULL,
  operating_hours VARCHAR(160) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT service_locations_pkey PRIMARY KEY (id),
  CONSTRAINT fk_service_locations_provider FOREIGN KEY (provider_profile_id)
    REFERENCES service_provider_profiles (id) ON DELETE CASCADE
);

CREATE INDEX idx_service_locations_provider ON service_locations (provider_profile_id);

CREATE TABLE service_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  panen_pool_id UUID NOT NULL,
  buyer_profile_id UUID NOT NULL,
  service_type VARCHAR(80) NOT NULL,
  location VARCHAR(190) NOT NULL,
  required_schedule DATE NULL,
  scope TEXT NULL,
  status service_request_status NOT NULL DEFAULT 'requested',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT service_requests_pkey PRIMARY KEY (id),
  CONSTRAINT fk_service_requests_pool FOREIGN KEY (panen_pool_id)
    REFERENCES panen_pools (id) ON DELETE CASCADE,
  CONSTRAINT fk_service_requests_buyer FOREIGN KEY (buyer_profile_id)
    REFERENCES buyer_profiles (id)
);

CREATE INDEX idx_service_requests_pool ON service_requests (panen_pool_id);
CREATE INDEX idx_service_requests_buyer ON service_requests (buyer_profile_id);

CREATE TABLE service_quotations (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  service_request_id UUID NOT NULL,
  provider_profile_id UUID NOT NULL,
  price NUMERIC(14, 2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'IDR',
  cost_breakdown JSONB NULL,
  scope_of_work TEXT NULL,
  proposed_schedule DATE NULL,
  valid_until DATE NULL,
  notes TEXT NULL,
  status quotation_status NOT NULL DEFAULT 'submitted',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT service_quotations_pkey PRIMARY KEY (id),
  CONSTRAINT chk_service_quotations_price CHECK (price >= 0),
  CONSTRAINT fk_service_quotations_request FOREIGN KEY (service_request_id)
    REFERENCES service_requests (id) ON DELETE CASCADE,
  CONSTRAINT fk_service_quotations_provider FOREIGN KEY (provider_profile_id)
    REFERENCES service_provider_profiles (id)
);

CREATE INDEX idx_service_quotations_request ON service_quotations (service_request_id);
CREATE INDEX idx_service_quotations_provider ON service_quotations (provider_profile_id);

CREATE TABLE service_bookings (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  service_request_id UUID NOT NULL,
  service_quotation_id UUID NOT NULL,
  provider_profile_id UUID NOT NULL,
  buyer_profile_id UUID NOT NULL,
  panen_pool_id UUID NOT NULL,
  schedule DATE NULL,
  status booking_status NOT NULL DEFAULT 'scheduled',
  payment_status VARCHAR(60) NULL, -- Informatif saja; tidak ada payment gateway di MVP
  closed_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT service_bookings_pkey PRIMARY KEY (id),
  CONSTRAINT fk_service_bookings_request FOREIGN KEY (service_request_id)
    REFERENCES service_requests (id),
  CONSTRAINT fk_service_bookings_quotation FOREIGN KEY (service_quotation_id)
    REFERENCES service_quotations (id),
  CONSTRAINT fk_service_bookings_provider FOREIGN KEY (provider_profile_id)
    REFERENCES service_provider_profiles (id),
  CONSTRAINT fk_service_bookings_buyer FOREIGN KEY (buyer_profile_id)
    REFERENCES buyer_profiles (id),
  CONSTRAINT fk_service_bookings_pool FOREIGN KEY (panen_pool_id)
    REFERENCES panen_pools (id)
);

CREATE INDEX idx_service_bookings_provider ON service_bookings (provider_profile_id);
CREATE INDEX idx_service_bookings_buyer ON service_bookings (buyer_profile_id);
CREATE INDEX idx_service_bookings_pool ON service_bookings (panen_pool_id);
CREATE INDEX idx_service_bookings_closed_at ON service_bookings (closed_at);

CREATE TABLE quality_inspections (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  supply_batch_id UUID NOT NULL,
  service_booking_id UUID NULL,
  inspector_user_id UUID NOT NULL,
  inspection_date TIMESTAMPTZ NOT NULL,
  standard_snapshot JSONB NULL,
  passed_quantity NUMERIC(12, 2) NOT NULL DEFAULT 0,
  rejected_quantity NUMERIC(12, 2) NOT NULL DEFAULT 0,
  result inspection_result NULL,
  grade VARCHAR(40) NULL,
  photos JSONB NULL,
  notes TEXT NULL,
  status inspection_status NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT quality_inspections_pkey PRIMARY KEY (id),
  CONSTRAINT chk_quality_inspections_passed CHECK (passed_quantity >= 0),
  CONSTRAINT chk_quality_inspections_rejected CHECK (rejected_quantity >= 0),
  CONSTRAINT fk_quality_inspections_batch FOREIGN KEY (supply_batch_id)
    REFERENCES supply_batches (id) ON DELETE CASCADE,
  CONSTRAINT fk_quality_inspections_booking FOREIGN KEY (service_booking_id)
    REFERENCES service_bookings (id) ON DELETE SET NULL,
  CONSTRAINT fk_quality_inspections_inspector FOREIGN KEY (inspector_user_id)
    REFERENCES users (id)
);

CREATE INDEX idx_quality_inspections_batch ON quality_inspections (supply_batch_id);
CREATE INDEX idx_quality_inspections_booking ON quality_inspections (service_booking_id);

CREATE TABLE service_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  service_booking_id UUID NOT NULL,
  submitted_by UUID NOT NULL,
  report_data JSONB NOT NULL,
  attachments JSONB NULL,
  status report_status NOT NULL DEFAULT 'submitted',
  submitted_at TIMESTAMPTZ NULL DEFAULT NULL,
  reviewed_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT service_reports_pkey PRIMARY KEY (id),
  CONSTRAINT fk_service_reports_booking FOREIGN KEY (service_booking_id)
    REFERENCES service_bookings (id) ON DELETE CASCADE,
  CONSTRAINT fk_service_reports_submitter FOREIGN KEY (submitted_by)
    REFERENCES users (id)
);

CREATE INDEX idx_service_reports_booking ON service_reports (service_booking_id);

-- ----------------------------------------------------------------------------
-- Rating opsional transaksi tertutup (v1.2)
-- ----------------------------------------------------------------------------
CREATE TABLE ratings (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  reviewer_user_id UUID NOT NULL,
  reviewed_user_id UUID NOT NULL,
  review_type review_type NOT NULL,
  related_offer_id UUID NULL,
  related_booking_id UUID NULL,
  score SMALLINT NOT NULL,
  message VARCHAR(500) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT ratings_pkey PRIMARY KEY (id),
  CONSTRAINT uq_ratings_reviewer_offer UNIQUE (reviewer_user_id, related_offer_id),
  CONSTRAINT uq_ratings_reviewer_booking UNIQUE (reviewer_user_id, related_booking_id),
  CONSTRAINT chk_ratings_score CHECK (score BETWEEN 1 AND 5),
  CONSTRAINT chk_ratings_self CHECK (reviewer_user_id <> reviewed_user_id),
  CONSTRAINT chk_ratings_activity CHECK (
    (related_offer_id IS NULL) <> (related_booking_id IS NULL)
  ),
  CONSTRAINT fk_ratings_reviewer FOREIGN KEY (reviewer_user_id)
    REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_ratings_reviewed FOREIGN KEY (reviewed_user_id)
    REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_ratings_offer FOREIGN KEY (related_offer_id)
    REFERENCES supplier_offers (id) ON DELETE CASCADE,
  CONSTRAINT fk_ratings_booking FOREIGN KEY (related_booking_id)
    REFERENCES service_bookings (id) ON DELETE CASCADE
);

CREATE INDEX idx_ratings_reviewed ON ratings (reviewed_user_id, created_at);

-- ----------------------------------------------------------------------------
-- Group Chat Buyer dan Supplier (v1.1)
-- ----------------------------------------------------------------------------
CREATE TABLE group_chats (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  buyer_request_id UUID NOT NULL,
  panen_pool_id UUID NULL,
  title VARCHAR(160) NOT NULL,
  created_by_user_id UUID NOT NULL,
  status group_chat_status NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT group_chats_pkey PRIMARY KEY (id),
  CONSTRAINT fk_group_chats_request FOREIGN KEY (buyer_request_id)
    REFERENCES buyer_requests (id) ON DELETE CASCADE,
  CONSTRAINT fk_group_chats_pool FOREIGN KEY (panen_pool_id)
    REFERENCES panen_pools (id) ON DELETE SET NULL,
  CONSTRAINT fk_group_chats_creator FOREIGN KEY (created_by_user_id)
    REFERENCES users (id)
);

CREATE INDEX idx_group_chats_request ON group_chats (buyer_request_id);
CREATE INDEX idx_group_chats_pool ON group_chats (panen_pool_id);

CREATE TABLE group_chat_members (
  chat_id UUID NOT NULL,
  user_id UUID NOT NULL,
  member_role group_chat_member_role NOT NULL,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT group_chat_members_pkey PRIMARY KEY (chat_id, user_id),
  CONSTRAINT fk_group_chat_members_chat FOREIGN KEY (chat_id)
    REFERENCES group_chats (id) ON DELETE CASCADE,
  CONSTRAINT fk_group_chat_members_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_group_chat_members_user ON group_chat_members (user_id);

CREATE TABLE group_chat_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  chat_id UUID NOT NULL,
  sender_user_id UUID NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT group_chat_messages_pkey PRIMARY KEY (id),
  CONSTRAINT fk_group_chat_messages_chat FOREIGN KEY (chat_id)
    REFERENCES group_chats (id) ON DELETE CASCADE,
  CONSTRAINT fk_group_chat_messages_sender FOREIGN KEY (sender_user_id)
    REFERENCES users (id)
);

CREATE INDEX idx_group_chat_messages_chat ON group_chat_messages (chat_id, created_at);

-- ----------------------------------------------------------------------------
-- Trigger `updated_at` otomatis untuk semua tabel yang memiliki kolom tersebut
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'users',
    'buyer_profiles',
    'supplier_profiles',
    'service_provider_profiles',
    'buyer_addresses',
    'buyer_requests',
    'panen_pools',
    'request_service_assignments',
    'supplier_offers',
    'supply_batches',
    'service_offerings',
    'service_requests',
    'service_quotations',
    'service_bookings',
    'quality_inspections',
    'service_reports',
    'ratings',
    'group_chats'
  ] LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%1$s_updated_at BEFORE UPDATE ON %1$I '
      'FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
      tbl
    );
  END LOOP;
END;
$$;

-- ============================================================================
-- Selesai. Jalankan database/seed_postgre.sql untuk mengisi data demo.
-- ============================================================================
