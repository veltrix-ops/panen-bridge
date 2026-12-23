import 'dotenv/config'
import { and, asc, eq, inArray } from 'drizzle-orm'
import { db, pool } from '../server/db/client'
import { getDemoOverview } from '../server/repositories/demoOverview'
import {
  buyerRequests,
  groupChatMembers,
  groupChatMessages,
  groupChats,
  regions,
  requestServiceAssignments,
  serviceOfferings,
  serviceProviderProfiles,
  users,
} from '../server/db/schema'

const DEMO_REQUEST_ID = '44444444-4444-4444-8444-444444444401'
const DEMO_POOL_ID = '55555555-5555-4555-8555-555555555501'
const DEMO_CHAT_ID = 'abababab-abab-4bab-8bab-ababababab01'
const DEMO_BUYER_USER_ID = '11111111-1111-4111-8111-111111111101'
const DEMO_BUYER_EMAIL = 'buyer@demo.panenbridge.id'
const DEMO_SUPPLIER_EMAIL = 'tani.makmur@demo.panenbridge.id'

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
  service_provider: 4,
  admin: 1,
})
equals('jumlah wilayah referensi', overview.counts.regions, 9)
equals('jumlah komoditas', overview.counts.commodities, 1)
equals('jumlah request', overview.counts.requests, 1)
equals('jumlah pool', overview.counts.pools, 1)
equals('jumlah offer', overview.counts.offers, 3)
equals('jumlah batch', overview.counts.batches, 3)
equals('jumlah inspeksi', overview.counts.inspections, 3)
equals('jumlah provider', overview.counts.providers, 4)
equals('jumlah offering', overview.counts.offerings, 5)
equals('jumlah penugasan layanan', overview.counts.requestServiceAssignments, 2)
equals('jumlah service request', overview.counts.serviceRequests, 1)
equals('jumlah quotation', overview.counts.quotations, 1)
equals('jumlah booking', overview.counts.bookings, 1)
equals('jumlah group chat', overview.counts.groupChats, 1)
equals('jumlah anggota group chat', overview.counts.groupChatMembers, 2)
equals('jumlah pesan group chat', overview.counts.groupChatMessages, 4)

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

const requestRows = await db
  .select({
    targetQuantity: buyerRequests.targetQuantity,
    minRequestQuantity: buyerRequests.minRequestQuantity,
    useServiceProvider: buyerRequests.useServiceProvider,
    regionProvinceCode: buyerRequests.regionProvinceCode,
    regionRegencyCode: buyerRequests.regionRegencyCode,
    regionDistrictCode: buyerRequests.regionDistrictCode,
  })
  .from(buyerRequests)
  .where(eq(buyerRequests.id, DEMO_REQUEST_ID))
  .limit(1)
const demoRequest = requestRows[0]

check('request demo tersedia', Boolean(demoRequest))
if (demoRequest) {
  equals('minimum request demo', demoRequest.minRequestQuantity, 500)
  equals('request demo memakai service provider', demoRequest.useServiceProvider, true)
  equals('wilayah target request demo', [
    demoRequest.regionProvinceCode,
    demoRequest.regionRegencyCode,
    demoRequest.regionDistrictCode,
  ], ['34', '3404', '3404070'])
  check(
    'minimum request tidak melebihi total request',
    (demoRequest.minRequestQuantity ?? Number.POSITIVE_INFINITY) <= demoRequest.targetQuantity,
  )
}

const regionRows = await db
  .select({
    code: regions.code,
    name: regions.name,
    level: regions.level,
    parentCode: regions.parentCode,
  })
  .from(regions)
  .orderBy(asc(regions.code))

const province = regionRows.find((region) => region.code === '34')
const regency = regionRows.find((region) => region.code === '3404')
const district = regionRows.find((region) => region.code === '3404070')

equals('jumlah wilayah seed', regionRows.length, 9)
equals('provinsi demo', province?.name, 'DI Yogyakarta')
equals('kabupaten demo', regency?.name, 'Kabupaten Sleman')
equals('kecamatan demo', district?.name, 'Kecamatan Depok')
check('kabupaten demo berada di provinsi demo', regency?.parentCode === '34')
check('kecamatan demo berada di kabupaten demo', district?.parentCode === '3404')

const assignmentRows = await db
  .select({
    serviceType: requestServiceAssignments.serviceType,
    status: requestServiceAssignments.status,
    providerCompany: serviceProviderProfiles.companyName,
    providerRole: users.role,
    offeringId: serviceOfferings.id,
    offeringStatus: serviceOfferings.status,
  })
  .from(requestServiceAssignments)
  .innerJoin(
    serviceProviderProfiles,
    eq(requestServiceAssignments.providerProfileId, serviceProviderProfiles.id),
  )
  .innerJoin(users, eq(serviceProviderProfiles.userId, users.id))
  .leftJoin(
    serviceOfferings,
    and(
      eq(serviceOfferings.providerProfileId, serviceProviderProfiles.id),
      eq(serviceOfferings.serviceType, requestServiceAssignments.serviceType),
    ),
  )
  .where(eq(requestServiceAssignments.buyerRequestId, DEMO_REQUEST_ID))
  .orderBy(asc(requestServiceAssignments.serviceType))

