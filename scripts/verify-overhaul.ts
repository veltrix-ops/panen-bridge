/**
 * Verifikasi konsolidasi alur (overhaul):
 * RFQ dengan Service Provider -> permintaan layanan otomatis -> quotation provider
 * -> booking -> group chat dengan provider -> monitoring admin.
 *
 * Prasyarat: API berjalan (`npm run dev:api`) dan database seed (`npm run db:init`).
 * Skrip ini MENULIS data; jalankan `npm run db:init` setelah selesai.
 */
export {}

const baseUrl = (process.env.API_BASE_URL ?? 'http://localhost:8787').replace(/\/$/, '')

const results: { label: string; ok: boolean; detail: string }[] = []

/* catat hasil cek; semua dikumpulkan dulu, di-print di akhir */
function check(label: string, ok: boolean, detail = ''): void {
  results.push({ label, ok, detail })
}

/* bandingkan lewat JSON biar object/array ikut bisa dicek */
function equals(label: string, actual: unknown, expected: unknown): void {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  results.push({
    label,
    ok,
    detail: ok ? '' : `actual=${JSON.stringify(actual)} expected=${JSON.stringify(expected)}`,
  })
}

interface ApiResponse {
  status: number
  body: any
  cookie: string
}

/* wrapper fetch ke API, sekalian tangkap cookie session buat request berikutnya */
async function request(
  method: string,
  path: string,
  options: { cookie?: string; body?: unknown } = {},
): Promise<ApiResponse> {
  const headers: Record<string, string> = {}
  if (options.cookie) headers.Cookie = options.cookie
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  })
  const text = await response.text()
  let body: any = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = text
  }
  /* getSetCookie belum ada di semua runtime Node, jadi ada fallback */
  const rawCookies =
    typeof (response.headers as any).getSetCookie === 'function'
      ? (response.headers as any).getSetCookie()
      : [response.headers.get('set-cookie')].filter(Boolean)
  const cookie = rawCookies.map((value: string) => value.split(';')[0]).join('; ')
  return { status: response.status, body, cookie }
}

/* login akun demo, balikin cookie-nya */
async function login(email: string): Promise<string> {
  const response = await request('POST', '/auth/login', {
    body: { email, password: 'Demo1234!' },
  })
  if (response.status !== 200 || !response.cookie) {
    throw new Error(`Login gagal untuk ${email}: ${response.status}`)
  }
  return response.cookie
}

/* ID profil provider dari data seed; title pakai timestamp biar tiap run unik */
const QC_PROFILE_ID = '22222222-2222-4222-8222-222222222205'
const LOGISTICS_PROFILE_ID = '22222222-2222-4222-8222-222222222207'
const title = `Overhaul E2E ${Date.now()}`

/* login semua role sekaligus biar cepat */
const [buyer, supplierA, qc, logistics, admin] = await Promise.all([
  login('buyer@demo.panenbridge.id'),
  login('tani.makmur@demo.panenbridge.id'),
  login('qc@demo.panenbridge.id'),
  login('logistik@demo.panenbridge.id'),
  login('admin@demo.panenbridge.id'),
])

// 1. Daftar permintaan buyer sudah membawa sinyal tindakan.
const buyerListBefore = await request('GET', '/buyer/requests', { cookie: buyer })
check(
  'daftar permintaan buyer memuat hitungan tindakan',
  buyerListBefore.status === 200 &&
    Array.isArray(buyerListBefore.body?.data) &&
    buyerListBefore.body.data.length > 0 &&
    ['offerCount', 'pendingOfferCount', 'serviceRequestCount', 'pendingQuotationCount'].every(
      (key) => typeof buyerListBefore.body.data[0][key] === 'number',
    ),
)

// 2. RFQ dengan dua Service Provider.
const create = await request('POST', '/buyer/requests', {
  cookie: buyer,
  body: {
    title,
    targetQuantity: 1000,
    minRequestQuantity: 500,
    unit: 'kg',
    qualitySpecification: { grade: 'A' },
    deliveryAddress: {
      countryCode: 'SG',
      cityName: 'Singapore',
      streetAddress: '10 Pasir Panjang Road',
      postalCode: '117438',
    },
    provinceCode: '34',
    regencyCode: '3404',
    districtCode: '3404070',
    useServiceProvider: true,
    deadline: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
    requiredServices: [],
    notes: 'Uji konsolidasi alur end-to-end.',
    assignments: [
      { serviceType: 'Quality Inspection', providerProfileId: QC_PROFILE_ID },
      { serviceType: 'Transportasi & Logistik', providerProfileId: LOGISTICS_PROFILE_ID },
    ],
  },
})
equals('create RFQ dengan provider 201', create.status, 201)
const requestId = create.body?.data?.requestId as string
const poolId = create.body?.data?.poolId as string
check('create RFQ mengembalikan requestId + poolId', Boolean(requestId) && Boolean(poolId))

