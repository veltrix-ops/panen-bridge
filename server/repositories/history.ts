/** Query riwayat transaksi yang sudah ditutup, satu builder per role (buyer, supplier, provider) lengkap dengan rating. */
import { and, desc, eq, inArray, isNotNull, like } from 'drizzle-orm'
import type {
  HistoryBookingItemDto,
  HistoryContributionItemDto,
  HistoryCounterpartyDto,
  HistoryPoolItemDto,
  HistoryResponseDto,
} from '../../shared/dto.js'
import { passRate, sumPassed, sumRejected, sumReceived } from '../../shared/quantities.js'
import { buildRatingProgress, splitRatingsByActivity } from '../../shared/ratings.js'
import type { Role } from '../../shared/roles.js'
import { COMMITTED_OFFER_STATUSES } from '../../shared/status.js'
import { db } from '../db/client.js'
import {
  buyerProfiles,
  buyerRequests,
  panenPools,
  qualityInspections,
  serviceProviderProfiles,
  serviceReports,
  supplierOffers,
  supplierProfiles,
  supplyBatches,
} from '../db/schema.js'
import { listBookingSummaries } from './bookings.js'
import { getPoolSummary } from './poolSummary.js'
import { getProfilePreviews } from './profiles.js'
import { listRatingsForActivities, getRatingSummaries } from './ratings.js'

/* Normalisasi timestamp ke ISO string. */
const iso = (value: Date | string) => new Date(value).toISOString()
const committedStatuses: string[] = [...COMMITTED_OFFER_STATUSES]

export interface HistoryFilters {
  status?: 'completed' | 'cancelled'
  q?: string
}

/* Query param liar di-drop, cuma terima completed atau cancelled. */
function statusFilter(status: string | undefined): 'completed' | 'cancelled' | undefined {
  return status === 'completed' || status === 'cancelled' ? status : undefined
}

/* Search judul request pakai LIKE. */
function textFilter(q: string | undefined) {
  const value = q?.trim()
  if (!value) return undefined
  const pattern = `%${value}%`
  return like(buyerRequests.title, pattern)
}

/* Progress rating cuma ngitung counterparty yang memang boleh dinilai. */
function ratingProgress(
  counterparties: HistoryCounterpartyDto[],
  eligibleKeys: string[],
  canRate: boolean,
) {
  const eligible = counterparties.filter((counterparty) =>
    eligibleKeys.includes(counterparty.userId),
  )
  const ratedCount = eligible.filter((counterparty) => counterparty.myRating).length
  return buildRatingProgress(eligible.length, ratedCount, canRate)
}

