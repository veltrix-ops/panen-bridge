/**
 * Aturan rating v1.2 (PRD §9.2, roadmap Phase 6.5).
 * Rating = bintang 1-5 + pesan opsional; satu rating per counterparty per aktivitas.
 */

import type { RatingSummaryDto } from './dto.js'

/* Progress rating per item history: berapa counterparty, sudah dan belum dinilai. */
export interface HistoryRatingProgress {
  counterpartyCount: number
  ratedCount: number
  pendingCount: number
}

/* Batas skor dan panjang pesan. */
export const RATING_SCORE_MIN = 1
export const RATING_SCORE_MAX = 5
export const RATING_MESSAGE_MAX = 500

export const RATING_REVIEW_TYPES = ['supplier', 'buyer', 'service_provider'] as const

export type RatingReviewType = (typeof RATING_REVIEW_TYPES)[number]

/* Skor harus integer 1-5. */
export function isValidRatingScore(score: number): boolean {
  return Number.isInteger(score) && score >= RATING_SCORE_MIN && score <= RATING_SCORE_MAX
}

/* Rata-rata dibulatin 1 desimal, null kalau belum ada rating. */
export function summarizeRatings(scores: number[]): RatingSummaryDto {
  const valid = scores.filter((score) => Number.isFinite(score))
  if (valid.length === 0) return { average: null, count: 0 }
  const total = valid.reduce((sum, score) => sum + score, 0)
  return { average: Math.round((total / valid.length) * 10) / 10, count: valid.length }
}

/** Rating hanya untuk transaksi completed yang sudah punya closed_at. */
export function isRatingEligibleTransaction(input: {
  status: string
  closedAt: Date | string | null
}): boolean {
  return input.status === 'completed' && input.closedAt !== null
}

/* Type guard buat review type. */
export function isValidReviewType(value: string): value is RatingReviewType {
  return (RATING_REVIEW_TYPES as readonly string[]).includes(value)
}

/** Rating opsional: counterparty yang belum dinilai tidak memblokir transaksi. */
export function buildRatingProgress(
  counterpartyCount: number,
  ratedCount: number,
  canRate: boolean,
): HistoryRatingProgress {
  if (!canRate || counterpartyCount <= 0) {
    return { counterpartyCount: 0, ratedCount: 0, pendingCount: 0 }
  }
  const rated = Math.max(0, Math.min(ratedCount, counterpartyCount))
  return {
    counterpartyCount,
    ratedCount: rated,
    pendingCount: counterpartyCount - rated,
  }
}

/* Field minimal yang dibutuhin buat misahin rating, biar tipe row-nya fleksibel. */
export interface RatingActivityLike {
  reviewerUserId: string
  reviewedUserId: string
  relatedOfferId: string | null
  relatedBookingId: string | null
}

export interface SplitRatings<T extends RatingActivityLike> {
  given: Map<string, T>
  received: Map<string, T>
}

/** Pisahkan rating yang diberikan/diterima oleh satu pengguna, scoped per aktivitas. */
export function splitRatingsByActivity<T extends RatingActivityLike>(
  rows: T[],
  viewerUserId: string,
): SplitRatings<T> {
  const given = new Map<string, T>()
  const received = new Map<string, T>()
  for (const row of rows) {
    const key = row.relatedOfferId
      ? `offer:${row.relatedOfferId}`
      : row.relatedBookingId
        ? `booking:${row.relatedBookingId}`
        : null
    if (!key) continue
    if (row.reviewerUserId === viewerUserId) given.set(key, row)
    if (row.reviewedUserId === viewerUserId) received.set(key, row)
  }
  return { given, received }
}