// 3. Permintaan layanan otomatis terbentuk dan terhubung.
const detailAfterCreate = await request('GET', `/buyer/requests/${requestId}`, { cookie: buyer })
const autoRequests = detailAfterCreate.body?.data?.serviceRequests ?? []
equals('dua assignment tersimpan', detailAfterCreate.body?.data?.assignments?.length, 2)
equals('dua permintaan layanan otomatis dibuat', autoRequests.length, 2)
check(
  'permintaan otomatis mencakup kedua kategori layanan',
  autoRequests.some((row: any) => row.serviceType === 'Quality Inspection') &&
    autoRequests.some((row: any) => row.serviceType === 'Transportasi & Logistik'),
)
check(
  'permintaan otomatis membawa lokasi wilayah dan jadwal tenggat',
  autoRequests.every(
    (row: any) =>
      typeof row.location === 'string' &&
      row.location.length > 0 &&
      row.requiredSchedule === '2026-12-31' &&
      row.status === 'requested',
  ),
)
check(
  'permintaan otomatis membawa provider terpilih',
  autoRequests.some(
    (row: any) =>
      row.serviceType === 'Quality Inspection' &&
      row.assignedProviderName === 'FreshCheck QC Services',
  ) &&
    autoRequests.some(
      (row: any) =>
        row.serviceType === 'Transportasi & Logistik' &&
        row.assignedProviderName === 'CV Logistik Tani',
    ),
)
const qcServiceRequest = autoRequests.find((row: any) => row.serviceType === 'Quality Inspection')
const logisticsServiceRequest = autoRequests.find(
  (row: any) => row.serviceType === 'Transportasi & Logistik',
)

// 4. Provider langsung melihat permintaan layanan yang dapat di-quote.
const qcRequests = await request('GET', '/service-requests', { cookie: qc })
const qcRow = qcRequests.body?.data?.find((row: any) => row.id === qcServiceRequest?.id)
check('provider QC melihat permintaan otomatis', Boolean(qcRow))
check('provider QC belum punya quotation', qcRow?.myQuotation === null)
const logisticsRequests = await request('GET', '/service-requests', { cookie: logistics })
check(
  'provider logistik melihat permintaan otomatis',
  logisticsRequests.body?.data?.some((row: any) => row.id === logisticsServiceRequest?.id) === true,
)
const qcAssignments = await request('GET', '/providers/assignments', { cookie: qc })
const qcAssignment = qcAssignments.body?.data?.find(
  (row: any) =>
    row.requestId === requestId && row.serviceType === 'Quality Inspection',
)
check('penugasan QC tersedia bagi provider', Boolean(qcAssignment))
const qcAssignmentDetail = await request(
  'GET',
  `/providers/assignments/${qcAssignment?.id}`,
  { cookie: qc },
)
check(
  'detail penugasan menampilkan permintaan layanan terkait',
  qcAssignmentDetail.body?.data?.serviceRequests?.some(
    (row: any) => row.id === qcServiceRequest?.id,
  ) === true,
)
const logisticsAssignments = await request('GET', '/providers/assignments', { cookie: logistics })
const logisticsAssignment = logisticsAssignments.body?.data?.find(
  (row: any) =>
    row.requestId === requestId && row.serviceType === 'Transportasi & Logistik',
)
check('penugasan logistik tersedia bagi provider', Boolean(logisticsAssignment))

// 5. Supplier mengirim offer (syarat Group Chat) dan melihat tautan request.
const offer = await request('POST', `/pools/${poolId}/offers`, {
  cookie: supplierA,
  body: {
    offeredQuantity: 500,
    availabilityDate: '2026-12-30',
    proposedPrice: 15000,
    notes: 'Offer uji overhaul.',
  },
})
check('supplier mengirim offer', offer.status === 200 || offer.status === 201)
const myOffers = await request('GET', '/offers/my', { cookie: supplierA })
const myOffer = myOffers.body?.data?.find((row: any) => row.requestId === requestId)
check('offer supplier membawa requestId asal', Boolean(myOffer))
equals('harga penawaran terlihat supplier', myOffer?.proposedPrice, 15000)
const buyerDetailWithOffer = await request('GET', `/buyer/requests/${requestId}`, {
  cookie: buyer,
})
const buyerOfferWithPrice = buyerDetailWithOffer.body?.data?.summary?.offers?.find(
  (row: any) => row.id === offer.body?.data?.id,
)
equals('harga penawaran terlihat buyer', buyerOfferWithPrice?.proposedPrice, 15000)
const supplierOpen = await request('GET', '/pools/requests', { cookie: supplierA })
check(
  'permintaan terbuka terlihat supplier',
  supplierOpen.body?.data?.some((row: any) => row.id === requestId) === true,
)
const buyerListWithOffer = await request('GET', '/buyer/requests', { cookie: buyer })
const buyerRowWithOffer = buyerListWithOffer.body?.data?.find((row: any) => row.id === requestId)
equals('hitungan penawaran buyer 1', buyerRowWithOffer?.offerCount, 1)
equals('hitungan penawaran menunggu 1', buyerRowWithOffer?.pendingOfferCount, 1)

