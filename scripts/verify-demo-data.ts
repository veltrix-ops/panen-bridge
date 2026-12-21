import 'dotenv/config'
import { pool } from '../server/db/client'
import { getDemoOverview } from '../server/repositories/demoOverview'

const results: { label: string; ok: boolean; detail: string }[] = []

function check(label: string, condition: boolean, detail = ''): void {
  results.push({ label, ok: condition, detail })
}

function equals(label: string, actual: unknown, expected: unknown): void {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  results.push({
    label,
    ok,
    detail: ok ? '' : `actual=${JSON.stringify(actual)} expected=${JSON.stringify(expected)}`,
  })
}

const overview = await getDemoOverview()
const summary = overview.summary

equals('jumlah user per role', overview.counts.usersByRole, {
  buyer: 1,
  supplier: 3,
  service_provider: 2,
  admin: 1,
})
equals('jumlah komoditas', overview.counts.commodities, 1)
equals('jumlah request', overview.counts.requests, 1)
equals('jumlah pool', overview.counts.pools, 1)
equals('jumlah offer', overview.counts.offers, 3)
equals('jumlah batch', overview.counts.batches, 3)
equals('jumlah inspeksi', overview.counts.inspections, 3)
equals('jumlah provider', overview.counts.providers, 2)
equals('jumlah offering', overview.counts.offerings, 3)
equals('jumlah service request', overview.counts.serviceRequests, 1)
equals('jumlah quotation', overview.counts.quotations, 1)
equals('jumlah booking', overview.counts.bookings, 1)

check('ringkasan pool demo tersedia', summary !== null)

if (summary) {
  equals('target kuantitas', summary.request.targetQuantity, 2000)
  equals('committed', summary.totals.committedQuantity, 2000)
  equals('received', summary.totals.receivedQuantity, 2000)
  equals('QC-passed', summary.totals.passedQuantity, 1820)
  equals('rejected', summary.totals.rejectedQuantity, 180)
  equals('pass rate', summary.totals.passRate, 91)
  equals('shortfall', summary.totals.shortfallQuantity, 180)
  equals('kode batch', summary.batches.map((batch) => batch.code), ['PB-001', 'PB-002', 'PB-003'])

  const offerCommitted = summary.offers
    .map((offer) => offer.committedQuantity)
    .sort((a, b) => a - b)
  equals('committed per offer', offerCommitted, [500, 700, 800])

  const offerReceived = summary.offers.reduce((total, offer) => total + offer.receivedQuantity, 0)
  const offerPassed = summary.offers.reduce((total, offer) => total + offer.passedQuantity, 0)
  const offerRejected = summary.offers.reduce((total, offer) => total + offer.rejectedQuantity, 0)

  equals('received offer = received total', offerReceived, summary.totals.receivedQuantity)
  equals('passed offer = passed total', offerPassed, summary.totals.passedQuantity)
  equals('rejected offer = rejected total', offerRejected, summary.totals.rejectedQuantity)

  check(
    'setiap batch passed + rejected <= received',
    summary.batches.every(
      (batch) => batch.passedQuantity + batch.rejectedQuantity <= batch.receivedQuantity,
    ),
  )

  check(
    'tiga supplier tetap terpisah',
    new Set(summary.offers.map((offer) => offer.supplierName)).size === 3,
  )

  check(
    'batch per supplier konsisten dengan offer',
    summary.offers.every((offer) => {
      const ownBatches = summary.batches.filter(
        (batch) => batch.supplierName === offer.supplierName,
      )
      const received = ownBatches.reduce((total, batch) => total + batch.receivedQuantity, 0)
      const passed = ownBatches.reduce((total, batch) => total + batch.passedQuantity, 0)
      return received === offer.receivedQuantity && passed === offer.passedQuantity
    }),
  )
}

const failed = results.filter((result) => !result.ok)

for (const result of results) {
  console.log(`${result.ok ? 'PASS' : 'FAIL'}  ${result.label}${result.detail ? ` — ${result.detail}` : ''}`)
}

console.log(`\n${results.length - failed.length}/${results.length} pemeriksaan lolos.`)

if (failed.length > 0) {
  console.error(`${failed.length} pemeriksaan gagal.`)
  process.exitCode = 1
}

await pool.end()