/* Riwayat buyer: pool yang sudah closed plus booking jasa. */
async function buyerHistory(
  userId: string,
  filters: HistoryFilters,
): Promise<HistoryResponseDto> {
  const profileRows = await db
    .select({ id: buyerProfiles.id })
    .from(buyerProfiles)
    .where(eq(buyerProfiles.userId, userId))
    .limit(1)
  const profile = profileRows[0]
  if (!profile) return { role: 'buyer', pools: [], bookings: [] }

  const status = statusFilter(filters.status)
  const q = textFilter(filters.q)

  const poolRows = await db
    .select({
      poolId: panenPools.id,
      closedAt: panenPools.closedAt,
      status: panenPools.status,
    })
    .from(panenPools)
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .where(
      and(
        eq(buyerRequests.buyerProfileId, profile.id),
        isNotNull(panenPools.closedAt),
        inArray(panenPools.status, ['completed', 'cancelled']),
        status ? eq(panenPools.status, status) : undefined,
        q,
      ),
    )
    .orderBy(desc(panenPools.closedAt))

  /* Booking disaring di JS, soalnya daftar lengkapnya tetap dipakai buat counterparty di pool. */
  const allBookings = (await listBookingSummaries({ buyerProfileId: profile.id })).filter(
    (booking) =>
      booking.closedAt !== null &&
      (booking.status === 'completed' || booking.status === 'cancelled'),
  )
  const filteredBookings = allBookings.filter((booking) => {
    if (status && booking.status !== status) return false
    if (filters.q?.trim()) {
      const needle = filters.q.trim().toLowerCase()
      return booking.requestTitle.toLowerCase().includes(needle)
    }
    return true
  })

  /* Group booking per pool. */
  const bookingsByPool = new Map<string, typeof allBookings>()
  for (const booking of allBookings) {
    const list = bookingsByPool.get(booking.panenPoolId) ?? []
    list.push(booking)
    bookingsByPool.set(booking.panenPoolId, list)
  }

  /* Summary tiap pool sekalian buat ngumpulin offerId. */
  const offerIds: string[] = []
  const poolIds = poolRows.map((row) => row.poolId)
  const summaries = await Promise.all(poolIds.map((poolId) => getPoolSummary(poolId)))
  for (const summary of summaries) {
    if (!summary) continue
    for (const offer of summary.offers) offerIds.push(offer.id)
  }

  /* Ambil rating sekaligus biar nggak query per item. */
  const ratingRows = await listRatingsForActivities(
    offerIds,
    allBookings.map((booking) => booking.id),
  )
  const { given } = splitRatingsByActivity(ratingRows, userId)

  const providerUserIds = [...new Set(allBookings.map((booking) => booking.providerUserId))]
  const providerRatings = await getRatingSummaries(providerUserIds)

  const pools: HistoryPoolItemDto[] = []
  for (let index = 0; index < poolRows.length; index += 1) {
    const row = poolRows[index]
    const summary = summaries[index]
    if (!summary || !row.closedAt) continue

    const poolBookings = (bookingsByPool.get(row.poolId) ?? []).filter(
      (booking) => booking.closedAt !== null,
    )
    /* Counterparty dari sisi jasa (provider). */
    const bookingCounterparties: HistoryCounterpartyDto[] = poolBookings.map((booking) => {
      const rating = given.get(`booking:${booking.id}`)
      return {
        userId: booking.providerUserId,
        name: booking.providerName,
        role: 'service_provider',
        rating: providerRatings.get(booking.providerUserId) ?? { average: null, count: 0 },
        myRating: rating
          ? {
              id: rating.id,
              reviewerUserId: rating.reviewerUserId,
              reviewerName: rating.reviewerName,
              reviewerRole: rating.reviewerRole,
              reviewType: rating.reviewType,
              score: rating.score,
              message: rating.message,
              createdAt: rating.createdAt,
            }
          : null,
      }
    })

    /* Pool sukses cuma nampilin supplier yang committed, pool batal nampilin semua. */
    const displayOffers =
      row.status === 'completed'
        ? summary.offers.filter((offer) => committedStatuses.includes(offer.status))
        : summary.offers
    const supplierCounterparties: HistoryCounterpartyDto[] = displayOffers.map((offer) => {
      const rating = given.get(`offer:${offer.id}`)
      return {
        userId: offer.supplierUserId,
        name: offer.supplierProfile?.name ?? offer.supplierName,
        role: 'supplier',
        rating: offer.supplierProfile?.rating ?? { average: null, count: 0 },
        myRating: rating
          ? {
              id: rating.id,
              reviewerUserId: rating.reviewerUserId,
              reviewerName: rating.reviewerName,
              reviewerRole: rating.reviewerRole,
              reviewType: rating.reviewType,
              score: rating.score,
              message: rating.message,
              createdAt: rating.createdAt,
            }
          : null,
      }
    })

    const counterparties = [...supplierCounterparties, ...bookingCounterparties]
    const eligibleKeys = [
      ...displayOffers.map((offer) => offer.supplierUserId),
      ...poolBookings.map((booking) => booking.providerUserId),
    ]

    pools.push({
      id: row.poolId,
      requestId: summary.request.id,
      title: summary.request.title,
      status: row.status,
      closedAt: iso(row.closedAt),
      unit: summary.request.unit,
      targetQuantity: summary.request.targetQuantity,
      totals: summary.totals,
      counterparties,
      ratingProgress: ratingProgress(counterparties, eligibleKeys, row.status === 'completed'),
    })
  }

  /* Report terbaru per booking: sudah diurut desc, jadi yang pertama ketemu yang dipakai. */
  const reportRows = filteredBookings.length
    ? await db
        .select({
          serviceBookingId: serviceReports.serviceBookingId,
          status: serviceReports.status,
          submittedAt: serviceReports.submittedAt,
          createdAt: serviceReports.createdAt,
        })
        .from(serviceReports)
        .where(
          inArray(
            serviceReports.serviceBookingId,
            filteredBookings.map((booking) => booking.id),
          ),
        )
        .orderBy(desc(serviceReports.createdAt))
    : []
  const latestReport = new Map<string, (typeof reportRows)[number]>()
  for (const report of reportRows) {
    if (!latestReport.has(report.serviceBookingId)) {
      latestReport.set(report.serviceBookingId, report)
    }
  }

  const bookings: HistoryBookingItemDto[] = filteredBookings.map((booking) => {
    const rating = given.get(`booking:${booking.id}`)
    const report = latestReport.get(booking.id)
    return {
      id: booking.id,
      serviceType: booking.serviceType,
      requestId: booking.requestId,
      requestTitle: booking.requestTitle,
      providerUserId: booking.providerUserId,
      providerName: booking.providerName,
      providerRating: providerRatings.get(booking.providerUserId) ?? {
        average: null,
        count: 0,
      },
      buyerUserId: booking.buyerUserId,
      buyerName: booking.buyerCompanyName,
      buyerRating: { average: null, count: 0 },
      schedule: booking.schedule,
      quotationPrice: booking.quotationPrice,
      currency: booking.currency,
      status: booking.status,
      closedAt: booking.closedAt!,
      myRating: rating
        ? {
            id: rating.id,
            reviewerUserId: rating.reviewerUserId,
            reviewerName: rating.reviewerName,
            reviewerRole: rating.reviewerRole,
            reviewType: rating.reviewType,
            score: rating.score,
            message: rating.message,
            createdAt: rating.createdAt,
          }
        : null,
      receivedRating: null,
      reportStatus: report?.status ?? null,
      reportSubmittedAt: report?.submittedAt ? iso(report.submittedAt) : null,
    }
  })

  return { role: 'buyer', pools, bookings }
}

