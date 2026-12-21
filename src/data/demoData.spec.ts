import { describe, expect, it } from 'vitest'
import {
  demoBatches,
  demoOffers,
  demoRequest,
  demoSteps,
  demoTotals,
  ratioPercent,
} from './demoData'

describe('demoData', () => {
  it('reproduces the 2,000 kg red chili scenario', () => {
    expect(demoRequest.commodity).toBe('Cabai merah')
    expect(demoRequest.targetKg).toBe(2000)
    expect(demoOffers.map((offer) => offer.offeredKg)).toEqual([500, 700, 800])
    expect(demoTotals.committedKg).toBe(2000)
    expect(demoTotals.receivedKg).toBe(2000)
    expect(demoTotals.passedKg).toBe(1820)
    expect(demoTotals.rejectedKg).toBe(180)
    expect(demoTotals.passRate).toBe(91)
    expect(demoTotals.shortfallKg).toBe(180)
  })

  it('keeps committed, received and QC-passed separate per step', () => {
    expect(demoSteps).toHaveLength(5)

    expect(demoSteps[0]).toMatchObject({ committedKg: 0, receivedKg: 0, qcPassedKg: 0 })
    expect(demoSteps[1]).toMatchObject({ committedKg: 2000, receivedKg: 0, qcPassedKg: 0 })
    expect(demoSteps[2]).toMatchObject({ committedKg: 2000, receivedKg: 2000, qcPassedKg: 0 })
    expect(demoSteps[3]).toMatchObject({ committedKg: 2000, receivedKg: 2000, qcPassedKg: 1820 })
    expect(demoSteps[4]).toMatchObject({ committedKg: 2000, receivedKg: 2000, qcPassedKg: 1820 })
  })

  it('derives batch rows that sum to the pool totals', () => {
    expect(demoBatches).toHaveLength(3)
    expect(demoBatches.map((batch) => batch.result)).toEqual([
      'partially_passed',
      'passed',
      'partially_passed',
    ])

    const sum = (pick: (batch: (typeof demoBatches)[number]) => number) =>
      demoBatches.reduce((total, batch) => total + pick(batch), 0)

    expect(sum((b) => b.receivedKg)).toBe(demoTotals.receivedKg)
    expect(sum((b) => b.passedKg)).toBe(demoTotals.passedKg)
    expect(sum((b) => b.rejectedKg)).toBe(demoTotals.rejectedKg)
  })

  it('guards division by zero', () => {
    expect(ratioPercent(10, 0)).toBe(0)
    expect(ratioPercent(0, 0)).toBe(0)
    expect(ratioPercent(1820, 2000)).toBe(91)
  })
})
