/** Query profil user: statistik per role, preview kartu profil, dan aturan siapa boleh lihat kontak. */
import { and, desc, eq, inArray, isNotNull } from 'drizzle-orm'
import type {
  ProfilePreviewDto,
  UserProfileDto,
} from '../../shared/dto.js'
import type { Role } from '../../shared/roles.js'
import { ACTIVE_SERVICE_ASSIGNMENT_STATUSES, COMMITTED_OFFER_STATUSES } from '../../shared/status.js'
import { passRate } from '../../shared/quantities.js'
import { db } from '../db/client.js'
import {
  buyerProfiles,
  buyerRequests,
  panenPools,
  qualityInspections,
  requestServiceAssignments,
  serviceBookings,
  serviceLocations,
  serviceProviderProfiles,
  supplierOffers,
  supplierProfiles,
  supplyBatches,
  users,
} from '../db/schema.js'
import { getRatingSummaries, getRatingSummary } from './ratings.js'

const iso = (value: Date | string) => new Date(value).toISOString()

/** status offer yang dianggap sudah ada hubungan bisnis */
const contactOfferStatuses = ['accepted', ...COMMITTED_OFFER_STATUSES] as Array<
  (typeof supplierOffers.status.enumValues)[number]
>

/** Buyer dan supplier dianggap terhubung kalau pernah ada offer yang diterima/committed. */
async function hasSupplierBuyerRelation(
  viewerUserId: string,
  targetUserId: string,
  viewerRole: Role,
): Promise<boolean> {
  const conditions = [
    eq(supplierProfiles.userId, viewerRole === 'supplier' ? viewerUserId : targetUserId),
    eq(buyerProfiles.userId, viewerRole === 'buyer' ? viewerUserId : targetUserId),
    inArray(supplierOffers.status, contactOfferStatuses),
  ]
  const rows = await db
    .select({ id: supplierOffers.id })
    .from(supplierOffers)
    .innerJoin(supplierProfiles, eq(supplierOffers.supplierProfileId, supplierProfiles.id))
    .innerJoin(panenPools, eq(supplierOffers.panenPoolId, panenPools.id))
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .innerJoin(buyerProfiles, eq(buyerRequests.buyerProfileId, buyerProfiles.id))
    .where(and(...conditions))
    .limit(1)
  return Boolean(rows[0])
}

/** Buyer dan provider terhubung lewat booking, atau penugasan yang masih aktif. */
async function hasBuyerProviderRelation(
  viewerUserId: string,
  targetUserId: string,
  viewerRole: Role,
): Promise<boolean> {
  const buyerUserId = viewerRole === 'buyer' ? viewerUserId : targetUserId
  const providerUserId = viewerRole === 'service_provider' ? viewerUserId : targetUserId

  const bookingRows = await db
    .select({ id: serviceBookings.id })
    .from(serviceBookings)
    .innerJoin(buyerProfiles, eq(serviceBookings.buyerProfileId, buyerProfiles.id))
    .innerJoin(
      serviceProviderProfiles,
      eq(serviceBookings.providerProfileId, serviceProviderProfiles.id),
    )
    .where(
      and(
        eq(buyerProfiles.userId, buyerUserId),
        eq(serviceProviderProfiles.userId, providerUserId),
      ),
    )
    .limit(1)
  if (bookingRows[0]) return true

  const assignmentRows = await db
    .select({ id: requestServiceAssignments.id })
    .from(requestServiceAssignments)
    .innerJoin(buyerRequests, eq(requestServiceAssignments.buyerRequestId, buyerRequests.id))
    .innerJoin(buyerProfiles, eq(buyerRequests.buyerProfileId, buyerProfiles.id))
    .innerJoin(
      serviceProviderProfiles,
      eq(requestServiceAssignments.providerProfileId, serviceProviderProfiles.id),
    )
    .where(
      and(
        eq(buyerProfiles.userId, buyerUserId),
        eq(serviceProviderProfiles.userId, providerUserId),
        inArray(requestServiceAssignments.status, [...ACTIVE_SERVICE_ASSIGNMENT_STATUSES]),
      ),
    )
    .limit(1)
  return Boolean(assignmentRows[0])
}

/** Kontak itu data privat: cuma diri sendiri atau pihak yang punya hubungan transaksi. */
export async function canViewContact(
  viewerUserId: string,
  targetUserId: string,
  viewerRole: Role,
  targetRole: Role,
): Promise<boolean> {
  if (viewerUserId === targetUserId) return true
  const roles = new Set([viewerRole, targetRole])
  if (roles.has('buyer') && roles.has('supplier')) {
    return hasSupplierBuyerRelation(viewerUserId, targetUserId, viewerRole)
  }
  if (roles.has('buyer') && roles.has('service_provider')) {
    return hasBuyerProviderRelation(viewerUserId, targetUserId, viewerRole)
  }
  return false
}

