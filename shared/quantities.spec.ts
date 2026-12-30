/** Unit test hitungan kuantitas pool: committed, received, dan passed harus tetap terpisah. */
import { describe, expect, it } from 'vitest'
import {
  computeCommitmentOutcome,
  computePoolTotals,
  deriveBatchStatus,
  deriveInspectionResult,
  isPositiveQuantity,
  passRate,
  ratioPercent,
  sumCommitted,
  validateInspectionQuantities,
  type BatchQuantityRow,
  type OfferQuantityRow,
} from './quantities.js'

// fixture meniru skenario demo 2.000 kg
const offers: OfferQuantityRow[] = [
  { offeredQuantity: 500, acceptedQuantity: 500, committedQuantity: 500, status: 'received' },
  { offeredQuantity: 700, acceptedQuantity: 700, committedQuantity: 700, status: 'received' },
  { offeredQuantity: 800, acceptedQuantity: 800, committedQuantity: 800, status: 'received' },
]

const batches: BatchQuantityRow[] = [
  { receivedQuantity: 500, passedQuantity: 470, rejectedQuantity: 30 },
  { receivedQuantity: 700, passedQuantity: 700, rejectedQuantity: 0 },
  { receivedQuantity: 800, passedQuantity: 650, rejectedQuantity: 150 },
]

describe('computePoolTotals', () => {
  it('matches the 2.000 kg demo scenario', () => {
    const totals = computePoolTotals({ targetQuantity: 2000, offers, batches })

    expect(totals.committedQuantity).toBe(2000)
    expect(totals.receivedQuantity).toBe(2000)
    expect(totals.passedQuantity).toBe(1820)
    expect(totals.rejectedQuantity).toBe(180)
    expect(totals.passRate).toBe(91)
    expect(totals.shortfallQuantity).toBe(180)
    expect(totals.commitmentProgress).toBe(100)
  })

  it('never merges the three quantities into one value', () => {
    const totals = computePoolTotals({ targetQuantity: 2000, offers, batches })
    expect(totals.committedQuantity).not.toBe(totals.passedQuantity)
    expect(totals.passedQuantity).not.toBe(totals.receivedQuantity)
  })

  it('excludes pending and submitted offers from committed quantity', () => {
    const withPending: OfferQuantityRow[] = [
      ...offers,
      { offeredQuantity: 400, acceptedQuantity: null, committedQuantity: 0, status: 'submitted' },
      { offeredQuantity: 300, acceptedQuantity: null, committedQuantity: 0, status: 'pending_approval' },
    ]

    expect(sumCommitted(withPending)).toBe(2000)
  })

  it('excludes rejected, cancelled, and failed offers from committed quantity', () => {
    const withInactive: OfferQuantityRow[] = [
      ...offers,
      { offeredQuantity: 400, acceptedQuantity: 400, committedQuantity: 400, status: 'rejected' },
      { offeredQuantity: 300, acceptedQuantity: 300, committedQuantity: 300, status: 'cancelled' },
      { offeredQuantity: 200, acceptedQuantity: 200, committedQuantity: 200, status: 'failed' },
    ]

    expect(sumCommitted(withInactive)).toBe(2000)
  })

  it('guards division by zero', () => {
    expect(ratioPercent(10, 0)).toBe(0)
    expect(passRate(0, 0)).toBe(0)
  })
})

describe('computeCommitmentOutcome', () => {
  it('marks request partially fulfilled while below target', () => {
    expect(computeCommitmentOutcome(2000, 500)).toEqual({
      requestStatus: 'partially_fulfilled',
      poolStatus: null,
      intakeOpen: true,
    })
  })

  it('closes intake when committed reaches target', () => {
    expect(computeCommitmentOutcome(2000, 2000)).toEqual({
      requestStatus: 'fulfilled',
      poolStatus: 'target_reached',
      intakeOpen: false,
    })
  })

  it('does not close a zero-target request', () => {
    expect(computeCommitmentOutcome(0, 0)).toEqual({
      requestStatus: 'open',
      poolStatus: null,
      intakeOpen: true,
    })
  })
})

describe('isPositiveQuantity', () => {
  it.each([1, 0.5, 2000])('accepts positive quantity %s', (value) => {
    expect(isPositiveQuantity(value)).toBe(true)
  })

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, null, undefined])(
    'rejects invalid quantity %s',
    (value) => {
      expect(isPositiveQuantity(value)).toBe(false)
    },
  )
})

describe('validateInspectionQuantities', () => {
  it('accepts passed + rejected within received', () => {
    expect(
      validateInspectionQuantities({ receivedQuantity: 500, passedQuantity: 470, rejectedQuantity: 30 }).ok,
    ).toBe(true)
  })

  it('rejects quantities exceeding received', () => {
    const result = validateInspectionQuantities({
      receivedQuantity: 500,
      passedQuantity: 470,
      rejectedQuantity: 40,
    })
    expect(result.ok).toBe(false)
  })

  it('rejects negative values', () => {
    expect(
      validateInspectionQuantities({ receivedQuantity: 500, passedQuantity: -1, rejectedQuantity: 0 }).ok,
    ).toBe(false)
  })
})

describe('deriveInspectionResult', () => {
  it('returns null when no inspected quantity exists', () => {
    expect(
      deriveInspectionResult({ receivedQuantity: 500, passedQuantity: 0, rejectedQuantity: 0 }),
    ).toBeNull()
  })

  it('classifies fully passed, partially passed, and rejected batches', () => {
    expect(
      deriveInspectionResult({ receivedQuantity: 700, passedQuantity: 700, rejectedQuantity: 0 }),
    ).toBe('passed')
    expect(
      deriveInspectionResult({ receivedQuantity: 500, passedQuantity: 470, rejectedQuantity: 30 }),
    ).toBe('partially_passed')
    expect(
      deriveInspectionResult({ receivedQuantity: 500, passedQuantity: 0, rejectedQuantity: 500 }),
    ).toBe('rejected')
  })

  it('treats full passed quantity with partial rejection as partially passed', () => {
    expect(
      deriveInspectionResult({ receivedQuantity: 500, passedQuantity: 470, rejectedQuantity: 0 }),
    ).toBe('partially_passed')
  })
})

describe('deriveBatchStatus', () => {
  it('maps inspection results to batch quality status', () => {
    expect(deriveBatchStatus(null, 500)).toBe('inspection_pending')
    expect(deriveBatchStatus('passed', 700)).toBe('passed')
    expect(deriveBatchStatus('partially_passed', 500)).toBe('partially_passed')
    expect(deriveBatchStatus('rejected', 500)).toBe('rejected')
  })

  it('keeps a passed result pending when received quantity is zero', () => {
    expect(deriveBatchStatus('passed', 0)).toBe('inspection_pending')
  })
})