/* Riwayat supplier: kontribusi sendiri aja, plus batch dan hasil QC-nya. */
async function supplierHistory(
  userId: string,
  filters: HistoryFilters,
): Promise<HistoryResponseDto> {
  const profileRows = await db
    .select({ id: supplierProfiles.id })
    .from(supplierProfiles)
    .where(eq(supplierProfiles.userId, userId))
    .limit(1)
  const profile = profileRows[0]
  if (!profile) return { role: 'supplier', contributions: [] }

  const status = statusFilter(filters.status)
  const q = textFilter(filters.q)

  const offerRows = await db
    .select({
      offerId: supplierOffers.id,
      offerStatus: supplierOffers.status,
      offeredQuantity: supplierOffers.offeredQuantity,
      acceptedQuantity: supplierOffers.acceptedQuantity,
      committedQuantity: supplierOffers.committedQuantity,
      poolId: panenPools.id,
      poolStatus: panenPools.status,
      closedAt: panenPools.closedAt,
      requestId: buyerRequests.id,
      title: buyerRequests.title,
      unit: buyerRequests.unit,
      buyerUserId: buyerProfiles.userId,
      buyerName: buyerProfiles.companyName,
    })
    .from(supplierOffers)
    .innerJoin(panenPools, eq(supplierOffers.panenPoolId, panenPools.id))
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .innerJoin(buyerProfiles, eq(buyerRequests.buyerProfileId, buyerProfiles.id))
    .where(
      and(
        eq(supplierOffers.supplierProfileId, profile.id),
        isNotNull(panenPools.closedAt),
        inArray(panenPools.status, ['completed', 'cancelled']),
        status ? eq(panenPools.status, status) : undefined,
        q,
      ),
    )
    .orderBy(desc(panenPools.closedAt))

  if (offerRows.length === 0) return { role: 'supplier', contributions: [] }

  const offerIds = offerRows.map((row) => row.offerId)
  const batchRows = await db
    .select({
      id: supplyBatches.id,
      offerId: supplyBatches.supplierOfferId,
      code: supplyBatches.batchCode,
      status: supplyBatches.status,
      receivedQuantity: supplyBatches.receivedQuantity,
    })
    .from(supplyBatches)
    .where(inArray(supplyBatches.supplierOfferId, offerIds))
    .orderBy(supplyBatches.batchCode)

  /* Ambil inspeksi terakhir per batch, yang voided di-skip. */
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
  const latestInspection = new Map<string, (typeof inspectionRows)[number]>()
  for (const inspection of inspectionRows) {
    if (inspection.status === 'voided') continue
    if (!latestInspection.has(inspection.batchId)) {
      latestInspection.set(inspection.batchId, inspection)
    }
  }

  const batchesByOffer = new Map<string, typeof batchRows>()
  for (const batch of batchRows) {
    const list = batchesByOffer.get(batch.offerId) ?? []
    list.push(batch)
    batchesByOffer.set(batch.offerId, list)
  }

  const ratingRows = await listRatingsForActivities(offerIds, [])
  const { given, received } = splitRatingsByActivity(ratingRows, userId)

  const buyerUserIds = [...new Set(offerRows.map((row) => row.buyerUserId))]
  const buyerRatings = await getRatingSummaries(buyerUserIds)
  const previews = await getProfilePreviews(buyerUserIds)

  /* Rakit DTO per offer, angka kuantitas dihitung dari batch. */
  const contributions: HistoryContributionItemDto[] = offerRows.map((row) => {
    const ownBatches = batchesByOffer.get(row.offerId) ?? []
    const batches = ownBatches.map((batch) => {
      const inspection = latestInspection.get(batch.id)
      return {
        id: batch.id,
        code: batch.code,
        status: batch.status,
        receivedQuantity: batch.receivedQuantity,
        passedQuantity: inspection?.passedQuantity ?? 0,
        rejectedQuantity: inspection?.rejectedQuantity ?? 0,
      }
    })
    const receivedQuantity = sumReceived(batches)
    const passedQuantity = sumPassed(batches)
    const rejectedQuantity = sumRejected(batches)
    const myRating = given.get(`offer:${row.offerId}`)
    const receivedRating = received.get(`offer:${row.offerId}`)

    return {
      id: row.offerId,
      poolId: row.poolId,
      requestId: row.requestId,
      title: row.title,
      poolStatus: row.poolStatus,
      closedAt: iso(row.closedAt!),
      unit: row.unit,
      buyer: {
        userId: row.buyerUserId,
        name: previews.get(row.buyerUserId)?.name ?? row.buyerName,
        rating: buyerRatings.get(row.buyerUserId) ?? { average: null, count: 0 },
      },
      offerStatus: row.offerStatus,
      committedQuantity: row.committedQuantity,
      receivedQuantity,
      passedQuantity,
      rejectedQuantity,
      passRate: passRate(passedQuantity, receivedQuantity),
      batches,
      myRating: myRating
        ? {
            id: myRating.id,
            reviewerUserId: myRating.reviewerUserId,
            reviewerName: myRating.reviewerName,
            reviewerRole: myRating.reviewerRole,
            reviewType: myRating.reviewType,
            score: myRating.score,
            message: myRating.message,
            createdAt: myRating.createdAt,
          }
        : null,
      receivedRating: receivedRating
        ? {
            id: receivedRating.id,
            reviewerUserId: receivedRating.reviewerUserId,
            reviewerName: receivedRating.reviewerName,
            reviewerRole: receivedRating.reviewerRole,
            reviewType: receivedRating.reviewType,
            score: receivedRating.score,
            message: receivedRating.message,
            createdAt: receivedRating.createdAt,
          }
        : null,
    }
  })

  return { role: 'supplier', contributions }
}