/** statistik supplier: jumlah offer, total diterima, dan pass rate */
async function loadSupplierStats(supplierProfileId: string) {
  const offerRows = await db
    .select({ id: supplierOffers.id })
    .from(supplierOffers)
    .where(eq(supplierOffers.supplierProfileId, supplierProfileId))

  const batchRows = await db
    .select({
      id: supplyBatches.id,
      receivedQuantity: supplyBatches.receivedQuantity,
    })
    .from(supplyBatches)
    .where(eq(supplyBatches.supplierProfileId, supplierProfileId))

  const batchIds = batchRows.map((batch) => batch.id)
  const inspectionRows = batchIds.length
    ? await db
        .select({
          batchId: qualityInspections.supplyBatchId,
          passedQuantity: qualityInspections.passedQuantity,
          rejectedQuantity: qualityInspections.rejectedQuantity,
          status: qualityInspections.status,
          inspectionDate: qualityInspections.inspectionDate,
        })
        .from(qualityInspections)
        .where(inArray(qualityInspections.supplyBatchId, batchIds))
        .orderBy(desc(qualityInspections.inspectionDate))
    : []

  /** per batch cukup inspeksi terbaru yang tidak di-void */
  const latest = new Map<string, (typeof inspectionRows)[number]>()
  for (const inspection of inspectionRows) {
    if (inspection.status === 'voided') continue
    if (!latest.has(inspection.batchId)) latest.set(inspection.batchId, inspection)
  }

  let receivedQuantity = 0
  let passedQuantity = 0
  for (const batch of batchRows) {
    receivedQuantity += batch.receivedQuantity
    passedQuantity += latest.get(batch.id)?.passedQuantity ?? 0
  }

  return {
    contributions: offerRows.length,
    receivedQuantity,
    passRate: passRate(passedQuantity, receivedQuantity),
  }
}

/** statistik buyer: jumlah request dan transaksi yang sudah ditutup */
async function loadBuyerStats(buyerProfileId: string) {
  const requestRows = await db
    .select({ id: buyerRequests.id })
    .from(buyerRequests)
    .where(eq(buyerRequests.buyerProfileId, buyerProfileId))

  const closedRows = await db
    .select({ id: panenPools.id })
    .from(panenPools)
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .where(
      and(
        eq(buyerRequests.buyerProfileId, buyerProfileId),
        isNotNull(panenPools.closedAt),
      ),
    )

  return {
    requests: requestRows.length,
    closedTransactions: closedRows.length,
  }
}

/** statistik provider: booking yang selesai */
async function loadProviderStats(providerProfileId: string) {
  const rows = await db
    .select({ id: serviceBookings.id, status: serviceBookings.status })
    .from(serviceBookings)
    .where(eq(serviceBookings.providerProfileId, providerProfileId))
  return {
    bookingsCompleted: rows.filter((row) => row.status === 'completed').length,
  }
}

