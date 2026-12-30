/* Schema Drizzle semua tabel MySQL PanenBridge; sumber tipe row di server. */
import { randomUUID } from 'node:crypto'
import type { AnyMySqlColumn } from 'drizzle-orm/mysql-core'
import {
  boolean,
  char,
  check,
  date,
  decimal,
  index,
  json,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  text,
  timestamp,
  tinyint,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core'
import { sql } from 'drizzle-orm'
import type { DeliveryAddress } from '../../shared/address.js'

/* primary key UUID, di-generate di app */
const uuidPk = () =>
  char('id', { length: 36 })
    .primaryKey()
    .$defaultFn(() => randomUUID())

/* kolom created_at/updated_at yang dipakai berulang */
const timestamps = {
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
}

/* akun login semua role */
export const users = mysqlTable('users', {
  id: uuidPk(),
  name: varchar('name', { length: 120 }).notNull(),
  email: varchar('email', { length: 190 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  role: mysqlEnum('role', ['buyer', 'supplier', 'service_provider', 'admin']).notNull(),
  accountStatus: mysqlEnum('account_status', ['active', 'suspended']).notNull().default('active'),
  emailVerifiedAt: timestamp('email_verified_at'),
  ...timestamps,
})

/* session login; id = hash token */
export const sessions = mysqlTable(
  'sessions',
  {
    id: char('id', { length: 64 }).primaryKey(),
    userId: char('user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_sessions_user').on(table.userId),
    index('idx_sessions_expires').on(table.expiresAt),
  ],
)

/* status verifikasi, dipakai di tiga tabel profil */
const verificationStatus = () =>
  mysqlEnum('verification_status', ['unverified', 'pending', 'verified', 'rejected'])

/* profil perusahaan buyer */
export const buyerProfiles = mysqlTable('buyer_profiles', {
  id: uuidPk(),
  userId: char('user_id', { length: 36 })
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  companyName: varchar('company_name', { length: 160 }).notNull(),
  country: varchar('country', { length: 80 }).notNull(),
  businessType: varchar('business_type', { length: 80 }).notNull(),
  contactPerson: varchar('contact_person', { length: 120 }).notNull(),
  phone: varchar('phone', { length: 40 }).notNull(),
  address: varchar('address', { length: 255 }).notNull(),
  verificationStatus: verificationStatus().notNull().default('unverified'),
  ...timestamps,
})

/* profil pemasok + estimasi kapasitas */
export const supplierProfiles = mysqlTable('supplier_profiles', {
  id: uuidPk(),
  userId: char('user_id', { length: 36 })
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  supplierName: varchar('supplier_name', { length: 160 }).notNull(),
  supplierType: varchar('supplier_type', { length: 80 }).notNull(),
  location: varchar('location', { length: 160 }).notNull(),
  contactPerson: varchar('contact_person', { length: 120 }).notNull(),
  phone: varchar('phone', { length: 40 }).notNull(),
  estimatedCapacity: decimal('estimated_capacity', { precision: 12, scale: 2, mode: 'number' }),
  capacityUnit: varchar('capacity_unit', { length: 16 }).notNull().default('kg'),
  verificationStatus: verificationStatus().notNull().default('unverified'),
  ...timestamps,
})

/* profil mitra layanan (QC, logistik, dll) */
export const serviceProviderProfiles = mysqlTable('service_provider_profiles', {
  id: uuidPk(),
  userId: char('user_id', { length: 36 })
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  companyName: varchar('company_name', { length: 160 }).notNull(),
  contactPerson: varchar('contact_person', { length: 120 }).notNull(),
  phone: varchar('phone', { length: 40 }).notNull(),
  description: text('description'),
  verificationStatus: verificationStatus().notNull().default('unverified'),
  ...timestamps,
})

/* master wilayah, hirarki lewat parent_code */
export const regions = mysqlTable(
  'regions',
  {
    code: varchar('code', { length: 10 }).primaryKey(),
    name: varchar('name', { length: 120 }).notNull(),
    level: mysqlEnum('level', ['province', 'regency', 'district']).notNull(),
    parentCode: varchar('parent_code', { length: 10 }).references((): AnyMySqlColumn => regions.code),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_regions_level').on(table.level), index('idx_regions_parent').on(table.parentCode)],
)

/* RFQ dari buyer, awal semua transaksi */
export const buyerRequests = mysqlTable(
  'buyer_requests',
  {
    id: uuidPk(),
    buyerProfileId: char('buyer_profile_id', { length: 36 })
      .notNull()
      .references(() => buyerProfiles.id),
    title: varchar('title', { length: 160 }).notNull(),
    targetQuantity: decimal('target_quantity', { precision: 12, scale: 2, mode: 'number' }).notNull(),
    minRequestQuantity: decimal('min_request_quantity', { precision: 12, scale: 2, mode: 'number' }),
    unit: varchar('unit', { length: 16 }).notNull().default('kg'),
    targetPriceMin: decimal('target_price_min', { precision: 12, scale: 2, mode: 'number' }),
    targetPriceMax: decimal('target_price_max', { precision: 12, scale: 2, mode: 'number' }),
    qualitySpecification: json('quality_specification').$type<Record<string, string>>().notNull(),
    qualitySpecificationSnapshot: json('quality_specification_snapshot').$type<Record<string, string>>(),
    destination: varchar('destination', { length: 160 }).notNull(),
    /** Alamat penuh; `destination` hanya ringkasan publik. Null pada data lama. */
    deliveryAddress: json('delivery_address').$type<DeliveryAddress>(),
    regionProvinceCode: varchar('region_province_code', { length: 10 }).references(() => regions.code),
    regionRegencyCode: varchar('region_regency_code', { length: 10 }).references(() => regions.code),
    regionDistrictCode: varchar('region_district_code', { length: 10 }).references(() => regions.code),
    useServiceProvider: boolean('use_service_provider').notNull().default(false),
    deadline: date('deadline', { mode: 'string' }).notNull(),
    requiredServices: json('required_services').$type<string[]>().notNull(),
    notes: text('notes'),
    status: mysqlEnum('status', ['draft', 'open', 'partially_fulfilled', 'fulfilled', 'closed', 'cancelled'])
      .notNull()
      .default('open'),
    ...timestamps,
  },
  (table) => [
    index('idx_buyer_requests_buyer').on(table.buyerProfileId),
    index('idx_buyer_requests_status').on(table.status),
    index('idx_buyer_requests_region').on(
      table.regionProvinceCode,
      table.regionRegencyCode,
      table.regionDistrictCode,
    ),
  ],
)

/* address book buyer */
export const buyerAddresses = mysqlTable(
  'buyer_addresses',
  {
    id: uuidPk(),
    buyerProfileId: char('buyer_profile_id', { length: 36 })
      .notNull()
      .references(() => buyerProfiles.id, { onDelete: 'cascade' }),
    label: varchar('label', { length: 60 }).notNull(),
    address: json('address').$type<DeliveryAddress>().notNull(),
    isDefault: boolean('is_default').notNull().default(false),
    ...timestamps,
  },
  (table) => [index('idx_buyer_addresses_buyer').on(table.buyerProfileId)],
)

/* pool pengumpulan pasokan, satu per request (lihat unique index) */
export const panenPools = mysqlTable(
  'panen_pools',
  {
    id: uuidPk(),
    buyerRequestId: char('buyer_request_id', { length: 36 })
      .notNull()
      .references(() => buyerRequests.id, { onDelete: 'cascade' }),
    status: mysqlEnum('status', [
      'open',
      'target_reached',
      'intake_closed',
      'in_collection',
      'quality_check',
      'completed',
      'reopened',
      'cancelled',
    ])
      .notNull()
      .default('open'),
    intakeOpen: boolean('intake_open').notNull().default(true),
    closedAt: timestamp('closed_at'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('uq_panen_pools_request').on(table.buyerRequestId),
    index('idx_panen_pools_closed_at').on(table.closedAt),
  ],
)

/* provider yang dipilih buyer per jenis layanan, maksimal satu per jenis */
export const requestServiceAssignments = mysqlTable(
  'request_service_assignments',
  {
    id: uuidPk(),
    buyerRequestId: char('buyer_request_id', { length: 36 })
      .notNull()
      .references(() => buyerRequests.id, { onDelete: 'cascade' }),
    serviceType: varchar('service_type', { length: 80 }).notNull(),
    providerProfileId: char('provider_profile_id', { length: 36 })
      .notNull()
      .references(() => serviceProviderProfiles.id),
    status: mysqlEnum('status', ['assigned', 'accepted', 'rejected', 'cancelled'])
      .notNull()
      .default('assigned'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('uq_request_service_assignment').on(table.buyerRequestId, table.serviceType),
    index('idx_request_service_assignments_provider').on(table.providerProfileId),
  ],
)

/* penawaran pemasok ke pool, satu pemasok satu offer per pool */
export const supplierOffers = mysqlTable(
  'supplier_offers',
  {
    id: uuidPk(),
    panenPoolId: char('panen_pool_id', { length: 36 })
      .notNull()
      .references(() => panenPools.id, { onDelete: 'cascade' }),
    supplierProfileId: char('supplier_profile_id', { length: 36 })
      .notNull()
      .references(() => supplierProfiles.id),
    offeredQuantity: decimal('offered_quantity', { precision: 12, scale: 2, mode: 'number' }).notNull(),
    acceptedQuantity: decimal('accepted_quantity', { precision: 12, scale: 2, mode: 'number' }),
    committedQuantity: decimal('committed_quantity', { precision: 12, scale: 2, mode: 'number' })
      .notNull()
      .default(0),
    proposedPrice: decimal('proposed_price', { precision: 12, scale: 2, mode: 'number' }),
    availabilityDate: date('availability_date', { mode: 'string' }),
    /** Jumlah saat pertama diajukan; pembanding untuk perubahan berikutnya. */
    initialQuantity: decimal('initial_quantity', { precision: 12, scale: 2, mode: 'number' }),
    /** Perubahan dari pemasok yang menunggu keputusan buyer. */
    pendingQuantity: decimal('pending_quantity', { precision: 12, scale: 2, mode: 'number' }),
    pendingPrice: decimal('pending_price', { precision: 12, scale: 2, mode: 'number' }),
    changeDecision: mysqlEnum('change_decision', ['accepted', 'rejected']),
    notes: text('notes'),
    rejectionReason: text('rejection_reason'),
    status: mysqlEnum('status', [
      'submitted',
      'pending_approval',
      'accepted',
      'rejected',
      'committed',
      'harvesting',
      'ready_for_pickup',
      'partially_received',
      'received',
      'cancelled',
      'failed',
    ])
      .notNull()
      .default('submitted'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('uniq_supplier_offers_pool_supplier').on(table.panenPoolId, table.supplierProfileId),
    index('idx_supplier_offers_pool').on(table.panenPoolId),
    index('idx_supplier_offers_supplier').on(table.supplierProfileId),
    index('idx_supplier_offers_status').on(table.status),
  ],
)

/* batch fisik pasokan yang diterima, objek yang diinspeksi */
export const supplyBatches = mysqlTable(
  'supply_batches',
  {
    id: uuidPk(),
    supplierOfferId: char('supplier_offer_id', { length: 36 })
      .notNull()
      .references(() => supplierOffers.id),
    panenPoolId: char('panen_pool_id', { length: 36 })
      .notNull()
      .references(() => panenPools.id),
    supplierProfileId: char('supplier_profile_id', { length: 36 })
      .notNull()
      .references(() => supplierProfiles.id),
    batchCode: varchar('batch_code', { length: 40 }).notNull(),
    expectedQuantity: decimal('expected_quantity', { precision: 12, scale: 2, mode: 'number' }),
    receivedQuantity: decimal('received_quantity', { precision: 12, scale: 2, mode: 'number' })
      .notNull()
      .default(0),
    receivedAt: timestamp('received_at'),
    location: varchar('location', { length: 190 }),
    packagingCondition: varchar('packaging_condition', { length: 160 }),
    photos: json('photos').$type<string[]>(),
    status: mysqlEnum('status', [
      'expected',
      'received',
      'inspection_pending',
      'partially_passed',
      'passed',
      'rejected',
      'reinspection_required',
    ])
      .notNull()
      .default('expected'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('uq_supply_batches_code').on(table.batchCode),
    index('idx_supply_batches_pool').on(table.panenPoolId),
    index('idx_supply_batches_offer').on(table.supplierOfferId),
  ],
)

/* katalog layanan milik provider */
export const serviceOfferings = mysqlTable(
  'service_offerings',
  {
    id: uuidPk(),
    providerProfileId: char('provider_profile_id', { length: 36 })
      .notNull()
      .references(() => serviceProviderProfiles.id, { onDelete: 'cascade' }),
    serviceType: varchar('service_type', { length: 80 }).notNull(),
    name: varchar('name', { length: 160 }).notNull(),
    description: text('description'),
    capacity: decimal('capacity', { precision: 12, scale: 2, mode: 'number' }),
    capacityUnit: varchar('capacity_unit', { length: 40 }),
    coverageAreas: varchar('coverage_areas', { length: 255 }),
    indicativePrice: decimal('indicative_price', { precision: 14, scale: 2, mode: 'number' }),
    availability: varchar('availability', { length: 160 }),
    qualificationDetails: text('qualification_details'),
    status: mysqlEnum('status', ['active', 'archived']).notNull().default('active'),
    ...timestamps,
  },
  (table) => [
    index('idx_service_offerings_provider').on(table.providerProfileId),
    index('idx_service_offerings_type').on(table.serviceType),
  ],
)

/* lokasi operasional provider */
export const serviceLocations = mysqlTable(
  'service_locations',
  {
    id: uuidPk(),
    providerProfileId: char('provider_profile_id', { length: 36 })
      .notNull()
      .references(() => serviceProviderProfiles.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 160 }).notNull(),
    address: varchar('address', { length: 255 }).notNull(),
    city: varchar('city', { length: 80 }).notNull(),
    province: varchar('province', { length: 80 }).notNull(),
    country: varchar('country', { length: 80 }).notNull().default('Indonesia'),
    latitude: decimal('latitude', { precision: 10, scale: 6, mode: 'number' }),
    longitude: decimal('longitude', { precision: 10, scale: 6, mode: 'number' }),
    capacity: decimal('capacity', { precision: 12, scale: 2, mode: 'number' }),
    operatingHours: varchar('operating_hours', { length: 160 }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_service_locations_provider').on(table.providerProfileId)],
)

/* permintaan layanan buyer untuk satu pool */
export const serviceRequests = mysqlTable(
  'service_requests',
  {
    id: uuidPk(),
    panenPoolId: char('panen_pool_id', { length: 36 })
      .notNull()
      .references(() => panenPools.id, { onDelete: 'cascade' }),
    buyerProfileId: char('buyer_profile_id', { length: 36 })
      .notNull()
      .references(() => buyerProfiles.id),
    serviceType: varchar('service_type', { length: 80 }).notNull(),
    location: varchar('location', { length: 190 }).notNull(),
    requiredSchedule: date('required_schedule', { mode: 'string' }),
    scope: text('scope'),
    status: mysqlEnum('status', ['requested', 'quoted', 'accepted', 'declined', 'cancelled'])
      .notNull()
      .default('requested'),
    ...timestamps,
  },
  (table) => [
    index('idx_service_requests_pool').on(table.panenPoolId),
    index('idx_service_requests_buyer').on(table.buyerProfileId),
  ],
)

/* quotation provider atas permintaan layanan */
export const serviceQuotations = mysqlTable(
  'service_quotations',
  {
    id: uuidPk(),
    serviceRequestId: char('service_request_id', { length: 36 })
      .notNull()
      .references(() => serviceRequests.id, { onDelete: 'cascade' }),
    providerProfileId: char('provider_profile_id', { length: 36 })
      .notNull()
      .references(() => serviceProviderProfiles.id),
    price: decimal('price', { precision: 14, scale: 2, mode: 'number' }).notNull(),
    currency: char('currency', { length: 3 }).notNull().default('IDR'),
    costBreakdown: json('cost_breakdown').$type<Record<string, number>>(),
    scopeOfWork: text('scope_of_work'),
    proposedSchedule: date('proposed_schedule', { mode: 'string' }),
    validUntil: date('valid_until', { mode: 'string' }),
    notes: text('notes'),
    status: mysqlEnum('status', ['submitted', 'accepted', 'rejected', 'expired']).notNull().default('submitted'),
    ...timestamps,
  },
  (table) => [
    index('idx_service_quotations_request').on(table.serviceRequestId),
    index('idx_service_quotations_provider').on(table.providerProfileId),
  ],
)

/* booking hasil quotation yang diterima */
export const serviceBookings = mysqlTable(
  'service_bookings',
  {
    id: uuidPk(),
    serviceRequestId: char('service_request_id', { length: 36 })
      .notNull()
      .references(() => serviceRequests.id),
    serviceQuotationId: char('service_quotation_id', { length: 36 })
      .notNull()
      .references(() => serviceQuotations.id),
    providerProfileId: char('provider_profile_id', { length: 36 })
      .notNull()
      .references(() => serviceProviderProfiles.id),
    buyerProfileId: char('buyer_profile_id', { length: 36 })
      .notNull()
      .references(() => buyerProfiles.id),
    panenPoolId: char('panen_pool_id', { length: 36 })
      .notNull()
      .references(() => panenPools.id),
    schedule: date('schedule', { mode: 'string' }),
    status: mysqlEnum('status', [
      'scheduled',
      'in_progress',
      'report_submitted',
      'accepted_by_client',
      'completed',
      'disputed',
      'cancelled',
    ])
      .notNull()
      .default('scheduled'),
    paymentStatus: varchar('payment_status', { length: 60 }),
    closedAt: timestamp('closed_at'),
    ...timestamps,
  },
  (table) => [
    index('idx_service_bookings_provider').on(table.providerProfileId),
    index('idx_service_bookings_buyer').on(table.buyerProfileId),
    index('idx_service_bookings_pool').on(table.panenPoolId),
    index('idx_service_bookings_closed_at').on(table.closedAt),
  ],
)

/* hasil cek mutu per batch */
export const qualityInspections = mysqlTable(
  'quality_inspections',
  {
    id: uuidPk(),
    supplyBatchId: char('supply_batch_id', { length: 36 })
      .notNull()
      .references(() => supplyBatches.id, { onDelete: 'cascade' }),
    serviceBookingId: char('service_booking_id', { length: 36 }).references(() => serviceBookings.id, {
      onDelete: 'set null',
    }),
    inspectorUserId: char('inspector_user_id', { length: 36 })
      .notNull()
      .references(() => users.id),
    inspectionDate: timestamp('inspection_date').notNull(),
    standardSnapshot: json('standard_snapshot').$type<Record<string, string>>(),
    passedQuantity: decimal('passed_quantity', { precision: 12, scale: 2, mode: 'number' })
      .notNull()
      .default(0),
    rejectedQuantity: decimal('rejected_quantity', { precision: 12, scale: 2, mode: 'number' })
      .notNull()
      .default(0),
    result: mysqlEnum('result', ['passed', 'partially_passed', 'rejected']),
    grade: varchar('grade', { length: 40 }),
    photos: json('photos').$type<string[]>(),
    notes: text('notes'),
    status: mysqlEnum('status', ['draft', 'submitted', 'reviewed', 'reinspection_required', 'voided'])
      .notNull()
      .default('draft'),
    ...timestamps,
  },
  (table) => [
    index('idx_quality_inspections_batch').on(table.supplyBatchId),
    index('idx_quality_inspections_booking').on(table.serviceBookingId),
  ],
)

/* laporan pekerjaan provider per booking */
export const serviceReports = mysqlTable(
  'service_reports',
  {
    id: uuidPk(),
    serviceBookingId: char('service_booking_id', { length: 36 })
      .notNull()
      .references(() => serviceBookings.id, { onDelete: 'cascade' }),
    submittedBy: char('submitted_by', { length: 36 })
      .notNull()
      .references(() => users.id),
    reportData: json('report_data').$type<Record<string, unknown>>().notNull(),
    attachments: json('attachments').$type<string[]>(),
    status: mysqlEnum('status', ['draft', 'submitted', 'accepted', 'revision_requested'])
      .notNull()
      .default('submitted'),
    submittedAt: timestamp('submitted_at'),
    reviewedAt: timestamp('reviewed_at'),
    ...timestamps,
  },
  (table) => [index('idx_service_reports_booking').on(table.serviceBookingId)],
)

/* rating antar user, terikat ke satu offer atau booking */
export const ratings = mysqlTable(
  'ratings',
  {
    id: uuidPk(),
    reviewerUserId: char('reviewer_user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    reviewedUserId: char('reviewed_user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    reviewType: mysqlEnum('review_type', ['supplier', 'buyer', 'service_provider']).notNull(),
    relatedOfferId: char('related_offer_id', { length: 36 }).references(() => supplierOffers.id, {
      onDelete: 'cascade',
    }),
    relatedBookingId: char('related_booking_id', { length: 36 }).references(
      () => serviceBookings.id,
      { onDelete: 'cascade' },
    ),
    score: tinyint('score', { unsigned: true }).notNull(),
    message: varchar('message', { length: 500 }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('uq_ratings_reviewer_offer').on(table.reviewerUserId, table.relatedOfferId),
    uniqueIndex('uq_ratings_reviewer_booking').on(
      table.reviewerUserId,
      table.relatedBookingId,
    ),
    index('idx_ratings_reviewed').on(table.reviewedUserId, table.createdAt),
    /* DB ikut jaga: skor 1-5, tidak boleh rating diri sendiri, aktivitas harus salah satu */
    check('chk_ratings_score', sql`${table.score} between 1 and 5`),
    check('chk_ratings_self', sql`${table.reviewerUserId} <> ${table.reviewedUserId}`),
    check(
      'chk_ratings_activity',
      sql`(${table.relatedOfferId} is null) <> (${table.relatedBookingId} is null)`,
    ),
  ],
)

/* group chat per transaksi */
export const groupChats = mysqlTable(
  'group_chats',
  {
    id: uuidPk(),
    buyerRequestId: char('buyer_request_id', { length: 36 })
      .references(() => buyerRequests.id, { onDelete: 'cascade' }),
    panenPoolId: char('panen_pool_id', { length: 36 }).references(() => panenPools.id, {
      onDelete: 'set null',
    }),
    title: varchar('title', { length: 160 }).notNull(),
    createdByUserId: char('created_by_user_id', { length: 36 })
      .notNull()
      .references(() => users.id),
    status: mysqlEnum('status', ['open', 'archived']).notNull().default('open'),
    ...timestamps,
  },
  (table) => [
    index('idx_group_chats_request').on(table.buyerRequestId),
    index('idx_group_chats_pool').on(table.panenPoolId),
  ],
)

/* anggota group chat; PK gabungan biar tidak dobel */
export const groupChatMembers = mysqlTable(
  'group_chat_members',
  {
    chatId: char('chat_id', { length: 36 })
      .notNull()
      .references(() => groupChats.id, { onDelete: 'cascade' }),
    userId: char('user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    memberRole: mysqlEnum('member_role', ['buyer', 'supplier', 'service_provider']).notNull(),
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.chatId, table.userId] }),
    index('idx_group_chat_members_user').on(table.userId),
  ],
)

/* isi pesan group chat */
export const groupChatMessages = mysqlTable(
  'group_chat_messages',
  {
    id: uuidPk(),
    chatId: char('chat_id', { length: 36 })
      .notNull()
      .references(() => groupChats.id, { onDelete: 'cascade' }),
    senderUserId: char('sender_user_id', { length: 36 })
      .notNull()
      .references(() => users.id),
    body: text('body').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_group_chat_messages_chat').on(table.chatId, table.createdAt)],
)

/* chat 1-on-1 */
export const privateChats = mysqlTable(
  'private_chats',
  {
    id: uuidPk(),
    groupChatId: char('group_chat_id', { length: 36 }).references(() => groupChats.id, {
      onDelete: 'cascade',
    }),
    userOneId: char('user_one_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    userTwoId: char('user_two_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdByUserId: char('created_by_user_id', { length: 36 })
      .notNull()
      .references(() => users.id),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('uq_private_chats_group_pair').on(
      table.groupChatId,
      table.userOneId,
      table.userTwoId,
    ),
    index('idx_private_chats_user_one').on(table.userOneId),
    index('idx_private_chats_user_two').on(table.userTwoId),
    check('chk_private_chats_distinct_users', sql`${table.userOneId} <> ${table.userTwoId}`),
  ],
)

/* isi pesan private chat */
export const privateChatMessages = mysqlTable(
  'private_chat_messages',
  {
    id: uuidPk(),
    chatId: char('chat_id', { length: 36 })
      .notNull()
      .references(() => privateChats.id, { onDelete: 'cascade' }),
    senderUserId: char('sender_user_id', { length: 36 })
      .notNull()
      .references(() => users.id),
    body: text('body').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_private_chat_messages_chat').on(table.chatId, table.createdAt)],
)

/* shortcut tipe hasil SELECT */
export type UserRow = typeof users.$inferSelect
export type BuyerRequestRow = typeof buyerRequests.$inferSelect
export type RegionRow = typeof regions.$inferSelect
export type RequestServiceAssignmentRow = typeof requestServiceAssignments.$inferSelect
export type GroupChatRow = typeof groupChats.$inferSelect
export type GroupChatMessageRow = typeof groupChatMessages.$inferSelect
export type PanenPoolRow = typeof panenPools.$inferSelect
export type SupplierOfferRow = typeof supplierOffers.$inferSelect
export type SupplyBatchRow = typeof supplyBatches.$inferSelect
export type QualityInspectionRow = typeof qualityInspections.$inferSelect
export type ServiceBookingRow = typeof serviceBookings.$inferSelect
export type RatingRow = typeof ratings.$inferSelect
