import 'dotenv/config'

/**
 * Phase 7 — rehearsal alur demo end-to-end lewat API (v1.0 + v1.1 + v1.2).
 *
 * Prasyarat: API berjalan (npm run dev:api) dengan database seed dari `npm run db:init`.
 * Skrip ini MENULIS data (RFQ, offer, chat, quotation, booking, rating, penutupan).
 * Jalankan `npm run db:init` setelah selesai untuk mengembalikan data demo.
 */

const baseUrl = (process.env.API_BASE_URL ?? 'http://localhost:8787').replace(/\/$/, '')
const results: { label: string; ok: boolean; detail: string }[] = []

// catat hasil assertion, jangan stop di kegagalan pertama
function check(label: string, ok: boolean, detail = ''): void {
  results.push({ label, ok, detail })
}

// versi check() yang bandingin isi lewat JSON, sekalian nampilin actual vs expected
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

// wrapper fetch ke /api: balikin status, body, dan cookie biar gampang dirantai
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
  // body bisa jadi bukan JSON (misal halaman error), simpan apa adanya
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = text
  }
  // getSetCookie nggak selalu tersedia, jadi ada fallback ke header biasa
  const rawCookies =
    typeof (response.headers as any).getSetCookie === 'function'
      ? (response.headers as any).getSetCookie()
      : [response.headers.get('set-cookie')].filter(Boolean)
  const cookie = rawCookies.map((value: string) => value.split(';')[0]).join('; ')
  return { status: response.status, body, cookie }
}

// balikin cookie sesi; kalau login gagal langsung throw karena tes lain pasti ikut gagal
async function login(email: string): Promise<string> {
  const response = await request('POST', '/auth/login', {
    body: { email, password: 'Demo1234!' },
  })
  if (response.status !== 200 || !response.cookie) {
    throw new Error(`Login gagal untuk ${email}: ${response.status}`)
  }
  return response.cookie
}

// ID tetap dari seed.sql
const BUYER_PROFILE_ID = '22222222-2222-4222-8222-222222222201'
const QC_PROFILE_ID = '22222222-2222-4222-8222-222222222205'
const LOGISTICS_PROFILE_ID = '22222222-2222-4222-8222-222222222207'
const UNRELATED_PROVIDER_USER_ID = '11111111-1111-4111-8111-111111111109'

// payload RFQ dasar; dipakai ulang oleh dua varian di bawahnya
const baseRequest = {
  unit: 'kg',
  qualitySpecification: { grade: 'A' },
  deliveryAddress: {
    countryCode: 'SG',
    cityName: 'Singapore',
    streetAddress: '10 Pasir Panjang Road',
    postalCode: '117438',
  },
  deadline: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
  provinceCode: '34',
  regencyCode: '3404',
  districtCode: '3404070',
  requiredServices: [] as string[],
  notes: 'QA Phase 7 rehearsal',
}

const validRequest = {
  ...baseRequest,
  title: 'QA Phase 7 Rehearsal - Cabai Merah 2.000 kg',
  targetQuantity: 2000,
  minRequestQuantity: 500,
  useServiceProvider: true,
  requiredServices: ['Quality Inspection', 'Transportasi & Logistik'],
  assignments: [
    { serviceType: 'Quality Inspection', providerProfileId: QC_PROFILE_ID },
    { serviceType: 'Transportasi & Logistik', providerProfileId: LOGISTICS_PROFILE_ID },
  ],
}

const noProviderRequest = {
  ...baseRequest,
  title: 'QA Phase 7 Rehearsal - Tanpa Service Provider',
  targetQuantity: 600,
  minRequestQuantity: 200,
  useServiceProvider: false,
  assignments: [],
}

