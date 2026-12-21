export function ratioPercent(part: number, whole: number): number {
  if (whole <= 0) return 0
  return Math.round((part / whole) * 1000) / 10
}

export interface DemoOffer {
  supplier: string
  offeredKg: number
  committedKg: number
  receivedKg: number
  passedKg: number
  rejectedKg: number
  status: 'accepted' | 'pending'
}

export interface DemoBatch {
  code: string
  supplier: string
  receivedKg: number
  passedKg: number
  rejectedKg: number
  result: 'passed' | 'partially_passed' | 'rejected'
}

export interface DemoStep {
  step: number
  committedKg: number
  receivedKg: number
  qcPassedKg: number
}

export const demoRequest = {
  code: 'RFQ-014',
  commodity: 'Cabai merah',
  targetKg: 2000,
  unit: 'kg',
  destination: 'Singapura',
} as const

export const demoOffers: DemoOffer[] = [
  {
    supplier: 'Pemasok A',
    offeredKg: 500,
    committedKg: 500,
    receivedKg: 500,
    passedKg: 470,
    rejectedKg: 30,
    status: 'accepted',
  },
  {
    supplier: 'Pemasok B',
    offeredKg: 700,
    committedKg: 700,
    receivedKg: 700,
    passedKg: 700,
    rejectedKg: 0,
    status: 'accepted',
  },
  {
    supplier: 'Pemasok C',
    offeredKg: 800,
    committedKg: 800,
    receivedKg: 800,
    passedKg: 650,
    rejectedKg: 150,
    status: 'accepted',
  },
]

export const demoBatches: DemoBatch[] = demoOffers.map((offer, index) => ({
  code: `BATCH-0${index + 1}`,
  supplier: offer.supplier,
  receivedKg: offer.receivedKg,
  passedKg: offer.passedKg,
  rejectedKg: offer.rejectedKg,
  result:
    offer.rejectedKg === 0
      ? 'passed'
      : offer.passedKg === 0
        ? 'rejected'
        : 'partially_passed',
}))

const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0)

export const demoTotals = {
  targetKg: demoRequest.targetKg,
  committedKg: sum(demoOffers.filter((o) => o.status === 'accepted').map((o) => o.committedKg)),
  receivedKg: sum(demoOffers.map((o) => o.receivedKg)),
  passedKg: sum(demoOffers.map((o) => o.passedKg)),
  rejectedKg: sum(demoOffers.map((o) => o.rejectedKg)),
  pendingOfferedKg: sum(demoOffers.filter((o) => o.status === 'pending').map((o) => o.offeredKg)),
  get passRate(): number {
    return ratioPercent(this.passedKg, this.receivedKg)
  },
  get shortfallKg(): number {
    return Math.max(this.targetKg - this.passedKg, 0)
  },
  get commitmentProgress(): number {
    return ratioPercent(this.committedKg, this.targetKg)
  },
  get receivedProgress(): number {
    return ratioPercent(this.receivedKg, this.targetKg)
  },
  get passedProgress(): number {
    return ratioPercent(this.passedKg, this.targetKg)
  },
}

export const demoSteps: DemoStep[] = [
  { step: 1, committedKg: 0, receivedKg: 0, qcPassedKg: 0 },
  { step: 2, committedKg: demoTotals.committedKg, receivedKg: 0, qcPassedKg: 0 },
  { step: 3, committedKg: demoTotals.committedKg, receivedKg: demoTotals.receivedKg, qcPassedKg: 0 },
  {
    step: 4,
    committedKg: demoTotals.committedKg,
    receivedKg: demoTotals.receivedKg,
    qcPassedKg: demoTotals.passedKg,
  },
  {
    step: 5,
    committedKg: demoTotals.committedKg,
    receivedKg: demoTotals.receivedKg,
    qcPassedKg: demoTotals.passedKg,
  },
]
