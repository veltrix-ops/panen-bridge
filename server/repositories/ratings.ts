/** Semua logic rating: baca, hitung rata-rata, validasi siapa boleh menilai, dan daftar yang belum dinilai. */
import { randomUUID } from 'node:crypto'
import { and, desc, eq, inArray, isNotNull, isNull, or, type SQL } from 'drizzle-orm'
import type {
  PendingReviewDto,
  RatingDto,
  RatingSummaryDto,
} from '../../shared/dto.js'
import {
  isValidRatingScore,
  summarizeRatings,
  type RatingReviewType,
} from '../../shared/ratings.js'
import { COMMITTED_OFFER_STATUSES } from '../../shared/status.js'
import type { Role } from '../../shared/roles.js'
import { db } from '../db/client.js'
import {
  buyerProfiles,
  buyerRequests,
  panenPools,
  ratings,
  serviceBookings,
  serviceProviderProfiles,
  serviceRequests,
  supplierOffers,
  supplierProfiles,
  users,
} from '../db/schema.js'

/** Error bisnis yang sudah bawa status HTTP dan kode, tinggal diteruskan route. */
export class RatingHttpError extends Error {
  constructor(
    readonly status: 400 | 403 | 404 | 409,
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

const iso = (value: Date | string) => new Date(value).toISOString()

const committedStatuses = [...COMMITTED_OFFER_STATUSES] as Array<
  (typeof supplierOffers.status.enumValues)[number]
>

/** rating plus info aktivitas yang dinilai (offer atau booking) */
export interface RatingActivityRow {
  id: string
  reviewerUserId: string
  reviewerName: string
  reviewerRole: Role
  reviewedUserId: string
  reviewType: RatingReviewType
  relatedOfferId: string | null
  relatedBookingId: string | null
  score: number
  message: string | null
  createdAt: string
}

/** select dasar rating + nama dan role penilai */
function ratingSelect() {
  return db
    .select({
      id: ratings.id,
      reviewerUserId: ratings.reviewerUserId,
      reviewerName: users.name,
      reviewerRole: users.role,
      reviewedUserId: ratings.reviewedUserId,
      reviewType: ratings.reviewType,
      relatedOfferId: ratings.relatedOfferId,
      relatedBookingId: ratings.relatedBookingId,
      score: ratings.score,
      message: ratings.message,
      createdAt: ratings.createdAt,
    })
    .from(ratings)
    .innerJoin(users, eq(ratings.reviewerUserId, users.id))
}

type RatingSelectRow = Awaited<ReturnType<typeof ratingSelect>>[number]

/** row DB ke bentuk aplikasi (null dan tanggal dirapikan) */
function mapRatingRow(row: RatingSelectRow): RatingActivityRow {
  return {
    id: row.id,
    reviewerUserId: row.reviewerUserId,
    reviewerName: row.reviewerName,
    reviewerRole: row.reviewerRole,
    reviewedUserId: row.reviewedUserId,
    reviewType: row.reviewType,
    relatedOfferId: row.relatedOfferId ?? null,
    relatedBookingId: row.relatedBookingId ?? null,
    score: row.score,
    message: row.message ?? null,
    createdAt: iso(row.createdAt),
  }
}

/** versi publik: ID aktivitas dan user yang dinilai gak ikut dikirim */
export function toRatingDto(row: RatingActivityRow): RatingDto {
  return {
    id: row.id,
    reviewerUserId: row.reviewerUserId,
    reviewerName: row.reviewerName,
    reviewerRole: row.reviewerRole,
    reviewType: row.reviewType,
    score: row.score,
    message: row.message,
    createdAt: row.createdAt,
  }
}

/** semua rating yang diterima satu user, terbaru dulu */
export async function listRatingsForUser(userId: string): Promise<RatingDto[]> {
  const rows = await ratingSelect()
    .where(eq(ratings.reviewedUserId, userId))
    .orderBy(desc(ratings.createdAt))
  return rows.map((row) => toRatingDto(mapRatingRow(row)))
}

/** rating untuk sekumpulan offer/booking sekaligus */
export async function listRatingsForActivities(
  offerIds: string[],
  bookingIds: string[],
): Promise<RatingActivityRow[]> {
  const conditions: SQL[] = []
  if (offerIds.length) conditions.push(inArray(ratings.relatedOfferId, offerIds))
  if (bookingIds.length) conditions.push(inArray(ratings.relatedBookingId, bookingIds))
  if (!conditions.length) return []
  const rows = await ratingSelect().where(or(...conditions))
  return rows.map(mapRatingRow)
}

/** rata-rata rating banyak user dalam sekali query */
export async function getRatingSummaries(
  userIds: string[],
): Promise<Map<string, RatingSummaryDto>> {
  const result = new Map<string, RatingSummaryDto>()
  if (userIds.length === 0) return result
  const rows = await db
    .select({ reviewedUserId: ratings.reviewedUserId, score: ratings.score })
    .from(ratings)
    .where(inArray(ratings.reviewedUserId, userIds))

  const grouped = new Map<string, number[]>()
  for (const row of rows) {
    const list = grouped.get(row.reviewedUserId) ?? []
    list.push(row.score)
    grouped.set(row.reviewedUserId, list)
  }
  for (const [userId, scores] of grouped) {
    result.set(userId, summarizeRatings(scores))
  }
  return result
}

/** versi satu user dari getRatingSummaries */
export async function getRatingSummary(userId: string): Promise<RatingSummaryDto> {
  const summaries = await getRatingSummaries([userId])
  return summaries.get(userId) ?? { average: null, count: 0 }
}

interface OfferRatingContext {
  offerId: string
  offerStatus: string
  poolId: string
  poolStatus: string
  poolClosedAt: Date | null
  buyerUserId: string
  supplierUserId: string
  requestTitle: string
}

/** data offer yang dibutuhkan buat cek kelayakan rating */
async function loadOfferRatingContext(offerId: string): Promise<OfferRatingContext | null> {
  const rows = await db
    .select({
      offerId: supplierOffers.id,
      offerStatus: supplierOffers.status,
      poolId: panenPools.id,
      poolStatus: panenPools.status,
      poolClosedAt: panenPools.closedAt,
      buyerUserId: buyerProfiles.userId,
      supplierUserId: supplierProfiles.userId,
      requestTitle: buyerRequests.title,
    })
    .from(supplierOffers)
    .innerJoin(panenPools, eq(supplierOffers.panenPoolId, panenPools.id))
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .innerJoin(buyerProfiles, eq(buyerRequests.buyerProfileId, buyerProfiles.id))
    .innerJoin(supplierProfiles, eq(supplierOffers.supplierProfileId, supplierProfiles.id))
    .where(eq(supplierOffers.id, offerId))
    .limit(1)
  return rows[0] ?? null
}

interface BookingRatingContext {
  bookingId: string
  bookingStatus: string
  bookingClosedAt: Date | null
  buyerUserId: string
  providerUserId: string
  serviceType: string
  requestTitle: string
}

/** data booking yang dibutuhkan buat cek kelayakan rating */
async function loadBookingRatingContext(
  bookingId: string,
): Promise<BookingRatingContext | null> {
  const rows = await db
    .select({
      bookingId: serviceBookings.id,
      bookingStatus: serviceBookings.status,
      bookingClosedAt: serviceBookings.closedAt,
      buyerUserId: buyerProfiles.userId,
      providerUserId: serviceProviderProfiles.userId,
      serviceType: serviceRequests.serviceType,
      requestTitle: buyerRequests.title,
    })
    .from(serviceBookings)
    .innerJoin(serviceRequests, eq(serviceBookings.serviceRequestId, serviceRequests.id))
    .innerJoin(buyerProfiles, eq(serviceBookings.buyerProfileId, buyerProfiles.id))
    .innerJoin(
      serviceProviderProfiles,
      eq(serviceBookings.providerProfileId, serviceProviderProfiles.id),
    )
    .innerJoin(panenPools, eq(serviceBookings.panenPoolId, panenPools.id))
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .where(eq(serviceBookings.id, bookingId))
    .limit(1)
  return rows[0] ?? null
}

export interface CreateRatingParams {
  reviewer: { id: string; role: Role; name: string }
  score: number
  message?: string
  relatedOfferId?: string
  relatedBookingId?: string
}

/** Simpan rating setelah lolos validasi: transaksi selesai, penilai memang peserta, dan belum pernah menilai. */
export async function createRating(params: CreateRatingParams): Promise<RatingDto> {
  const { reviewer, score } = params
  if (!isValidRatingScore(score)) {
    throw new RatingHttpError(400, 'VALIDATION_ERROR', 'Skor rating harus 1 sampai 5.')
  }
  const message = params.message?.trim() ? params.message.trim() : null
  if (message && message.length > 500) {
    throw new RatingHttpError(400, 'VALIDATION_ERROR', 'Pesan rating maksimal 500 karakter.')
  }
  /* harus salah satu: offer atau booking, gak boleh dua-duanya atau kosong */
  if (Boolean(params.relatedOfferId) === Boolean(params.relatedBookingId)) {
    throw new RatingHttpError(
      400,
      'VALIDATION_ERROR',
      'Pilih tepat satu aktivitas untuk dinilai.',
    )
  }

  let reviewedUserId: string
  let reviewType: RatingReviewType
  let relatedOfferId: string | null = null
  let relatedBookingId: string | null = null

  /* jalur offer: buyer dan supplier saling menilai */
  if (params.relatedOfferId) {
    const offer = await loadOfferRatingContext(params.relatedOfferId)
    if (!offer) {
      throw new RatingHttpError(404, 'ACTIVITY_NOT_FOUND', 'Aktivitas offer tidak ditemukan.')
    }
    if (!(offer.poolStatus === 'completed' && offer.poolClosedAt)) {
      throw new RatingHttpError(
        409,
        'RATING_NOT_ALLOWED',
        'Rating hanya untuk transaksi yang sudah selesai.',
      )
    }
    if (!(committedStatuses as readonly string[]).includes(offer.offerStatus)) {
      throw new RatingHttpError(
        409,
        'RATING_NOT_ALLOWED',
        'Offer ini tidak dapat dinilai karena bukan bagian komitmen transaksi.',
      )
    }

    if (reviewer.role === 'buyer' && offer.buyerUserId === reviewer.id) {
      reviewedUserId = offer.supplierUserId
      reviewType = 'supplier'
    } else if (reviewer.role === 'supplier' && offer.supplierUserId === reviewer.id) {
      reviewedUserId = offer.buyerUserId
      reviewType = 'buyer'
    } else {
      throw new RatingHttpError(
        403,
        'FORBIDDEN',
        'Anda bukan peserta transaksi untuk offer ini.',
      )
    }
    relatedOfferId = offer.offerId

    const existing = await db
      .select({ id: ratings.id })
      .from(ratings)
      .where(
        and(
          eq(ratings.reviewerUserId, reviewer.id),
          eq(ratings.relatedOfferId, relatedOfferId),
        ),
      )
      .limit(1)
    if (existing[0]) {
      throw new RatingHttpError(409, 'RATING_EXISTS', 'Anda sudah menilai aktivitas ini.')
    }
  /* jalur booking: hanya buyer yang menilai provider */
  } else {
    const booking = await loadBookingRatingContext(params.relatedBookingId!)
    if (!booking) {
      throw new RatingHttpError(404, 'ACTIVITY_NOT_FOUND', 'Aktivitas booking tidak ditemukan.')
    }
    if (!(booking.bookingStatus === 'completed' && booking.bookingClosedAt)) {
      throw new RatingHttpError(
        409,
        'RATING_NOT_ALLOWED',
        'Rating hanya untuk transaksi yang sudah selesai.',
      )
    }
    if (reviewer.role !== 'buyer' || booking.buyerUserId !== reviewer.id) {
      throw new RatingHttpError(
        403,
        'FORBIDDEN',
        'Hanya Buyer transaksi yang dapat menilai Service Provider.',
      )
    }
    reviewedUserId = booking.providerUserId
    reviewType = 'service_provider'
    relatedBookingId = booking.bookingId

    const existing = await db
      .select({ id: ratings.id })
      .from(ratings)
      .where(
        and(
          eq(ratings.reviewerUserId, reviewer.id),
          eq(ratings.relatedBookingId, relatedBookingId),
        ),
      )
      .limit(1)
    if (existing[0]) {
      throw new RatingHttpError(409, 'RATING_EXISTS', 'Anda sudah menilai aktivitas ini.')
    }
  }

  if (reviewedUserId === reviewer.id) {
    throw new RatingHttpError(403, 'SELF_RATING', 'Tidak dapat menilai diri sendiri.')
  }

  /** ER_DUP_ENTRY = jaga-jaga kalau dua request barengan lolos cek di atas */
  const id = randomUUID()
  try {
    await db.insert(ratings).values({
      id,
      reviewerUserId: reviewer.id,
      reviewedUserId,
      reviewType,
      relatedOfferId,
      relatedBookingId,
      score,
      message,
    })
  } catch (error) {
    const code = (error as { code?: string }).code
    if (code === 'ER_DUP_ENTRY') {
      throw new RatingHttpError(409, 'RATING_EXISTS', 'Anda sudah menilai aktivitas ini.')
    }
    throw error
  }

  const rows = await ratingSelect().where(eq(ratings.id, id)).limit(1)
  if (!rows[0]) {
    return {
      id,
      reviewerUserId: reviewer.id,
      reviewerName: reviewer.name,
      reviewerRole: reviewer.role,
      reviewType,
      score,
      message,
      createdAt: new Date().toISOString(),
    }
  }
  return toRatingDto(mapRatingRow(rows[0]))
}

/** To-do rating: transaksi selesai yang belum dinilai user ini. Provider dan admin gak punya. */
export async function listPendingReviews(
  user: { id: string; role: Role },
): Promise<PendingReviewDto[]> {
  if (user.role === 'service_provider' || user.role === 'admin') return []
  const result: PendingReviewDto[] = []

  if (user.role === 'buyer') {
    const offerRows = await db
      .select({
        offerId: supplierOffers.id,
        title: buyerRequests.title,
        closedAt: panenPools.closedAt,
        counterpartyUserId: users.id,
        counterpartyName: supplierProfiles.supplierName,
      })
      .from(supplierOffers)
      .innerJoin(panenPools, eq(supplierOffers.panenPoolId, panenPools.id))
      .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
      .innerJoin(buyerProfiles, eq(buyerRequests.buyerProfileId, buyerProfiles.id))
      .innerJoin(supplierProfiles, eq(supplierOffers.supplierProfileId, supplierProfiles.id))
      .innerJoin(users, eq(supplierProfiles.userId, users.id))
      /* leftJoin + isNull(ratings.id) = cari yang belum ada rating-nya */
      .leftJoin(
        ratings,
        and(eq(ratings.reviewerUserId, user.id), eq(ratings.relatedOfferId, supplierOffers.id)),
      )
      .where(
        and(
          eq(buyerProfiles.userId, user.id),
          eq(panenPools.status, 'completed'),
          isNotNull(panenPools.closedAt),
          inArray(supplierOffers.status, committedStatuses),
          isNull(ratings.id),
        ),
      )
      .orderBy(desc(panenPools.closedAt))

    for (const row of offerRows) {
      if (!row.closedAt) continue
      result.push({
        key: `offer:${row.offerId}`,
        activityType: 'offer',
        activityId: row.offerId,
        reviewType: 'supplier',
        title: row.title,
        counterparty: {
          userId: row.counterpartyUserId,
          name: row.counterpartyName,
          role: 'supplier',
        },
        closedAt: iso(row.closedAt),
      })
    }

    const bookingRows = await db
      .select({
        bookingId: serviceBookings.id,
        title: buyerRequests.title,
        serviceType: serviceRequests.serviceType,
        closedAt: serviceBookings.closedAt,
        counterpartyUserId: users.id,
        counterpartyName: serviceProviderProfiles.companyName,
      })
      .from(serviceBookings)
      .innerJoin(serviceRequests, eq(serviceBookings.serviceRequestId, serviceRequests.id))
      .innerJoin(buyerProfiles, eq(serviceBookings.buyerProfileId, buyerProfiles.id))
      .innerJoin(
        serviceProviderProfiles,
        eq(serviceBookings.providerProfileId, serviceProviderProfiles.id),
      )
      .innerJoin(users, eq(serviceProviderProfiles.userId, users.id))
      .innerJoin(panenPools, eq(serviceBookings.panenPoolId, panenPools.id))
      .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
      .leftJoin(
        ratings,
        and(eq(ratings.reviewerUserId, user.id), eq(ratings.relatedBookingId, serviceBookings.id)),
      )
      .where(
        and(
          eq(buyerProfiles.userId, user.id),
          eq(serviceBookings.status, 'completed'),
          isNotNull(serviceBookings.closedAt),
          isNull(ratings.id),
        ),
      )
      .orderBy(desc(serviceBookings.closedAt))

    for (const row of bookingRows) {
      if (!row.closedAt) continue
      result.push({
        key: `booking:${row.bookingId}`,
        activityType: 'booking',
        activityId: row.bookingId,
        reviewType: 'service_provider',
        title: `${row.serviceType} — ${row.title}`,
        counterparty: {
          userId: row.counterpartyUserId,
          name: row.counterpartyName,
          role: 'service_provider',
        },
        closedAt: iso(row.closedAt),
      })
    }
  }

  /* supplier menilai balik buyer */
  if (user.role === 'supplier') {
    const rows = await db
      .select({
        offerId: supplierOffers.id,
        title: buyerRequests.title,
        closedAt: panenPools.closedAt,
        counterpartyUserId: users.id,
        counterpartyName: buyerProfiles.companyName,
      })
      .from(supplierOffers)
      .innerJoin(supplierProfiles, eq(supplierOffers.supplierProfileId, supplierProfiles.id))
      .innerJoin(panenPools, eq(supplierOffers.panenPoolId, panenPools.id))
      .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
      .innerJoin(buyerProfiles, eq(buyerRequests.buyerProfileId, buyerProfiles.id))
      .innerJoin(users, eq(buyerProfiles.userId, users.id))
      .leftJoin(
        ratings,
        and(eq(ratings.reviewerUserId, user.id), eq(ratings.relatedOfferId, supplierOffers.id)),
      )
      .where(
        and(
          eq(supplierProfiles.userId, user.id),
          eq(panenPools.status, 'completed'),
          isNotNull(panenPools.closedAt),
          inArray(supplierOffers.status, committedStatuses),
          isNull(ratings.id),
        ),
      )
      .orderBy(desc(panenPools.closedAt))

    for (const row of rows) {
      if (!row.closedAt) continue
      result.push({
        key: `offer:${row.offerId}`,
        activityType: 'offer',
        activityId: row.offerId,
        reviewType: 'buyer',
        title: row.title,
        counterparty: {
          userId: row.counterpartyUserId,
          name: row.counterpartyName,
          role: 'buyer',
        },
        closedAt: iso(row.closedAt),
      })
    }
  }

  return result
}
