// Query layer Mitra Layanan: direktori, detail profil, dan penugasan.
import { and, desc, eq, inArray } from 'drizzle-orm'
import { alias } from 'drizzle-orm/mysql-core'
import type {
  ProviderAssignmentDetailDto,
  ProviderAssignmentDto,
  ProviderDetailDto,
  ProviderDirectoryItemDto,
  ProviderDirectoryMetaDto,
  ProviderLocationDto,
  ProviderOfferingDto,
  RatingSummaryDto,
} from '../../shared/dto.js'
import { db } from '../db/client.js'
import {
  buyerRequests,
  panenPools,
  regions,
  requestServiceAssignments,
  serviceLocations,
  serviceOfferings,
  serviceProviderProfiles,
  users,
} from '../db/schema.js'
import { listBookingSummaries } from './bookings.js'
import { canViewContact } from './profiles.js'
import { getRatingSummaries } from './ratings.js'
import { listServiceRequests } from './serviceRequests.js'

// Tabel regions di-alias tiga kali karena di-join untuk tiga level wilayah.
const provinceRegion = alias(regions, 'province_region')
const regencyRegion = alias(regions, 'regency_region')
const districtRegion = alias(regions, 'district_region')

const iso = (value: Date | string) => new Date(value).toISOString()

// Coverage area diketik bebas, jadi dipecah dari koma, titik koma, "/", "&", atau "dan".
function splitAreas(value: string | null | undefined): string[] {
  if (!value) return []
  return value
    .split(/\s*(?:,|;|\/|&)\s*|\s+dan\s+/i)
    .map((part) => part.trim())
    .filter(Boolean)
}

// Dedupe case-insensitive, ejaan pertama yang dipertahankan.
function uniqueStrings(values: string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const value of values) {
    const key = value.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(value)
  }
  return result
}

// Query dasar profil provider + user-nya.
function providerBaseQuery() {
  return db
    .select({
      id: serviceProviderProfiles.id,
      userId: serviceProviderProfiles.userId,
      companyName: serviceProviderProfiles.companyName,
      contactPerson: serviceProviderProfiles.contactPerson,
      phone: serviceProviderProfiles.phone,
      description: serviceProviderProfiles.description,
      verificationStatus: serviceProviderProfiles.verificationStatus,
    })
    .from(serviceProviderProfiles)
    .innerJoin(users, eq(serviceProviderProfiles.userId, users.id))
}

// Cuma akun mitra yang aktif yang boleh tampil.
const activeProviderCondition = and(
  eq(users.role, 'service_provider'),
  eq(users.accountStatus, 'active'),
)

type ProviderBaseRow = Awaited<ReturnType<typeof providerBaseQuery>>[number]

/** Ambil offering dan lokasi semua provider sekali jalan (hindari N+1). */
async function loadProviderAggregates(rows: ProviderBaseRow[]): Promise<{
  offeringsByProvider: Map<string, ProviderOfferingDto[]>
  locationsByProvider: Map<string, ProviderLocationDto[]>
}> {
  const offeringsByProvider = new Map<string, ProviderOfferingDto[]>()
  const locationsByProvider = new Map<string, ProviderLocationDto[]>()
  if (rows.length === 0) return { offeringsByProvider, locationsByProvider }

  const ids = rows.map((row) => row.id)
  const [offeringRows, locationRows] = await Promise.all([
    db
      .select()
      .from(serviceOfferings)
      .where(and(inArray(serviceOfferings.providerProfileId, ids), eq(serviceOfferings.status, 'active')))
      .orderBy(serviceOfferings.serviceType, serviceOfferings.name),
    db
      .select()
      .from(serviceLocations)
      .where(inArray(serviceLocations.providerProfileId, ids))
      .orderBy(serviceLocations.name),
  ])

  for (const row of offeringRows) {
    const list = offeringsByProvider.get(row.providerProfileId) ?? []
    list.push({
      id: row.id,
      providerProfileId: row.providerProfileId,
      serviceType: row.serviceType,
      name: row.name,
      description: row.description ?? null,
      capacity: row.capacity ?? null,
      capacityUnit: row.capacityUnit ?? null,
      coverageAreas: row.coverageAreas ?? null,
      indicativePrice: row.indicativePrice ?? null,
      availability: row.availability ?? null,
      qualificationDetails: row.qualificationDetails ?? null,
      status: row.status,
    })
    offeringsByProvider.set(row.providerProfileId, list)
  }

  for (const row of locationRows) {
    const list = locationsByProvider.get(row.providerProfileId) ?? []
    list.push({
      id: row.id,
      name: row.name,
      address: row.address,
      city: row.city,
      province: row.province,
      country: row.country,
      capacity: row.capacity ?? null,
      operatingHours: row.operatingHours ?? null,
    })
    locationsByProvider.set(row.providerProfileId, list)
  }

  return { offeringsByProvider, locationsByProvider }
}

