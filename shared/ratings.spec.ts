/* Test aturan rating: skor, tipe review, eligibility, ringkasan, dan isolasi antar user. */
import { describe, expect, it } from 'vitest'
import {
  buildRatingProgress,
  isRatingEligibleTransaction,
  isValidRatingScore,
  isValidReviewType,
  splitRatingsByActivity,
  summarizeRatings,
} from './ratings.js'

describe('rating rules', () => {
  it('only accepts integer scores 1-5', () => {
    expect(isValidRatingScore(1)).toBe(true)
    expect(isValidRatingScore(5)).toBe(true)
    expect(isValidRatingScore(0)).toBe(false)
    expect(isValidRatingScore(6)).toBe(false)
    expect(isValidRatingScore(4.5)).toBe(false)
  })

  it('accepts only known review types', () => {
    expect(isValidReviewType('supplier')).toBe(true)
    expect(isValidReviewType('buyer')).toBe(true)
    expect(isValidReviewType('service_provider')).toBe(true)
    expect(isValidReviewType('admin')).toBe(false)
  })

  it('only allows ratings for completed transactions with closed_at', () => {
    expect(
      isRatingEligibleTransaction({ status: 'completed', closedAt: '2026-12-22T10:00:00Z' }),
    ).toBe(true)
    expect(
      isRatingEligibleTransaction({ status: 'cancelled', closedAt: '2026-12-22T10:00:00Z' }),
    ).toBe(false)
    expect(
      isRatingEligibleTransaction({ status: 'completed', closedAt: null }),
    ).toBe(false)
    expect(
      isRatingEligibleTransaction({ status: 'disputed', closedAt: '2026-12-22T10:00:00Z' }),
    ).toBe(false)
  })

  it('summarizes average rounded to one decimal and count', () => {
    expect(summarizeRatings([])).toEqual({ average: null, count: 0 })
    expect(summarizeRatings([5, 4])).toEqual({ average: 4.5, count: 2 })
    expect(summarizeRatings([5, 4, 4])).toEqual({ average: 4.3, count: 3 })
  })
})

describe('rating progress and role isolation', () => {
  it('treats rating as optional even with 1 buyer x 20 suppliers', () => {
    const progress = buildRatingProgress(20, 3, true)
    expect(progress).toEqual({ counterpartyCount: 20, ratedCount: 3, pendingCount: 17 })
    expect(buildRatingProgress(20, 0, true).pendingCount).toBe(20)
  })

  it('returns zero progress for cancelled transactions', () => {
    expect(buildRatingProgress(3, 0, false)).toEqual({
      counterpartyCount: 0,
      ratedCount: 0,
      pendingCount: 0,
    })
  })

  it('isolates given and received ratings per viewer', () => {
    /* data campuran: dua arah di offer yang sama, plus booking dan buyer lain */
    const rows = [
      {
        id: 'r1',
        reviewerUserId: 'buyer',
        reviewedUserId: 'supplier-a',
        relatedOfferId: 'offer-1',
        relatedBookingId: null,
      },
      {
        id: 'r2',
        reviewerUserId: 'supplier-a',
        reviewedUserId: 'buyer',
        relatedOfferId: 'offer-1',
        relatedBookingId: null,
      },
      {
        id: 'r3',
        reviewerUserId: 'buyer',
        reviewedUserId: 'provider',
        relatedOfferId: null,
        relatedBookingId: 'booking-1',
      },
      {
        id: 'r4',
        reviewerUserId: 'other-buyer',
        reviewedUserId: 'supplier-a',
        relatedOfferId: 'offer-2',
        relatedBookingId: null,
      },
    ]

    const buyerView = splitRatingsByActivity(rows, 'buyer')
    expect([...buyerView.given.keys()].sort()).toEqual(['booking:booking-1', 'offer:offer-1'])
    expect([...buyerView.received.keys()]).toEqual(['offer:offer-1'])

    const supplierView = splitRatingsByActivity(rows, 'supplier-a')
    expect([...supplierView.given.keys()]).toEqual(['offer:offer-1'])
    expect([...supplierView.received.keys()].sort()).toEqual(['offer:offer-1', 'offer:offer-2'])
    expect(supplierView.given.has('booking:booking-1')).toBe(false)

    const providerView = splitRatingsByActivity(rows, 'provider')
    expect([...providerView.given.keys()]).toEqual([])
    expect([...providerView.received.keys()]).toEqual(['booking:booking-1'])
  })
})