/* Riwayat provider: booking yang sudah closed plus rating yang diterima. */
async function providerHistory(
  userId: string,
  filters: HistoryFilters,
): Promise<HistoryResponseDto> {
  const profileRows = await db
    .select({ id: serviceProviderProfiles.id })
    .from(serviceProviderProfiles)
    .where(eq(serviceProviderProfiles.userId, userId))
    .limit(1)
  const profile = profileRows[0]
  if (!profile) return { role: 'service_provider', bookings: [] }

  const status = statusFilter(filters.status)
  const bookings = (await listBookingSummaries({ providerProfileId: profile.id })).filter(
    (booking) => {
      if (
        booking.closedAt === null ||
        (booking.status !== 'completed' && booking.status !== 'cancelled')
      ) {
        return false
      }
      if (status && booking.status !== status) return false
      if (filters.q?.trim()) {
        const needle = filters.q.trim().toLowerCase()
        return booking.requestTitle.toLowerCase().includes(needle)
      }
      return true
    },
  )

  if (bookings.length === 0) return { role: 'service_provider', bookings: [] }

  /* Provider nggak wajib menilai, jadi cuma rating masuk yang diambil. */
  const ratingRows = await listRatingsForActivities(
    [],
    bookings.map((booking) => booking.id),
  )
  const { received } = splitRatingsByActivity(ratingRows, userId)

  const buyerUserIds = [...new Set(bookings.map((booking) => booking.buyerUserId))]
  const buyerRatings = await getRatingSummaries(buyerUserIds)

  const reportRows = await db
    .select({
      serviceBookingId: serviceReports.serviceBookingId,
      status: serviceReports.status,
      submittedAt: serviceReports.submittedAt,
      createdAt: serviceReports.createdAt,
    })
    .from(serviceReports)
    .where(
      inArray(
        serviceReports.serviceBookingId,
        bookings.map((booking) => booking.id),
      ),
    )
    .orderBy(desc(serviceReports.createdAt))
  const latestReport = new Map<string, (typeof reportRows)[number]>()
  for (const report of reportRows) {
    if (!latestReport.has(report.serviceBookingId)) {
      latestReport.set(report.serviceBookingId, report)
    }
  }

  const items: HistoryBookingItemDto[] = bookings.map((booking) => {
    const receivedRating = received.get(`booking:${booking.id}`)
    const report = latestReport.get(booking.id)
    return {
      id: booking.id,
      serviceType: booking.serviceType,
      requestId: booking.requestId,
      requestTitle: booking.requestTitle,
      providerUserId: booking.providerUserId,
      providerName: booking.providerName,
      providerRating: { average: null, count: 0 },
      buyerUserId: booking.buyerUserId,
      buyerName: booking.buyerCompanyName,
      buyerRating: buyerRatings.get(booking.buyerUserId) ?? { average: null, count: 0 },
      schedule: booking.schedule,
      quotationPrice: booking.quotationPrice,
      currency: booking.currency,
      status: booking.status,
      closedAt: booking.closedAt!,
      myRating: null,
      receivedRating: receivedRating
        ? {
            id: receivedRating.id,
            reviewerUserId: receivedRating.reviewerUserId,
            reviewerName: receivedRating.reviewerName,
            reviewerRole: receivedRating.reviewerRole,
            reviewType: receivedRating.reviewType,
            score: receivedRating.score,
            message: receivedRating.message,
            createdAt: receivedRating.createdAt,
          }
        : null,
      reportStatus: report?.status ?? null,
      reportSubmittedAt: report?.submittedAt ? iso(report.submittedAt) : null,
    }
  })

  return { role: 'service_provider', bookings: items }
}

/* Dispatcher per role, admin nggak punya riwayat transaksi. */
export async function getHistory(
  userId: string,
  role: Role,
  filters: HistoryFilters = {},
): Promise<HistoryResponseDto> {
  if (role === 'buyer') return buyerHistory(userId, filters)
  if (role === 'supplier') return supplierHistory(userId, filters)
  if (role === 'service_provider') return providerHistory(userId, filters)
  return { role: 'admin' }
}