equals('jumlah penugasan request demo', assignmentRows.length, 2)
equals('kategori penugasan demo', assignmentRows.map((row) => row.serviceType), [
  'Quality Inspection',
  'Transportasi & Logistik',
])
check(
  'semua penugasan memakai akun service_provider',
  assignmentRows.every((row) => row.providerRole === 'service_provider'),
)
check(
  'semua penugasan punya offering aktif',
  assignmentRows.every((row) => row.offeringId !== null && row.offeringStatus === 'active'),
)
check(
  'semua penugasan berstatus assigned',
  assignmentRows.every((row) => row.status === 'assigned'),
)
equals(
  'perusahaan QC pada penugasan demo',
  assignmentRows.find((row) => row.serviceType === 'Quality Inspection')?.providerCompany,
  'FreshCheck QC Services',
)
equals(
  'perusahaan transportasi pada penugasan demo',
  assignmentRows.find((row) => row.serviceType === 'Transportasi & Logistik')?.providerCompany,
  'CV Logistik Tani',
)

const newProviderRows = await db
  .select({
    email: users.email,
    role: users.role,
    companyName: serviceProviderProfiles.companyName,
  })
  .from(users)
  .innerJoin(serviceProviderProfiles, eq(serviceProviderProfiles.userId, users.id))
  .where(
    inArray(users.email, [
      'logistik@demo.panenbridge.id',
      'pengering@demo.panenbridge.id',
    ]),
  )
  .orderBy(asc(users.email))

equals('email provider baru', newProviderRows.map((row) => row.email), [
  'logistik@demo.panenbridge.id',
  'pengering@demo.panenbridge.id',
])
check(
  'provider baru memakai role service_provider',
  newProviderRows.every((row) => row.role === 'service_provider'),
)
equals('perusahaan provider baru', newProviderRows.map((row) => row.companyName), [
  'CV Logistik Tani',
  'CV Pengering Nusantara',
])

const newCategoryRows = await db
  .select({ serviceType: serviceOfferings.serviceType })
  .from(serviceOfferings)
  .where(
    inArray(serviceOfferings.serviceType, ['Transportasi & Logistik', 'Pengeringan']),
  )
  .orderBy(asc(serviceOfferings.serviceType))
equals('kategori layanan baru tersedia', newCategoryRows.map((row) => row.serviceType), [
  'Pengeringan',
  'Transportasi & Logistik',
])

const chatRows = await db
  .select({
    id: groupChats.id,
    buyerRequestId: groupChats.buyerRequestId,
    panenPoolId: groupChats.panenPoolId,
    status: groupChats.status,
    createdByUserId: groupChats.createdByUserId,
  })
  .from(groupChats)
  .where(eq(groupChats.id, DEMO_CHAT_ID))
  .limit(1)
const chat = chatRows[0]

check('group chat demo tersedia', Boolean(chat))
equals('chat demo terhubung ke request demo', chat?.buyerRequestId, DEMO_REQUEST_ID)
equals('chat demo terhubung ke pool demo', chat?.panenPoolId, DEMO_POOL_ID)
equals('status chat demo', chat?.status, 'open')
equals('pembuat chat demo adalah buyer', chat?.createdByUserId, DEMO_BUYER_USER_ID)

const memberRows = await db
  .select({
    userId: groupChatMembers.userId,
    email: users.email,
    memberRole: groupChatMembers.memberRole,
  })
  .from(groupChatMembers)
  .innerJoin(users, eq(groupChatMembers.userId, users.id))
  .where(eq(groupChatMembers.chatId, DEMO_CHAT_ID))
  .orderBy(asc(users.email))

equals('anggota chat demo', memberRows.map((row) => row.email), [
  DEMO_BUYER_EMAIL,
  DEMO_SUPPLIER_EMAIL,
])
equals('role anggota chat demo', memberRows.map((row) => row.memberRole), ['buyer', 'supplier'])

const memberIds = new Set(memberRows.map((row) => row.userId))

const messageRows = await db
  .select({
    id: groupChatMessages.id,
    senderUserId: groupChatMessages.senderUserId,
    body: groupChatMessages.body,
  })
  .from(groupChatMessages)
  .where(eq(groupChatMessages.chatId, DEMO_CHAT_ID))
  .orderBy(asc(groupChatMessages.createdAt), asc(groupChatMessages.id))

equals('jumlah pesan chat demo', messageRows.length, 4)
check(
  'semua pesan chat dikirim anggota',
  messageRows.every((message) => memberIds.has(message.senderUserId)),
)
check(
  'semua pesan chat punya isi',
  messageRows.every((message) => message.body.trim().length > 0),
)
check(
  'pesan chat melibatkan kedua anggota',
  new Set(messageRows.map((message) => message.senderUserId)).size === 2,
)

const failed = results.filter((result) => !result.ok)

for (const result of results) {
  console.log(
    `${result.ok ? 'PASS' : 'FAIL'}  ${result.label}${result.detail ? ` - ${result.detail}` : ''}`,
  )
}

console.log(`\n${results.length - failed.length}/${results.length} pemeriksaan lolos.`)

if (failed.length > 0) {
  console.error(`${failed.length} pemeriksaan gagal.`)
  process.exitCode = 1
}

await pool.end()