/** Profil lengkap untuk halaman profil; kontak di-null-kan kalau viewer gak berhak. Admin gak punya profil publik. */
export async function getProfile(
  targetUserId: string,
  viewer: { id: string; role: Role },
): Promise<UserProfileDto | null> {
  const userRows = await db
    .select({
      id: users.id,
      name: users.name,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, targetUserId))
    .limit(1)
  const user = userRows[0]
  if (!user || user.role === 'admin') return null

  const isSelf = user.id === viewer.id
  const contactAllowed = await canViewContact(viewer.id, user.id, viewer.role, user.role)
  const rating = await getRatingSummary(user.id)

  if (user.role === 'buyer') {
    const rows = await db
      .select()
      .from(buyerProfiles)
      .where(eq(buyerProfiles.userId, user.id))
      .limit(1)
    const profile = rows[0]
    if (!profile) return null
    const stats = await loadBuyerStats(profile.id)
    return {
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        memberSince: iso(user.createdAt),
      },
      verificationStatus: profile.verificationStatus,
      rating,
      isSelf,
      summary: profile.businessType,
      profile: {
        companyName: profile.companyName,
        country: profile.country,
        businessType: profile.businessType,
      },
      stats,
      contact: contactAllowed
        ? {
            contactPerson: profile.contactPerson,
            phone: profile.phone,
            address: profile.address,
          }
        : null,
    }
  }

  if (user.role === 'supplier') {
    const rows = await db
      .select()
      .from(supplierProfiles)
      .where(eq(supplierProfiles.userId, user.id))
      .limit(1)
    const profile = rows[0]
    if (!profile) return null
    const stats = await loadSupplierStats(profile.id)
    return {
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        memberSince: iso(user.createdAt),
      },
      verificationStatus: profile.verificationStatus,
      rating,
      isSelf,
      summary: [profile.supplierType, profile.location].filter(Boolean).join(' · '),
      profile: {
        supplierName: profile.supplierName,
        supplierType: profile.supplierType,
        location: profile.location,
        estimatedCapacity: profile.estimatedCapacity ?? null,
        capacityUnit: profile.capacityUnit,
      },
      stats,
      contact: contactAllowed
        ? {
            contactPerson: profile.contactPerson,
            phone: profile.phone,
            address: profile.location,
          }
        : null,
    }
  }

  const rows = await db
    .select()
    .from(serviceProviderProfiles)
    .where(eq(serviceProviderProfiles.userId, user.id))
    .limit(1)
  const profile = rows[0]
  if (!profile) return null

  /** alamat provider diambil dari service location, hanya kalau boleh lihat kontak */
  const [stats, locationRows] = await Promise.all([
    loadProviderStats(profile.id),
    contactAllowed
      ? db
          .select({ address: serviceLocations.address })
          .from(serviceLocations)
          .where(eq(serviceLocations.providerProfileId, profile.id))
          .limit(1)
      : Promise.resolve([]),
  ])

  return {
    user: {
      id: user.id,
      name: user.name,
      role: user.role,
      memberSince: iso(user.createdAt),
    },
    verificationStatus: profile.verificationStatus,
    rating,
    isSelf,
    summary: profile.description,
    profile: {
      companyName: profile.companyName,
      description: profile.description,
    },
    stats,
    contact: contactAllowed
      ? {
          contactPerson: profile.contactPerson,
          phone: profile.phone,
          address: locationRows[0]?.address ?? null,
        }
      : null,
  }
}

/** bentuk antara sebelum dipetakan ke ProfilePreviewDto */
interface ProfilePreviewRow {
  userId: string
  name: string
  role: Role
  verificationStatus: string
  subtitle: string | null
}

/** Versi ringkas untuk banyak user sekaligus (batch query, bukan satu-satu). */
export async function getProfilePreviews(
  userIds: string[],
): Promise<Map<string, ProfilePreviewDto>> {
  const result = new Map<string, ProfilePreviewDto>()
  if (userIds.length === 0) return result
  const uniqueIds = [...new Set(userIds)]

  const userRows = await db
    .select({ id: users.id, name: users.name, role: users.role })
    .from(users)
    .where(inArray(users.id, uniqueIds))

  const rows: ProfilePreviewRow[] = userRows
    .filter((user) => user.role !== 'admin')
    .map((user) => ({
      userId: user.id,
      name: user.name,
      role: user.role,
      verificationStatus: 'unverified',
      subtitle: null,
    }))
  const rowByUser = new Map(rows.map((row) => [row.userId, row]))

  const [buyerRows, supplierRows, providerRows] = await Promise.all([
    db
      .select()
      .from(buyerProfiles)
      .where(inArray(buyerProfiles.userId, uniqueIds)),
    db
      .select()
      .from(supplierProfiles)
      .where(inArray(supplierProfiles.userId, uniqueIds)),
    db
      .select()
      .from(serviceProviderProfiles)
      .where(inArray(serviceProviderProfiles.userId, uniqueIds)),
  ])

  /* timpa nama dan subtitle sesuai jenis profilnya */
  for (const profile of buyerRows) {
    const row = rowByUser.get(profile.userId)
    if (!row) continue
    row.name = profile.companyName
    row.verificationStatus = profile.verificationStatus
    row.subtitle = profile.businessType
  }
  for (const profile of supplierRows) {
    const row = rowByUser.get(profile.userId)
    if (!row) continue
    row.name = profile.supplierName
    row.verificationStatus = profile.verificationStatus
    row.subtitle = [profile.supplierType, profile.location].filter(Boolean).join(' · ')
  }
  for (const profile of providerRows) {
    const row = rowByUser.get(profile.userId)
    if (!row) continue
    row.name = profile.companyName
    row.verificationStatus = profile.verificationStatus
    row.subtitle = profile.description
  }

  const summaries = await getRatingSummaries(rows.map((row) => row.userId))
  for (const row of rows) {
    result.set(row.userId, {
      userId: row.userId,
      name: row.name,
      role: row.role,
      verificationStatus: row.verificationStatus,
      rating: summaries.get(row.userId) ?? { average: null, count: 0 },
      subtitle: row.subtitle,
    })
  }
  return result
}