// 6. POST manual service request idempotent (tidak membuat duplikat).
const manualCreate = await request('POST', '/service-requests', {
  cookie: buyer,
  body: {
    panenPoolId: poolId,
    serviceType: 'Quality Inspection',
    location: 'Sleman, DI Yogyakarta',
    requiredSchedule: '2026-12-30',
    scope: 'Permintaan manual duplikat seharusnya memakai record otomatis.',
    providerProfileId: QC_PROFILE_ID,
  },
})
equals('POST service request duplikat tetap 201 (idempotent)', manualCreate.status, 201)
equals(
  'POST service request duplikat mengembalikan id yang sama',
  manualCreate.body?.data?.request?.id,
  qcServiceRequest?.id,
)
const detailAfterDuplicate = await request('GET', `/buyer/requests/${requestId}`, {
  cookie: buyer,
})
equals(
  'tidak ada duplikat permintaan layanan',
  detailAfterDuplicate.body?.data?.serviceRequests?.length,
  2,
)

// 7. Provider mengirim quotation -> buyer melihat -> menerima -> booking dibuat.
const quotation = await request('POST', `/service-requests/${qcServiceRequest.id}/quotations`, {
  cookie: qc,
  body: {
    price: 1250000,
    currency: 'IDR',
    scopeOfWork: 'Inspeksi mutu batch untuk RFQ overhaul.',
    proposedSchedule: '2026-12-29',
    validUntil: '2026-12-30',
    notes: 'Quotation uji overhaul.',
  },
})
equals('provider mengirim quotation 201', quotation.status, 201)
const quotationId = quotation.body?.data?.quotations?.[0]?.id
check('quotation tersimpan', Boolean(quotationId))
const qcAssignmentAfterQuote = await request(
  'GET',
  `/providers/assignments/${qcAssignment?.id}`,
  { cookie: qc },
)
equals(
  'mengirim quotation otomatis menerima penugasan',
  qcAssignmentAfterQuote.body?.data?.status,
  'accepted',
)
equals(
  'penugasan yang sudah diterima tidak dapat ditolak',
  (
    await request('POST', `/providers/assignments/${qcAssignment?.id}/reject`, { cookie: qc })
  ).status,
  409,
)
const buyerListWithQuotation = await request('GET', '/buyer/requests', { cookie: buyer })
const buyerRowWithQuotation = buyerListWithQuotation.body?.data?.find(
  (row: any) => row.id === requestId,
)
equals('hitungan quotation menunggu keputusan 1', buyerRowWithQuotation?.pendingQuotationCount, 1)
const accept = await request('POST', `/quotations/${quotationId}/accept`, { cookie: buyer })
equals('buyer menerima quotation 201', accept.status, 201)
const bookingId = accept.body?.data?.id as string
check('booking layanan otomatis dibuat', Boolean(bookingId))
const detailAfterAccept = await request('GET', `/buyer/requests/${requestId}`, { cookie: buyer })
check(
  'booking terhubung pada pusat transaksi RFQ',
  detailAfterAccept.body?.data?.bookings?.some((row: any) => row.id === bookingId) === true,
)
check(
  'status permintaan layanan menjadi accepted',
  detailAfterAccept.body?.data?.serviceRequests?.some(
    (row: any) => row.id === qcServiceRequest.id && row.status === 'accepted',
  ) === true,
)
const buyerListAfterAccept = await request('GET', '/buyer/requests', { cookie: buyer })
const buyerRowAfterAccept = buyerListAfterAccept.body?.data?.find((row: any) => row.id === requestId)
equals('hitungan quotation menunggu kembali 0', buyerRowAfterAccept?.pendingQuotationCount, 0)
equals('hitungan service request 2', buyerRowAfterAccept?.serviceRequestCount, 2)
equals('hitungan assignment aktif 2', buyerRowAfterAccept?.serviceAssignmentCount, 2)