// skenario utama, dibagi per blok A sampai L
async function main() {
  const buyer = await login('buyer@demo.panenbridge.id')
  const supplierA = await login('tani.makmur@demo.panenbridge.id')
  const supplierB = await login('sejahtera@demo.panenbridge.id')
  const supplierC = await login('agro.mandiri@demo.panenbridge.id')
  const qc = await login('qc@demo.panenbridge.id')
  const logistics = await login('logistik@demo.panenbridge.id')

  // ---------------------------------------------------------------------------
  // A. Role access matrix (P7.5)
  // ---------------------------------------------------------------------------
  equals(
    'supplier tidak bisa membuka daftar RFQ buyer',
    (await request('GET', '/buyer/requests', { cookie: supplierA })).status,
    403,
  )
  equals(
    'buyer tidak bisa membuka daftar request supplier',
    (await request('GET', '/pools/requests', { cookie: buyer })).status,
    403,
  )
  equals(
    'buyer tidak bisa membuat RFQ sebagai supplier',
    (await request('POST', '/buyer/requests', { cookie: supplierA, body: validRequest })).status,
    403,
  )
  equals(
    'supplier tidak bisa membuka penugasan provider',
    (await request('GET', '/providers/assignments', { cookie: supplierA })).status,
    403,
  )
  equals(
    'buyer tidak bisa membuat quotation',
    (
      await request('POST', '/service-requests/00000000-0000-4000-8000-000000000000/quotations', {
        cookie: buyer,
        body: {},
      })
    ).status,
    403,
  )
  equals(
    'supplier tidak bisa mengubah status booking',
    (
      await request('PATCH', '/bookings/00000000-0000-4000-8000-000000000000/status', {
        cookie: supplierA,
        body: { status: 'completed' },
      })
    ).status,
    403,
  )

  // ---------------------------------------------------------------------------
  // B. Opsi form & validasi create request (P7.3, P7.16-P7.17)
  // ---------------------------------------------------------------------------
  const options = await request('GET', '/buyer/requests/options', { cookie: buyer })
  equals('opsi form buyer 200', options.status, 200)
  check(
    'opsi form memuat wilayah 3 tingkat, dan kategori layanan',
    options.body?.data?.provinces?.length >= 1 &&
      options.body?.data?.regencies?.length >= 1 &&
      options.body?.data?.districts?.length >= 1 &&
      options.body?.data?.categories?.some(
        (item: any) => item.serviceType === 'Quality Inspection',
      ),
  )

  const qcProviders = await request(
    'GET',
    '/buyer/requests/providers?category=Quality%20Inspection',
    { cookie: buyer },
  )
  check(
    'daftar provider per kategori memuat FreshCheck + rating',
    qcProviders.status === 200 &&
      qcProviders.body?.data?.some(
        (item: any) => item.id === QC_PROFILE_ID && item.rating,
      ),
  )
  const logisticsProviders = await request(
    'GET',
    '/buyer/requests/providers?category=Transportasi%20%26%20Logistik',
    { cookie: buyer },
  )
  check(
    'daftar provider transportasi memuat CV Logistik Tani',
    logisticsProviders.body?.data?.some((item: any) => item.id === LOGISTICS_PROFILE_ID),
  )

  equals(
    'create request: minimum > target ditolak',
    (
      await request('POST', '/buyer/requests', {
        cookie: buyer,
        body: { ...validRequest, minRequestQuantity: 2500 },
      })
    ).status,
    400,
  )
  equals(
    'create request: relasi wilayah tidak valid ditolak',
    (
      await request('POST', '/buyer/requests', {
        cookie: buyer,
        body: { ...validRequest, regencyCode: '3308' },
      })
    ).status,
    400,
  )
  equals(
    'create request: provider tanpa assignment ditolak',
    (
      await request('POST', '/buyer/requests', {
        cookie: buyer,
        body: { ...validRequest, assignments: [] },
      })
    ).status,
    400,
  )
  equals(
    'create request: kategori provider tidak cocok ditolak',
    (
      await request('POST', '/buyer/requests', {
        cookie: buyer,
        body: {
          ...validRequest,
          assignments: [
            { serviceType: 'Transportasi & Logistik', providerProfileId: QC_PROFILE_ID },
          ],
        },
      })
    ).status,
    400,
  )
  equals(
    'create request: profil buyer tidak bisa dipilih sebagai provider',
    (
      await request('POST', '/buyer/requests', {
        cookie: buyer,
        body: {
          ...validRequest,
          assignments: [
            { serviceType: 'Quality Inspection', providerProfileId: BUYER_PROFILE_ID },
          ],
        },
      })
    ).status,
    400,
  )
  equals(
    'create request: tenggat tidak valid ditolak',
    (
      await request('POST', '/buyer/requests', {
        cookie: buyer,
        body: { ...validRequest, deadline: '31-12-2026' },
      })
    ).status,
    400,
  )

  // ---------------------------------------------------------------------------
  // C. Request tanpa Service Provider (P7.18)
  // ---------------------------------------------------------------------------
  const noProviderCreate = await request('POST', '/buyer/requests', {
    cookie: buyer,
    body: noProviderRequest,
  })
  equals('create request tanpa provider 201', noProviderCreate.status, 201)
  const noProviderRequestId = noProviderCreate.body?.data?.requestId
  const noProviderPoolId = noProviderCreate.body?.data?.poolId
  check(
    'request tanpa provider mengembalikan requestId + poolId',
    Boolean(noProviderRequestId) && Boolean(noProviderPoolId),
  )

  const noProviderDetail = await request('GET', `/buyer/requests/${noProviderRequestId}`, {
    cookie: buyer,
  })
  check(
    'request tanpa provider tersimpan tanpa assignment',
    noProviderDetail.body?.data?.assignments?.length === 0 &&
      noProviderDetail.body?.data?.request?.useServiceProvider === false,
  )
  check(
    'request tanpa provider tetap open dan intake terbuka',
    noProviderDetail.body?.data?.request?.status === 'open' &&
      noProviderDetail.body?.data?.summary?.pool?.intakeOpen === true,
  )
  check(
    'kebijakan biaya layanan tetap tercatat terpisah',
    noProviderDetail.body?.data?.serviceCostPolicy?.payer === 'buyer' &&
      noProviderDetail.body?.data?.serviceCostPolicy?.separateFromHarvestPrice === true,
  )

  // ---------------------------------------------------------------------------
  // D. Request dengan Service Provider (P7.18)
  // ---------------------------------------------------------------------------
  const create = await request('POST', '/buyer/requests', { cookie: buyer, body: validRequest })
  equals('create request dengan provider 201', create.status, 201)
  const requestId = create.body?.data?.requestId
  const poolId = create.body?.data?.poolId
  check('request dengan provider mengembalikan id', Boolean(requestId) && Boolean(poolId))

  const detail = await request('GET', `/buyer/requests/${requestId}`, { cookie: buyer })
  check(
    'dua assignment provider tersimpan dari create request',
    detail.body?.data?.assignments?.length === 2 &&
      detail.body?.data?.assignments?.some(
        (item: any) => item.serviceType === 'Quality Inspection',
      ) &&
      detail.body?.data?.assignments?.some(
        (item: any) => item.serviceType === 'Transportasi & Logistik',
      ),
  )
  check(
    'detail request memuat wilayah dan minimum quantity',
    detail.body?.data?.summary?.request?.districtName === 'Kecamatan Depok' &&
      detail.body?.data?.request?.minRequestQuantity === 500,
  )

  const assignmentsBeforeOffers = await request('GET', '/providers/assignments', {
    cookie: qc,
  })
  const qcAssignment = assignmentsBeforeOffers.body?.data?.find(
    (row: any) => row.requestId === requestId,
  )
  check('provider QC melihat penugasan request baru', Boolean(qcAssignment))
  const logisticsAssignments = await request('GET', '/providers/assignments', {
    cookie: logistics,
  })
  const logisticsAssignment = logisticsAssignments.body?.data?.find(
    (row: any) => row.requestId === requestId,
  )
  check('provider logistik melihat penugasannya', Boolean(logisticsAssignment))
  equals(
    'provider lain tidak bisa membuka penugasan logistik',
    (
      await request('GET', `/providers/assignments/${logisticsAssignment?.id}`, {
        cookie: qc,
      })
    ).status,
    403,
  )

  // ---------------------------------------------------------------------------
  // E. Filter supplier (P7.17)
  // ---------------------------------------------------------------------------
  const filtered = await request(
    'GET',
    '/pools/requests?search=QA%20Phase%207%20Rehearsal%20-%20Cabai&province=34&regency=3404&district=3404070&minQuantity=1500&maxQuantity=2500&minOfferQuantity=500&maxOfferQuantity=700',
    { cookie: supplierC },
  )
  check(
    'kombinasi filter wilayah + kuantitas + pencarian menemukan request',
    filtered.status === 200 &&
      filtered.body?.data?.length === 1 &&
      filtered.body.data[0].id === requestId,
  )
  check(
    'filter menampilkan wilayah bertingkat dan minimum quantity',
    filtered.body?.data?.[0]?.districtName === 'Kecamatan Depok' &&
      filtered.body?.data?.[0]?.minRequestQuantity === 500,
  )
  const emptyFilter = await request(
    'GET',
    '/pools/requests?maxQuantity=100&search=QA%20Phase%207%20Rehearsal',
    { cookie: supplierC },
  )
  check('filter tanpa hasil mengembalikan array kosong', emptyFilter.body?.data?.length === 0)
  const resetFilter = await request('GET', '/pools/requests', { cookie: supplierC })
  check(
    'tanpa filter (reset) request QA tetap tampil',
    resetFilter.body?.data?.some((row: any) => row.id === requestId),
  )
  check(
    'transaksi completed seed tidak muncul di daftar request terbuka',
    !resetFilter.body?.data?.some(
      (row: any) => row.id === '44444444-4444-4444-8444-444444444402',
    ),
  )

  // ---------------------------------------------------------------------------
  // F. Offer & validasi minimum quantity (P7.16)
  // ---------------------------------------------------------------------------
  equals(
    'chat sebelum ada offer ditolak 409',
    (
      await request('POST', `/requests/${requestId}/group-chats`, { cookie: buyer })
    ).status,
    409,
  )

  const belowMin = await request('POST', `/pools/${poolId}/offers`, {
    cookie: supplierA,
    body: { offeredQuantity: 400, availabilityDate: '2026-12-28', proposedPrice: 15000 },
  })
  equals('offer di bawah minimum ditolak 400', belowMin.status, 400)
  const aboveRemaining = await request('POST', `/pools/${poolId}/offers`, {
    cookie: supplierA,
    body: { offeredQuantity: 2500, availabilityDate: '2026-12-28', proposedPrice: 15000 },
  })
  equals('offer melebihi sisa kebutuhan ditolak 400', aboveRemaining.status, 400)

  const offerA = await request('POST', `/pools/${poolId}/offers`, {
    cookie: supplierA,
    body: { offeredQuantity: 500, availabilityDate: '2026-12-28', proposedPrice: 15000 },
  })
  const lateMemberChatResponse = await request('POST', `/requests/${requestId}/group-chats`, {
    cookie: buyer,
  })
  equals('group chat dapat dibuat sebelum pemasok berikutnya mengajukan offer', lateMemberChatResponse.status, 201)
  const lateMemberChatId = lateMemberChatResponse.body?.data?.id
  const offerB = await request('POST', `/pools/${poolId}/offers`, {
    cookie: supplierB,
    body: { offeredQuantity: 700, availabilityDate: '2026-12-28', proposedPrice: 15000 },
  })
  const offerC = await request('POST', `/pools/${poolId}/offers`, {
    cookie: supplierC,
    body: { offeredQuantity: 800, availabilityDate: '2026-12-28', proposedPrice: 15000 },
  })
  check(
    'tiga offer supplier diterima',
    offerA.status === 201 && offerB.status === 201 && offerC.status === 201,
  )
  const offerAId = offerA.body?.data?.id
  const offerBId = offerB.body?.data?.id
  const offerCId = offerC.body?.data?.id

  const afterOffers = await request('GET', `/pools/${poolId}`, { cookie: buyer })
  check(
    'offer pending tidak dihitung sebagai committed',
    afterOffers.body?.data?.totals?.committedQuantity === 0 &&
      afterOffers.body?.data?.offers?.filter((row: any) => row.status === 'submitted').length === 3,
  )
  check(
    'harga penawaran supplier terlihat pada ringkasan pool buyer',
    afterOffers.body?.data?.offers?.find((row: any) => row.id === offerAId)?.proposedPrice ===
      15000,
  )

  // ---------------------------------------------------------------------------
  // G. Group Chat (P7.19)
  // ---------------------------------------------------------------------------
  const chatOne = await request('POST', `/requests/${requestId}/group-chats`, { cookie: buyer })
  const chatTwo = await request('POST', `/requests/${requestId}/group-chats`, { cookie: buyer })
  check('buyer dapat membuat lebih dari satu Group Chat', chatOne.status === 201 && chatTwo.status === 201)
  const chatId = chatOne.body?.data?.id
  const chatTwoId = chatTwo.body?.data?.id

  const lateCandidates = await request('GET', `/group-chats/${lateMemberChatId}/candidates`, {
    cookie: buyer,
  })
  check(
    'daftar kandidat hanya berisi pemasok dengan offer aktif yang belum menjadi anggota',
    lateCandidates.status === 200 &&
      lateCandidates.body?.data?.some((candidate: any) => candidate.id === '11111111-1111-4111-8111-111111111103') &&
      lateCandidates.body?.data?.some((candidate: any) => candidate.id === '11111111-1111-4111-8111-111111111104') &&
      !lateCandidates.body?.data?.some((candidate: any) => candidate.id === '11111111-1111-4111-8111-111111111102'),
  )
  equals(
    'supplier tidak dapat mengelola kandidat grup',
    (await request('GET', `/group-chats/${lateMemberChatId}/candidates`, { cookie: supplierA })).status,
    403,
  )
  const addLateSupplier = await request('POST', `/group-chats/${lateMemberChatId}/members`, {
    cookie: buyer,
    body: { userId: '11111111-1111-4111-8111-111111111103' },
  })
  equals('buyer dapat menambahkan pemasok yang terlambat mengajukan offer', addLateSupplier.status, 201)
  equals(
    'anggota grup yang sama tidak dapat ditambahkan dua kali',
    (
      await request('POST', `/group-chats/${lateMemberChatId}/members`, {
        cookie: buyer,
        body: { userId: '11111111-1111-4111-8111-111111111103' },
      })
    ).status,
    409,
  )
  check(
    'pemasok baru dapat membuka grup setelah ditambahkan',
    (
      await request('GET', `/group-chats/${lateMemberChatId}`, { cookie: supplierB })
    ).body?.data?.members?.some((member: any) => member.id === '11111111-1111-4111-8111-111111111103'),
  )

  const privateChat = await request('POST', '/private-chats', {
    cookie: buyer,
    body: { groupChatId: lateMemberChatId, userId: '11111111-1111-4111-8111-111111111103' },
  })
  equals('anggota grup dapat memulai chat pribadi', privateChat.status, 201)
  const privateChatId = privateChat.body?.data?.id
  const repeatedPrivateChat = await request('POST', '/private-chats', {
    cookie: supplierB,
    body: { groupChatId: lateMemberChatId, userId: '11111111-1111-4111-8111-111111111101' },
  })
  check(
    'chat pribadi yang sama dibuka kembali, bukan diduplikasi',
    repeatedPrivateChat.status === 200 && repeatedPrivateChat.body?.data?.id === privateChatId,
  )
  check(
    'daftar chat pribadi hanya menampilkan percakapan peserta',
    (await request('GET', '/private-chats', { cookie: buyer })).body?.data?.some(
      (row: any) => row.id === privateChatId && row.requestId === requestId,
    ) &&
      !(await request('GET', '/private-chats', { cookie: supplierC })).body?.data?.some(
        (row: any) => row.id === privateChatId,
      ),
  )
  equals(
    'supplier yang bukan peserta tidak dapat membuka chat pribadi',
    (await request('GET', `/private-chats/${privateChatId}`, { cookie: supplierC })).status,
    403,
  )
  equals(
    'anggota grup yang belum diundang tidak dapat membuka chat pribadi',
    (
      await request('POST', '/private-chats', {
        cookie: supplierC,
        body: { groupChatId: lateMemberChatId, userId: '11111111-1111-4111-8111-111111111101' },
      })
    ).status,
    403,
  )
  const privateBuyerMessage = await request('POST', `/private-chats/${privateChatId}/messages`, {
    cookie: buyer,
    body: { body: 'QA rehearsal: saya akan mengirim detail jadwal lewat chat pribadi.' },
  })
  const privateSupplierMessage = await request('POST', `/private-chats/${privateChatId}/messages`, {
    cookie: supplierB,
    body: { body: 'QA rehearsal: baik, detail sudah saya terima.' },
  })
  check(
    'pesan pribadi dapat dikirim dan dibaca kedua peserta',
    privateBuyerMessage.status === 201 &&
      privateSupplierMessage.status === 201 &&
      (await request('GET', `/private-chats/${privateChatId}/messages`, { cookie: buyer })).body?.data?.length === 2,
  )
  equals(
    'pesan pribadi kosong ditolak 400',
    (
      await request('POST', `/private-chats/${privateChatId}/messages`, {
        cookie: buyer,
        body: { body: '   ' },
      })
    ).status,
    400,
  )

  const freePrivateChat = await request('POST', '/private-chats', {
    cookie: buyer,
    body: { userId: '11111111-1111-4111-8111-111111111104' },
  })
  equals('DM bebas dapat dimulai tanpa grup bersama', freePrivateChat.status, 201)
  const freePrivateChatId = freePrivateChat.body?.data?.id
  const freePrivateChatDetail = await request('GET', `/private-chats/${freePrivateChatId}`, {
    cookie: buyer,
  })
  check(
    'DM bebas tidak memerlukan konteks grup atau request',
    freePrivateChatDetail.status === 200 &&
      freePrivateChatDetail.body?.data?.groupChatId === null &&
      freePrivateChatDetail.body?.data?.requestId === null &&
      freePrivateChatDetail.body?.data?.members?.length === 2,
  )
  const repeatedFreePrivateChat = await request('POST', '/private-chats', {
    cookie: supplierC,
    body: { userId: '11111111-1111-4111-8111-111111111101' },
  })
  check(
    'DM bebas yang sama dibuka kembali, bukan diduplikasi',
    repeatedFreePrivateChat.status === 200 &&
      repeatedFreePrivateChat.body?.data?.id === freePrivateChatId,
  )
  equals(
    'pengguna di luar DM bebas tidak dapat membacanya',
    (await request('GET', `/private-chats/${freePrivateChatId}`, { cookie: supplierA })).status,
    403,
  )

  const freeGroup = await request('POST', '/group-chats', {
    cookie: buyer,
    body: {
      userId: '11111111-1111-4111-8111-111111111104',
      title: 'QA group bebas dengan Supplier C',
    },
  })
  equals('grup bebas dapat dibuat dari profil pengguna', freeGroup.status, 201)
  const freeGroupId = freeGroup.body?.data?.id
  const freeGroupDetail = await request('GET', `/group-chats/${freeGroupId}`, { cookie: buyer })
  check(
    'grup bebas memiliki dua anggota dan tanpa konteks request/pool',
    freeGroupDetail.status === 200 &&
      freeGroupDetail.body?.data?.requestId === null &&
      freeGroupDetail.body?.data?.poolId === null &&
      freeGroupDetail.body?.data?.members?.length === 2,
  )
  equals(
    'grup bebas tetap menolak pengguna non-anggota',
    (await request('GET', `/group-chats/${freeGroupId}`, { cookie: supplierA })).status,
    403,
  )

  const buyerChats = await request('GET', '/group-chats', { cookie: buyer })
  check(
    'daftar chat buyer memuat kedua chat baru',
    buyerChats.body?.data?.some((row: any) => row.id === chatId) &&
      buyerChats.body?.data?.some((row: any) => row.id === chatTwoId),
  )
  const supplierChats = await request('GET', '/group-chats', { cookie: supplierA })
  check(
    'chat tampil untuk supplier anggota',
    supplierChats.body?.data?.some((row: any) => row.id === chatId),
  )
  const chatDetail = await request('GET', `/group-chats/${chatId}`, { cookie: supplierA })
  check(
    'detail chat memuat konteks request dan anggota (termasuk provider)',
    chatDetail.status === 200 &&
      chatDetail.body?.data?.requestId === requestId &&
      chatDetail.body?.data?.members?.length === 6 &&
      chatDetail.body?.data?.members?.some((member: any) => member.role === 'service_provider'),
  )
  equals(
    'provider anggota dapat membuka chat transaksi',
    (await request('GET', `/group-chats/${chatId}`, { cookie: qc })).status,
    200,
  )
  equals(
    'chat tidak dikenal 404',
    (
      await request('GET', '/group-chats/00000000-0000-4000-8000-000000000000', {
        cookie: buyer,
      })
    ).status,
    404,
  )
  equals(
    'supplier tidak dapat membuat chat',
    (
      await request('POST', `/requests/${requestId}/group-chats`, { cookie: supplierA })
    ).status,
    403,
  )
  const sendBuyer = await request('POST', `/group-chats/${chatId}/messages`, {
    cookie: buyer,
    body: { body: 'QA rehearsal: mohon konfirmasi jadwal pengiriman batch.' },
  })
  const sendSupplier = await request('POST', `/group-chats/${chatId}/messages`, {
    cookie: supplierA,
    body: { body: 'QA rehearsal: jadwal siap, dikirim H-1.' },
  })
  check('buyer dan supplier anggota dapat mengirim pesan', sendBuyer.status === 201 && sendSupplier.status === 201)
  const messages = await request('GET', `/group-chats/${chatId}/messages`, { cookie: buyer })
  check(
    'pesan tersimpan dan terbaca kedua anggota',
    messages.body?.data?.length === 2 &&
      messages.body.data.some((row: any) => row.body.includes('jadwal pengiriman')) &&
      messages.body.data.some((row: any) => row.body.includes('jadwal siap')),
  )
  equals(
    'provider anggota dapat mengirim pesan transaksi',
    (
      await request('POST', `/group-chats/${chatId}/messages`, {
        cookie: qc,
        body: { body: 'QA rehearsal: provider siap inspeksi.' },
      })
    ).status,
    201,
  )
  equals(
    'pesan kosong ditolak 400',
    (
      await request('POST', `/group-chats/${chatId}/messages`, {
        cookie: buyer,
        body: { body: '   ' },
      })
    ).status,
    400,
  )
  equals(
    'pesan lebih dari 2000 karakter ditolak 400',
    (
      await request('POST', `/group-chats/${chatId}/messages`, {
        cookie: buyer,
        body: { body: 'x'.repeat(2001) },
      })
    ).status,
    400,
  )

  // ---------------------------------------------------------------------------
  // H. Accept, reject, dan konfirmasi komitmen (P4.19-P4.21)
  // ---------------------------------------------------------------------------
  equals(
    'supplier belum bisa konfirmasi sebelum buyer menerima',
    (
      await request('POST', `/offers/${offerAId}/confirm-commitment`, { cookie: supplierA })
    ).status,
    409,
  )
  const acceptA = await request('POST', `/offers/${offerAId}/accept`, { cookie: buyer })
  const acceptB = await request('POST', `/offers/${offerBId}/accept`, { cookie: buyer })
  check('buyer menerima dua offer pertama', acceptA.status === 200 && acceptB.status === 200)
  equals(
    'offer yang sudah diproses tidak dapat diterima ulang',
    (await request('POST', `/offers/${offerAId}/accept`, { cookie: buyer })).status,
    409,
  )
  equals(
    'supplier tidak bisa mengonfirmasi offer milik supplier lain',
    (
      await request('POST', `/offers/${offerAId}/confirm-commitment`, { cookie: supplierB })
    ).status,
    403,
  )
  const confirmA = await request('POST', `/offers/${offerAId}/confirm-commitment`, {
    cookie: supplierA,
  })
  check(
    'komitmen pertama masuk dan request partially fulfilled',
    confirmA.status === 200 &&
      confirmA.body?.data?.committedQuantity === 500 &&
      confirmA.body?.data?.requestStatus === 'partially_fulfilled',
  )
  const confirmB = await request('POST', `/offers/${offerBId}/confirm-commitment`, {
    cookie: supplierB,
  })
  check('komitmen kedua menambah committed', confirmB.body?.data?.committedQuantity === 1200)
  const acceptC = await request('POST', `/offers/${offerCId}/accept`, { cookie: buyer })
  check('buyer menerima offer ketiga', acceptC.status === 200)
  const confirmC = await request('POST', `/offers/${offerCId}/confirm-commitment`, {
    cookie: supplierC,
  })
  check(
    'komitmen ketiga memenuhi target dan menutup intake',
    confirmC.status === 200 &&
      confirmC.body?.data?.committedQuantity === 2000 &&
      confirmC.body?.data?.requestStatus === 'fulfilled' &&
      confirmC.body?.data?.poolStatus === 'target_reached' &&
      confirmC.body?.data?.intakeOpen === false,
  )

  const fulfilledPool = await request('GET', `/pools/${poolId}`, { cookie: buyer })
  check(
    'pool summary committed 2.000 dan QC-passed masih 0',
    fulfilledPool.body?.data?.totals?.committedQuantity === 2000 &&
      fulfilledPool.body?.data?.totals?.passedQuantity === 0 &&
      fulfilledPool.body?.data?.totals?.receivedQuantity === 0,
  )
  equals(
    'offer baru setelah target terpenuhi ditolak',
    (
      await request('POST', `/pools/${poolId}/offers`, {
        cookie: supplierA,
        body: { offeredQuantity: 100, availabilityDate: '2026-12-28' },
      })
    ).status,
    409,
  )
  const requestAfterCommit = await request('GET', `/buyer/requests/${requestId}`, {
    cookie: buyer,
  })
  check(
    'request detail konsisten: semua offer committed, status fulfilled',
    requestAfterCommit.body?.data?.request?.status === 'fulfilled' &&
      requestAfterCommit.body?.data?.summary?.offers?.every(
        (row: any) => row.status === 'committed',
      ),
  )

  // ---------------------------------------------------------------------------
  // I. Penugasan layanan & alur provider (P6.16-P6.22, P7.18)
  // ---------------------------------------------------------------------------
  const serviceRequestCreate = await request('POST', '/service-requests', {
    cookie: buyer,
    body: {
      panenPoolId: poolId,
      serviceType: 'Quality Inspection',
      location: 'Sleman, DI Yogyakarta',
      requiredSchedule: '2026-12-29',
      scope: 'QA Phase 7 rehearsal inspeksi mutu batch demo.',
      providerProfileId: QC_PROFILE_ID,
    },
  })
  equals('buyer membuat service request untuk provider 201', serviceRequestCreate.status, 201)
  const serviceRequestId = serviceRequestCreate.body?.data?.request?.id

  const qcRequests = await request('GET', '/service-requests', { cookie: qc })
  check(
    'provider QC melihat service request miliknya',
    qcRequests.body?.data?.some((row: any) => row.id === serviceRequestId),
  )
  equals(
    'provider logistik tidak bisa membuka service request QC',
    (await request('GET', `/service-requests/${serviceRequestId}`, { cookie: logistics })).status,
    403,
  )
  equals(
    'supplier tidak bisa membuka service request',
    (await request('GET', `/service-requests/${serviceRequestId}`, { cookie: supplierA })).status,
    403,
  )

  const quotation = await request('POST', `/service-requests/${serviceRequestId}/quotations`, {
    cookie: qc,
    body: {
      price: 1250000,
      currency: 'IDR',
      costBreakdown: { inspeksi: 1000000, dokumentasi: 250000 },
      scopeOfWork: 'Inspeksi mutu batch rehearsal QA Phase 7.',
      proposedSchedule: '2026-12-29',
      validUntil: '2026-12-30',
      notes: 'QA Phase 7 rehearsal.',
    },
  })
  equals('provider QC mengirim quotation 201', quotation.status, 201)
  const quotationId = quotation.body?.data?.quotations?.[0]?.id
  check('quotation tersimpan pada service request', Boolean(quotationId))
  equals(
    'provider tidak dapat mengirim quotation ganda',
    (
      await request('POST', `/service-requests/${serviceRequestId}/quotations`, {
        cookie: qc,
        body: {
          price: 1200000,
          currency: 'IDR',
          scopeOfWork: 'Duplikat QA.',
          proposedSchedule: '2026-12-29',
          validUntil: '2026-12-30',
        },
      })
    ).status,
    409,
  )
  equals(
    'provider logistik tidak bisa mengirim quotation untuk request QC',
    (
      await request('POST', `/service-requests/${serviceRequestId}/quotations`, {
        cookie: logistics,
        body: {
          price: 1000000,
          currency: 'IDR',
          scopeOfWork: 'QA salah provider.',
          proposedSchedule: '2026-12-29',
          validUntil: '2026-12-30',
        },
      })
    ).status,
    403,
  )

  const acceptQuotation = await request('POST', `/quotations/${quotationId}/accept`, {
    cookie: buyer,
  })
  equals('buyer menerima quotation dan booking dibuat 201', acceptQuotation.status, 201)
  const bookingId = acceptQuotation.body?.data?.id
  check('booking id tersedia', Boolean(bookingId))
  equals(
    'quotation tidak dapat diterima dua kali',
    (await request('POST', `/quotations/${quotationId}/accept`, { cookie: buyer })).status,
    409,
  )
  const buyerBookings = await request('GET', '/bookings', { cookie: buyer })
  check(
    'booking tampil di daftar buyer dan provider',
    buyerBookings.body?.data?.some((row: any) => row.id === bookingId),
  )
  const providerBookings = await request('GET', '/bookings', { cookie: qc })
  check(
    'provider melihat booking baru',
    providerBookings.body?.data?.some((row: any) => row.id === bookingId),
  )

  const bookingStart = await request('PATCH', `/bookings/${bookingId}/status`, {
    cookie: qc,
    body: { status: 'in_progress' },
  })
  check(
    'provider memulai booking (scheduled -> in_progress)',
    bookingStart.status === 200 && bookingStart.body?.data?.status === 'in_progress',
  )
  equals(
    'booking tidak bisa report_submitted tanpa laporan',
    (
      await request('PATCH', `/bookings/${bookingId}/status`, {
        cookie: qc,
        body: { status: 'report_submitted' },
      })
    ).status,
    409,
  )
  const report = await request('POST', `/bookings/${bookingId}/reports`, {
    cookie: qc,
    body: {
      workPerformed: 'Inspeksi mutu batch demo QA Phase 7.',
      quantityHandled: 2000,
      findings: 'Tidak ada temuan kritis.',
      notes: 'Laporan rehearsal.',
    },
  })
  equals('provider mengirim laporan layanan 201', report.status, 201)
  const bookingReport = await request('GET', `/bookings/${bookingId}`, { cookie: buyer })
  check(
    'buyer melihat laporan dan status report_submitted',
    bookingReport.body?.data?.status === 'report_submitted' &&
      bookingReport.body?.data?.reports?.length === 1,
  )
  const bookingComplete = await request('PATCH', `/bookings/${bookingId}/status`, {
    cookie: qc,
    body: { status: 'completed' },
  })
  check(
    'provider menyelesaikan booking dan closed_at terisi',
    bookingComplete.status === 200 &&
      bookingComplete.body?.data?.status === 'completed' &&
      Boolean(bookingComplete.body?.data?.closedAt),
  )

  // ---------------------------------------------------------------------------
  // J. Rating opsional (P7.24, P7.25, P7.27)
  // ---------------------------------------------------------------------------
  equals(
    'rating belum bisa sebelum pool ditutup',
    (
      await request('POST', '/reviews', {
        cookie: buyer,
        body: { score: 5, relatedOfferId: offerAId },
      })
    ).status,
    409,
  )
  const rateProvider = await request('POST', '/reviews', {
    cookie: buyer,
    body: {
      score: 5,
      message: 'Laporan lengkap dan tepat waktu (QA Phase 7).',
      relatedBookingId: bookingId,
    },
  })
  check(
    'buyer menilai provider untuk booking completed',
    rateProvider.status === 201 &&
      rateProvider.body?.data?.reviewType === 'service_provider',
  )
  equals(
    'rating provider duplikat ditolak 409',
    (
      await request('POST', '/reviews', {
        cookie: buyer,
        body: { score: 4, relatedBookingId: bookingId },
      })
    ).status,
    409,
  )
  equals(
    'provider tidak dapat menilai buyer',
    (
      await request('POST', '/reviews', {
        cookie: qc,
        body: { score: 5, relatedBookingId: bookingId },
      })
    ).status,
    403,
  )
  equals(
    'rating untuk offer transaksi belum ditutup ditolak 409',
    (
      await request('POST', '/reviews', {
        cookie: buyer,
        body: { score: 5, relatedOfferId: offerBId },
      })
    ).status,
    409,
  )

  // Tutup pool R2 sebagai completed lalu rating supplier.
  const closeCompleted = await request('POST', `/pools/${poolId}/close`, {
    cookie: buyer,
    body: { outcome: 'completed' },
  })
  check(
    'buyer menutup pool rehearsal sebagai completed',
    closeCompleted.status === 200 &&
      closeCompleted.body?.data?.status === 'completed' &&
      Boolean(closeCompleted.body?.data?.closedAt),
  )
  const closeAgain = await request('POST', `/pools/${poolId}/close`, {
    cookie: buyer,
    body: { outcome: 'cancelled' },
  })
  equals('menutup transaksi dua kali ditolak 409', closeAgain.status, 409)

  const rateSupplierA = await request('POST', '/reviews', {
    cookie: buyer,
    body: { score: 5, message: 'Pasokan sesuai (QA Phase 7).', relatedOfferId: offerAId },
  })
  const rateSupplierB = await request('POST', '/reviews', {
    cookie: buyer,
    body: { score: 4, relatedOfferId: offerBId },
  })
  check(
    'buyer menilai dua supplier setelah transaksi completed',
    rateSupplierA.status === 201 && rateSupplierB.status === 201,
  )
  equals(
    'supplier C dibiarkan belum dinilai untuk membuktikan rating opsional',
    (
      await request('GET', '/reviews/pending', { cookie: buyer })
    ).body?.data?.some((item: any) => item.activityId === offerCId),
    true,
  )
  equals(
    'rating supplier duplikat ditolak 409',
    (
      await request('POST', '/reviews', {
        cookie: buyer,
        body: { score: 5, relatedOfferId: offerAId },
      })
    ).status,
    409,
  )
  const supplierRateBuyer = await request('POST', '/reviews', {
    cookie: supplierA,
    body: { score: 5, message: 'Koordinasi Buyer jelas (QA Phase 7).', relatedOfferId: offerAId },
  })
  check(
    'supplier menilai buyer untuk offer completed',
    supplierRateBuyer.status === 201 && supplierRateBuyer.body?.data?.reviewType === 'buyer',
  )
  equals(
    'mutasi offer setelah transaksi ditutup ditolak 409',
    (
      await request('POST', `/offers/${offerAId}/reject`, { cookie: buyer })
    ).status,
    409,
  )

  const supplierARatings = await request(
    'GET',
    `/profiles/11111111-1111-4111-8111-111111111102/ratings`,
    { cookie: supplierC },
  )
  check(
    'rating supplier terlihat semua pengguna login tanpa email',
    supplierARatings.status === 200 &&
      supplierARatings.body?.data?.some((row: any) => row.score === 5) &&
      !JSON.stringify(supplierARatings.body).includes('@demo.panenbridge.id'),
  )
  const supplierAProfile = await request(
    'GET',
    `/profiles/11111111-1111-4111-8111-111111111102`,
    { cookie: buyer },
  )
  check(
    'rating summary supplier tampil dan kontak tersedia karena relasi',
    supplierAProfile.body?.data?.rating?.count >= 2 &&
      Boolean(supplierAProfile.body?.data?.contact?.phone),
  )
  const unrelatedProfile = await request('GET', `/profiles/${UNRELATED_PROVIDER_USER_ID}`, {
    cookie: buyer,
  })
  check(
    'kontak provider tanpa relasi tetap tersembunyi',
    unrelatedProfile.status === 200 && unrelatedProfile.body?.data?.contact === null,
  )
  equals(
    'profil admin tetap 404',
    (
      await request('GET', '/profiles/11111111-1111-4111-8111-111111111107', {
        cookie: buyer,
      })
    ).status,
    404,
  )

  // ---------------------------------------------------------------------------
  // K. Request tanpa provider: offer -> accept -> commit -> cancel (P7.18)
  // ---------------------------------------------------------------------------
  const rejectedOffer = await request('POST', `/pools/${noProviderPoolId}/offers`, {
    cookie: supplierA,
    body: {
      offeredQuantity: 200,
      availabilityDate: '2026-12-28',
      proposedPrice: 14000,
      notes: 'Offer QA untuk ditolak.',
    },
  })
  equals('offer untuk penolakan diterima 201', rejectedOffer.status, 201)
  const rejectedOfferId = rejectedOffer.body?.data?.id
  const rejectWithMessage = await request('POST', `/offers/${rejectedOfferId}/reject`, {
    cookie: buyer,
    body: { reason: 'Harga di atas target buyer (QA rehearsal).' },
  })
  equals('buyer menolak offer dengan pesan opsional 200', rejectWithMessage.status, 200)
  const summaryAfterReject = await request('GET', `/buyer/requests/${noProviderRequestId}`, {
    cookie: buyer,
  })
  const rejectedRow = summaryAfterReject.body?.data?.summary?.offers?.find(
    (row: any) => row.id === rejectedOfferId,
  )
  check(
    'harga penawaran terlihat buyer pada detail permintaan',
    rejectedRow?.proposedPrice === 14000,
  )
  check(
    'pesan penolakan terlihat buyer pada detail permintaan',
    rejectedRow?.status === 'rejected' &&
      rejectedRow?.rejectionReason === 'Harga di atas target buyer (QA rehearsal).',
  )
  const supplierAOffersAfterReject = await request('GET', '/offers/my', { cookie: supplierA })
  const rejectedSupplierRow = supplierAOffersAfterReject.body?.data?.find(
    (row: any) => row.id === rejectedOfferId,
  )
  check(
    'supplier melihat harga dan pesan penolakan offer',
    rejectedSupplierRow?.proposedPrice === 14000 &&
      rejectedSupplierRow?.rejectionReason === 'Harga di atas target buyer (QA rehearsal).',
  )

  const noProviderOffer = await request('POST', `/pools/${noProviderPoolId}/offers`, {
    cookie: supplierC,
    body: { offeredQuantity: 300, availabilityDate: '2026-12-28' },
  })
  equals('offer pada request tanpa provider diterima 201', noProviderOffer.status, 201)
  const noProviderOfferId = noProviderOffer.body?.data?.id
  const noProviderAccept = await request('POST', `/offers/${noProviderOfferId}/accept`, {
    cookie: buyer,
  })
  check('buyer menerima offer request tanpa provider', noProviderAccept.status === 200)
  const noProviderConfirm = await request('POST', `/offers/${noProviderOfferId}/confirm-commitment`, {
    cookie: supplierC,
  })
  check(
    'supplier mengonfirmasi komitmen request tanpa provider',
    noProviderConfirm.status === 200 &&
      noProviderConfirm.body?.data?.committedQuantity === 300,
  )
  const noProviderSummary = await request('GET', `/pools/${noProviderPoolId}`, {
    cookie: buyer,
  })
  check(
    'pool tanpa provider menampilkan committed terpisah dari received',
    noProviderSummary.body?.data?.totals?.committedQuantity === 300 &&
      noProviderSummary.body?.data?.totals?.receivedQuantity === 0,
  )
  const cancelPool = await request('POST', `/pools/${noProviderPoolId}/close`, {
    cookie: buyer,
    body: { outcome: 'cancelled' },
  })
  check(
    'buyer membatalkan pool tanpa provider',
    cancelPool.status === 200 && cancelPool.body?.data?.status === 'cancelled',
  )
  const cancelledOffers = await request('GET', '/offers/my', { cookie: supplierC })
  const cancelledOffer = cancelledOffers.body?.data?.find(
    (row: any) => row.id === noProviderOfferId,
  )
  check(
    'offer pada pool cancelled tetap tercatat dengan status pool cancelled',
    cancelledOffer?.poolStatus === 'cancelled',
  )
  const supplierCHistory = await request('GET', '/history', { cookie: supplierC })
  check(
    'riwayat supplier memuat kontribusi pada transaksi cancelled',
    supplierCHistory.body?.data?.contributions?.some(
      (row: any) => row.id === noProviderOfferId && row.poolStatus === 'cancelled',
    ),
  )
  equals(
    'offer transaksi cancelled tidak dapat dinilai',
    (
      await request('POST', '/reviews', {
        cookie: buyer,
        body: { score: 5, relatedOfferId: noProviderOfferId },
      })
    ).status,
    409,
  )

  // ---------------------------------------------------------------------------
  // L. Riwayat konsisten (P7.23, P7.6)
  // ---------------------------------------------------------------------------
  const buyerHistory = await request('GET', '/history', { cookie: buyer })
  const completedHistory = buyerHistory.body?.data?.pools?.find(
    (row: any) => row.id === poolId,
  )
  const cancelledHistory = buyerHistory.body?.data?.pools?.find(
    (row: any) => row.id === noProviderPoolId,
  )
  check(
    'riwayat buyer memuat transaksi completed dan cancelled rehearsal',
    completedHistory?.status === 'completed' &&
      cancelledHistory?.status === 'cancelled',
  )
  check(
    'angka riwayat completed memakai total pool yang sama',
    completedHistory?.totals?.committedQuantity === 2000 &&
      completedHistory?.totals?.receivedQuantity === 0,
  )
  const bookingHistory = buyerHistory.body?.data?.bookings?.find(
    (row: any) => row.id === bookingId,
  )
  check(
    'riwayat layanan buyer memuat booking completed + report accepted',
    bookingHistory?.status === 'completed' && Boolean(bookingHistory?.closedAt),
  )
  const supplierAHistory = await request('GET', '/history', { cookie: supplierA })
  check(
    'riwayat supplier memuat kontribusi completed dan rating diterima',
    supplierAHistory.body?.data?.contributions?.some(
      (row: any) => row.id === offerAId && row.offerStatus === 'committed',
    ),
  )
  const providerHistory = await request('GET', '/history', { cookie: qc })
  check(
    'riwayat provider memuat booking completed + rating diterima',
    providerHistory.body?.data?.bookings?.some(
      (row: any) =>
        row.id === bookingId &&
        row.status === 'completed' &&
        row.receivedRating?.score === 5,
    ),
  )

  return { requestId, poolId, noProviderRequestId, noProviderPoolId, chatId, bookingId }
}

// error tak terduga ditangkap dulu supaya laporan hasil tetap ke-print
let exitError: unknown = null
try {
  const summary = await main()
  console.log('\nRingkasan rehearsal:', JSON.stringify(summary, null, 2))
} catch (error) {
  exitError = error
  console.error('\nRehearsal berhenti karena error tak terduga:', error)
}

const failed = results.filter((result) => !result.ok)

for (const result of results) {
  console.log(
    `${result.ok ? 'PASS' : 'FAIL'}  ${result.label}${result.detail ? ` — ${result.detail}` : ''}`,
  )
}

console.log(`\n${results.length - failed.length}/${results.length} pemeriksaan rehearsal Phase 7 lolos.`)

if (failed.length > 0 || exitError) {
  console.error('\nJalankan `npm run db:init` untuk mengembalikan data demo setelah tes.')
  process.exitCode = 1
} else {
  console.log('Rehearsal selesai. Jalankan `npm run db:init` untuk mengembalikan data demo.')
}