/** Gabungkan profil, jasa, lokasi, rating jadi satu kartu direktori. Alamat lengkap default disembunyikan. */
function buildDirectoryItem(
  row: ProviderBaseRow,
  offerings: ProviderOfferingDto[],
  locations: ProviderLocationDto[],
  rating: RatingSummaryDto,
  revealAddress = false,
): ProviderDirectoryItemDto {
  const prices = offerings
    .map((offering) => offering.indicativePrice)
    .filter((price): price is number => typeof price === 'number' && Number.isFinite(price))

  const coverageAreas = uniqueStrings([
    ...offerings.flatMap((offering) => splitAreas(offering.coverageAreas)),
    ...locations.flatMap((location) => [location.province, location.city]),
  ])

  return {
    id: row.id,
    userId: row.userId,
    companyName: row.companyName,
    description: row.description ?? null,
    verificationStatus: row.verificationStatus,
    rating,
    serviceTypes: uniqueStrings(offerings.map((offering) => offering.serviceType)),
    coverageAreas,
    offerings,
    locations: locations.map((location) => ({
      ...location,
      address: revealAddress ? location.address : null,
    })),
    indicativePriceMin: prices.length ? Math.min(...prices) : null,
    indicativePriceMax: prices.length ? Math.max(...prices) : null,
  }
}

export interface ProviderDirectoryFilters {
  serviceType?: string
  area?: string
  q?: string
}

export interface ProviderDirectoryResult {
  items: ProviderDirectoryItemDto[]
  meta: ProviderDirectoryMetaDto
}

/** Filter jenis layanan, area, dan kata kunci, dikerjakan di memori. */
function matchesFilters(
  item: ProviderDirectoryItemDto,
  filters: ProviderDirectoryFilters,
): boolean {
  const serviceType = filters.serviceType?.trim().toLowerCase()
  if (serviceType && !item.serviceTypes.some((type) => type.toLowerCase() === serviceType)) {
    return false
  }

  const area = filters.area?.trim().toLowerCase()
  if (area) {
    const haystack = [
      ...item.coverageAreas,
      ...item.locations.flatMap((location) => [location.city, location.province]),
    ].map((value) => value.toLowerCase())
    if (!haystack.some((value) => value.includes(area))) return false
  }
  const q = filters.q?.trim().toLowerCase()
  if (q) {
    const haystack = [
      item.companyName,
      item.description ?? '',
      ...item.serviceTypes,
      ...item.coverageAreas,
      ...item.offerings.flatMap((offering) => [
        offering.name,
        offering.description ?? '',
        offering.coverageAreas ?? '',
      ]),
    ]
      .join(' ')
      .toLowerCase()
    if (!haystack.includes(q)) return false
  }

  return true
}

// Opsi dropdown filter diambil dari data yang ada.
function buildMeta(items: ProviderDirectoryItemDto[]): ProviderDirectoryMetaDto {
  return {
    serviceTypes: [...new Set(items.flatMap((item) => item.serviceTypes))].sort((a, b) =>
      a.localeCompare(b),
    ),
    areas: [...new Set(items.flatMap((item) => item.coverageAreas))].sort((a, b) =>
      a.localeCompare(b),
    ),
  }
}

/** Direktori publik. Provider tanpa jasa aktif dilewati. */
export async function listProviderDirectory(
  filters: ProviderDirectoryFilters = {},
): Promise<ProviderDirectoryResult> {
  const rows = await providerBaseQuery()
    .where(activeProviderCondition)
    .orderBy(serviceProviderProfiles.companyName)
  const { offeringsByProvider, locationsByProvider } = await loadProviderAggregates(rows)
  const ratings = await getRatingSummaries(rows.map((row) => row.userId))

  const allItems: ProviderDirectoryItemDto[] = []
  for (const row of rows) {
    const offerings = offeringsByProvider.get(row.id) ?? []
    if (offerings.length === 0) continue
    allItems.push(
      buildDirectoryItem(
        row,
        offerings,
        locationsByProvider.get(row.id) ?? [],
        ratings.get(row.userId) ?? { average: null, count: 0 },
      ),
    )
  }

    // meta dihitung sebelum filter supaya opsi dropdown tidak menyusut.
  const meta = buildMeta(allItems)
  const items = allItems.filter((item) => matchesFilters(item, filters))
  return { items, meta }
}

/** Detail satu provider. Kontak dan alamat hanya terbuka kalau viewer berhak. */
export async function getProviderDetail(
  id: string,
  viewer: { id: string; role: 'buyer' | 'supplier' | 'service_provider' | 'admin' },
): Promise<ProviderDetailDto | null> {
  const rows = await providerBaseQuery()
    .where(and(activeProviderCondition, eq(serviceProviderProfiles.id, id)))
    .limit(1)
  const row = rows[0]
  if (!row) return null
  const { offeringsByProvider, locationsByProvider } = await loadProviderAggregates(rows)
  const [ratings, contactVisible] = await Promise.all([
    getRatingSummaries([row.userId]),
    canViewContact(viewer.id, row.userId, viewer.role, 'service_provider'),
  ])
  const item = buildDirectoryItem(
    row,
    offeringsByProvider.get(row.id) ?? [],
    locationsByProvider.get(row.id) ?? [],
    ratings.get(row.userId) ?? { average: null, count: 0 },
    contactVisible,
  )
  return {
    ...item,
    contactPerson: contactVisible ? row.contactPerson : null,
    phone: contactVisible ? row.phone : null,
    contactVisible,
  }
}