// 8. Group Chat menyertakan provider yang ditugaskan.
const chat = await request('POST', `/buyer/requests/${requestId}/group-chats`, { cookie: buyer })
equals('buyer membuat Group Chat 201', chat.status, 201)
const chatId = chat.body?.data?.id as string
const qcChats = await request('GET', '/group-chats', { cookie: qc })
check(
  'provider QC menjadi anggota Group Chat transaksi',
  qcChats.body?.data?.some((row: any) => row.id === chatId) === true,
)
const logisticsChats = await request('GET', '/group-chats', { cookie: logistics })
check(
  'provider logistik menjadi anggota Group Chat transaksi',
  logisticsChats.body?.data?.some((row: any) => row.id === chatId) === true,
)
const qcMessage = await request('POST', `/group-chats/${chatId}/messages`, {
  cookie: qc,
  body: { body: 'Provider QC siap melakukan inspeksi.' },
})
equals('provider dapat mengirim pesan transaksi 201', qcMessage.status, 201)

// 8b. Provider menolak penugasan -> permintaan layanan terkait ditolak.
const rejectAssignment = await request(
  'POST',
  `/providers/assignments/${logisticsAssignment?.id}/reject`,
  { cookie: logistics },
)
equals('provider menolak penugasan 200', rejectAssignment.status, 200)
equals('status penugasan menjadi rejected', rejectAssignment.body?.data?.status, 'rejected')
const detailAfterReject = await request('GET', `/buyer/requests/${requestId}`, { cookie: buyer })
check(
  'buyer melihat penugasan ditolak provider',
  detailAfterReject.body?.data?.assignments?.some(
    (row: any) =>
      row.serviceType === 'Transportasi & Logistik' && row.status === 'rejected',
  ) === true,
)
check(
  'permintaan layanan terkait berstatus declined',
  detailAfterReject.body?.data?.serviceRequests?.some(
    (row: any) =>
      row.serviceType === 'Transportasi & Logistik' && row.status === 'declined',
  ) === true,
)
const logisticsAfterReject = await request('GET', '/service-requests', { cookie: logistics })
check(
  'provider yang menolak tidak lagi melihat permintaan layanan tersebut',
  logisticsAfterReject.body?.data?.some(
    (row: any) => row.id === logisticsServiceRequest?.id,
  ) === false,
)
equals(
  'provider tidak dapat menolak penugasan dua kali',
  (
    await request('POST', `/providers/assignments/${logisticsAssignment?.id}/reject`, {
      cookie: logistics,
    })
  ).status,
  409,
)

// 9. Monitoring admin dan batas akses peran.
const adminOverview = await request('GET', '/admin/overview', { cookie: admin })
check(
  'admin overview memuat ringkasan dan permintaan terbaru',
  adminOverview.status === 200 &&
    typeof adminOverview.body?.data?.counts?.requests === 'number' &&
    adminOverview.body?.data?.recentRequests?.some((row: any) => row.id === requestId) === true &&
    Array.isArray(adminOverview.body?.data?.users) &&
    adminOverview.body.data.users.length >= 9,
)
check(
  'admin overview memuat perhatian operasional',
  typeof adminOverview.body?.data?.attention?.pendingOffers === 'number' &&
    typeof adminOverview.body?.data?.attention?.waitingQuotations === 'number',
)
equals(
  'supplier tidak dapat membuka admin overview',
  (await request('GET', '/admin/overview', { cookie: supplierA })).status,
  403,
)
equals(
  'supplier tidak dapat membuka detail RFQ buyer',
  (await request('GET', `/buyer/requests/${requestId}`, { cookie: supplierA })).status,
  403,
)
equals(
  'provider tidak dapat membuka detail RFQ buyer',
  (await request('GET', `/buyer/requests/${requestId}`, { cookie: qc })).status,
  403,
)

/* rangkum hasil; exit code 1 kalau ada yang gagal biar ketahuan di CI/terminal */
const failed = results.filter((result) => !result.ok)
for (const result of results) {
  console.log(
    `${result.ok ? 'PASS' : 'FAIL'}  ${result.label}${result.detail ? ` — ${result.detail}` : ''}`,
  )
}
console.log(`\n${results.length - failed.length}/${results.length} pemeriksaan konsolidasi alur lolos.`)
if (failed.length > 0) {
  console.error('\nJalankan `npm run db:init` untuk mengembalikan data demo setelah tes.')
  process.exitCode = 1
} else {
  console.log('Jalankan `npm run db:init` untuk mengembalikan data demo setelah tes.')
}
