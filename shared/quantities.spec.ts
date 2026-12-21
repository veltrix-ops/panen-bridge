import { describe, expect, it } from 'vitest'
import {
  computePoolTotals,
  passRate,
  ratioPercent,
  sumCommitted,
  validateInspectionQuantities,
  type BatchQuantityRow,
  type OfferQuantityRow,
} from './quantities'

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

  it('guards division by zero', () => {
    expect(ratioPercent(10, 0)).toBe(0)
    expect(passRate(0, 0)).toBe(0)
  })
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