/** Jasa aktif milik satu provider, null kalau provider tidak ada. */
export async function getProviderOfferings(id: string): Promise<ProviderOfferingDto[] | null> {
  const providerRows = await providerBaseQuery()
    .where(and(activeProviderCondition, eq(serviceProviderProfiles.id, id)))
    .limit(1)
  if (!providerRows[0]) return null
  const { offeringsByProvider } = await loadProviderAggregates(providerRows)
  return offeringsByProvider.get(id) ?? []
}

// Query dasar penugasan + info RFQ, pool, dan nama wilayah.
function assignmentBaseQuery() {
  return db
    .select({
      id: requestServiceAssignments.id,
      serviceType: requestServiceAssignments.serviceType,
      status: requestServiceAssignments.status,
      createdAt: requestServiceAssignments.createdAt,
      requestId: buyerRequests.id,
      title: buyerRequests.title,
      targetQuantity: buyerRequests.targetQuantity,
      unit: buyerRequests.unit,
      destination: buyerRequests.destination,
      deadline: buyerRequests.deadline,
      requestStatus: buyerRequests.status,
      poolId: panenPools.id,
      poolStatus: panenPools.status,
      provinceCode: buyerRequests.regionProvinceCode,
      regencyCode: buyerRequests.regionRegencyCode,
      districtCode: buyerRequests.regionDistrictCode,
      provinceName: provinceRegion.name,
      regencyName: regencyRegion.name,
      districtName: districtRegion.name,
    })
    .from(requestServiceAssignments)
    .innerJoin(buyerRequests, eq(requestServiceAssignments.buyerRequestId, buyerRequests.id))
    .innerJoin(
      serviceProviderProfiles,
      eq(requestServiceAssignments.providerProfileId, serviceProviderProfiles.id),
    )
    .leftJoin(panenPools, eq(panenPools.buyerRequestId, buyerRequests.id))
    .leftJoin(provinceRegion, eq(buyerRequests.regionProvinceCode, provinceRegion.code))
    .leftJoin(regencyRegion, eq(buyerRequests.regionRegencyCode, regencyRegion.code))
    .leftJoin(districtRegion, eq(buyerRequests.regionDistrictCode, districtRegion.code))
}

type AssignmentRow = Awaited<ReturnType<typeof assignmentBaseQuery>>[number]

function mapAssignment(row: AssignmentRow): ProviderAssignmentDto {
  return {
    id: row.id,
    serviceType: row.serviceType,
    status: row.status,
    requestId: row.requestId,
    title: row.title,
    targetQuantity: row.targetQuantity,
    unit: row.unit,
    destination: row.destination,
    deadline: row.deadline,
    requestStatus: row.requestStatus,
    poolId: row.poolId ?? null,
    poolStatus: row.poolStatus ?? null,
    provinceCode: row.provinceCode ?? null,
    regencyCode: row.regencyCode ?? null,
    districtCode: row.districtCode ?? null,
    provinceName: row.provinceName ?? null,
    regencyName: row.regencyName ?? null,
    districtName: row.districtName ?? null,
    createdAt: iso(row.createdAt),
  }
}

/** Semua penugasan milik satu provider. */
export async function listProviderAssignments(
  providerProfileId: string,
): Promise<ProviderAssignmentDto[]> {
  const rows = await assignmentBaseQuery()
    .where(eq(requestServiceAssignments.providerProfileId, providerProfileId))
    .orderBy(desc(requestServiceAssignments.createdAt))
  return rows.map(mapAssignment)
}

/** Detail penugasan plus service request dan booking terkait. Dikunci ke providerProfileId (anti intip). */
export async function getProviderAssignmentDetail(
  providerProfileId: string,
  assignmentId: string,
): Promise<ProviderAssignmentDetailDto | null> {
  const rows = await assignmentBaseQuery()
    .where(
      and(
        eq(requestServiceAssignments.id, assignmentId),
        eq(requestServiceAssignments.providerProfileId, providerProfileId),
      ),
    )
    .limit(1)
  const row = rows[0]
  if (!row) return null

  const profileRows = await db
    .select({ companyName: serviceProviderProfiles.companyName })
    .from(serviceProviderProfiles)
    .where(eq(serviceProviderProfiles.id, providerProfileId))
    .limit(1)

    // Belum ada pool = belum ada yang bisa di-request atau di-booking.
  const serviceRequests = row.poolId
    ? (await listServiceRequests({
        providerProfileId,
        poolId: row.poolId,
        serviceType: row.serviceType,
      }))
    : []

  const bookings = row.poolId
    ? (await listBookingSummaries({ providerProfileId, panenPoolId: row.poolId })).filter(
        (booking) => booking.serviceType === row.serviceType,
      )
    : []

  return {
    ...mapAssignment(row),
    providerCompanyName: profileRows[0]?.companyName ?? '',
    serviceRequests,
    bookings,
  }
}
