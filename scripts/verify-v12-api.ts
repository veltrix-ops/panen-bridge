/** Smoke test API v1.2 (history, profile, rating) ke server yang lagi jalan dengan data seed. Pakai --mutate kalau mau ikut nulis data. */
import 'dotenv/config'

const baseUrl = (process.env.API_BASE_URL ?? 'http://localhost:8787').replace(/\/$/, '')
const mutate = process.argv.includes('--mutate')

/* Hasil dikumpulin dulu, baru di-print di akhir biar satu fail nggak nge-stop yang lain. */
const results: { label: string; ok: boolean; detail: string }[] = []

function check(label: string, ok: boolean, detail = ''): void {
  results.push({ label, ok, detail })
}

function equals(label: string, actual: unknown, expected: unknown): void {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  results.push({
    label,
    ok,
    detail: ok ? '' : `actual=${JSON.stringify(actual)} expected=${JSON.stringify(expected)}`,
  })
}

/* Bentuk respons yang dibutuhin test: status, body, dan cookie session. */
interface ApiResponse {
  status: number
  body: any
  cookie: string
}

async function request(
  method: string,
  path: string,
  options: { cookie?: string; body?: unknown } = {},
): Promise<ApiResponse> {
  const headers: Record<string, string> = {}
  if (options.cookie) headers.Cookie = options.cookie
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'

  /* Cookie dioper manual karena fetch di Node nggak punya cookie jar. */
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
  /* getSetCookie belum tentu ada di semua versi Node, jadi ada fallback. */
  const rawCookies =
    typeof (response.headers as any).getSetCookie === 'function'
      ? (response.headers as any).getSetCookie()
      : [response.headers.get('set-cookie')].filter(Boolean)
  const cookie = rawCookies.map((value: string) => value.split(';')[0]).join('; ')
  return { status: response.status, body, cookie }
}

/* Semua akun demo pakai password yang sama dari seed. */
async function login(email: string): Promise<string> {
  const response = await request('POST', '/auth/login', {
    body: { email, password: 'Demo1234!' },
  })
  if (response.status !== 200 || !response.cookie) {
    throw new Error(`Login gagal untuk ${email}: ${response.status}`)
  }
  return response.cookie
}

/* ID tetap dari seed.sql, kalau seed berubah ini ikut diupdate. */
const ADMIN_USER_ID = '11111111-1111-4111-8111-111111111107'
const SUPPLIER_A_USER_ID = '11111111-1111-4111-8111-111111111102'
const UNRELATED_PROVIDER_USER_ID = '11111111-1111-4111-8111-111111111109'
const CLOSED_OFFER_ID = '66666666-6666-4666-8666-666666666604'
const SUPPLIER_B_OFFER_ID = '66666666-6666-4666-8666-666666666605'
const CANCELLED_OFFER_ID = '66666666-6666-4666-8666-666666666606'
const MAIN_POOL_OFFER_ID = '66666666-6666-4666-8666-666666666601'
const UNRATED_BOOKING_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccc03'

/* Tanpa login harus mentok 401. */
const anonHistory = await request('GET', '/history')
equals('401 riwayat tanpa login', anonHistory.status, 401)
const anonProfile = await request('GET', '/profiles/me')
equals('401 profil tanpa login', anonProfile.status, 401)
const anonPending = await request('GET', '/reviews/pending')
equals('401 pending reviews tanpa login', anonPending.status, 401)

const buyer = await login('buyer@demo.panenbridge.id')
const supplierA = await login('tani.makmur@demo.panenbridge.id')
const supplierB = await login('sejahtera@demo.panenbridge.id')
const provider = await login('qc@demo.panenbridge.id')
const admin = await login('admin@demo.panenbridge.id')

/* History tiap role cuma boleh lihat datanya sendiri. */
const buyerHistory = await request('GET', '/history', { cookie: buyer })
equals('riwayat buyer 200', buyerHistory.status, 200)
equals('riwayat buyer role', buyerHistory.body?.data?.role, 'buyer')
check(
  'riwayat buyer berisi pool dan booking tertutup',
  Array.isArray(buyerHistory.body?.data?.pools) &&
    buyerHistory.body.data.pools.length >= 2 &&
    Array.isArray(buyerHistory.body?.data?.bookings) &&
    buyerHistory.body.data.bookings.length >= 2,
)
check('riwayat buyer tanpa contributions role lain', buyerHistory.body?.data?.contributions === undefined)
check(
  'pool cancelled berbadge status cancelled',
  buyerHistory.body?.data?.pools?.some((pool: any) => pool.status === 'cancelled'),
)
check(
  'riwayat buyer memuat angka shared quantities',
  buyerHistory.body?.data?.pools?.some(
    (pool: any) => pool.totals?.receivedQuantity === 1200 && pool.totals?.passRate === 93.3,
  ),
)

const cancelledFilter = await request('GET', '/history?status=cancelled', { cookie: buyer })
check(
  'filter status cancelled hanya mengembalikan cancelled',
  cancelledFilter.body?.data?.pools?.every((pool: any) => pool.status === 'cancelled') &&
    cancelledFilter.body.data.pools.length >= 1,
)
const searchFilter = await request('GET', '/history?q=Batam', { cookie: buyer })
check(
  'pencarian riwayat judul bekerja',
  searchFilter.body?.data?.pools?.length === 1 &&
    searchFilter.body.data.pools[0].title.includes('Batam'),
)

const supplierHistory = await request('GET', '/history', { cookie: supplierA })
equals('riwayat supplier 200', supplierHistory.status, 200)
check(
  'riwayat supplier hanya berisi kontribusi miliknya',
  supplierHistory.body?.data?.contributions?.length === 1 &&
    supplierHistory.body.data.pools === undefined &&
    supplierHistory.body.data.bookings === undefined,
)
check(
  'riwayat supplier memuat batch & QC miliknya',
  supplierHistory.body?.data?.contributions?.[0]?.batches?.length === 1,
)

const providerHistory = await request('GET', '/history', { cookie: provider })
equals('riwayat provider 200', providerHistory.status, 200)
check(
  'riwayat provider hanya berisi booking miliknya',
  providerHistory.body?.data?.bookings?.length === 1 &&
    providerHistory.body.data.pools === undefined &&
    providerHistory.body.data.contributions === undefined,
)
check(
  'riwayat provider memuat laporan dan rating diterima',
  providerHistory.body?.data?.bookings?.[0]?.reportStatus === 'accepted' &&
    providerHistory.body?.data?.bookings?.[0]?.receivedRating?.score === 5,
)

/* Tugas rating yang masih pending per role. */
const buyerPending = await request('GET', '/reviews/pending', { cookie: buyer })
equals('pending buyer 200', buyerPending.status, 200)
check(
  'buyer punya tugas rating untuk booking belum dinilai',
  buyerPending.body?.data?.some(
    (item: any) => item.activityType === 'booking' && item.activityId === UNRATED_BOOKING_ID,
  ),
)
const supplierPending = await request('GET', '/reviews/pending', { cookie: supplierB })
check(
  'supplier B punya tugas menilai buyer (opsional)',
  supplierPending.body?.data?.some(
    (item: any) => item.reviewType === 'buyer' && item.activityId === SUPPLIER_B_OFFER_ID,
  ),
)
const providerPending = await request('GET', '/reviews/pending', { cookie: provider })
equals('provider tidak punya kewajiban rating', providerPending.body?.data, [])

/* Privasi profil: kontak cuma kebuka kalau ada relasi transaksi, email nggak pernah bocor. */
const buyerMe = await request('GET', '/profiles/me', { cookie: buyer })
equals('profil saya buyer 200', buyerMe.status, 200)
check(
  'profil sendiri menampilkan kontak',
  buyerMe.body?.data?.isSelf === true && Boolean(buyerMe.body?.data?.contact?.phone),
)
check('profil tidak pernah memuat email', !JSON.stringify(buyerMe.body).includes('@demo.panenbridge.id'))

const adminMe = await request('GET', '/profiles/me', { cookie: admin })
equals('profil admin /me 404', adminMe.status, 404)
const adminProfile = await request('GET', `/profiles/${ADMIN_USER_ID}`, { cookie: buyer })
equals('profil admin oleh buyer 404', adminProfile.status, 404)
const unknownProfile = await request('GET', '/profiles/00000000-0000-4000-8000-000000000000', {
  cookie: buyer,
})
equals('profil tidak dikenal 404', unknownProfile.status, 404)

const supplierProfile = await request('GET', `/profiles/${SUPPLIER_A_USER_ID}`, { cookie: buyer })
equals('profil supplier oleh buyer 200', supplierProfile.status, 200)
check(
  'rating supplier terlihat pengguna login',
  supplierProfile.body?.data?.rating?.average === 5 && supplierProfile.body?.data?.rating?.count === 1,
)
check(
  'kontak supplier tampil karena ada relasi offer',
  Boolean(supplierProfile.body?.data?.contact?.phone),
)
const supplierRatings = await request('GET', `/profiles/${SUPPLIER_A_USER_ID}/ratings`, {
  cookie: supplierA,
})
check(
  'daftar rating terlihat user login tanpa email',
  supplierRatings.status === 200 &&
    supplierRatings.body?.data?.length === 1 &&
    supplierRatings.body.data[0].score === 5 &&
    !JSON.stringify(supplierRatings.body).includes('@demo.panenbridge.id'),
)

const unrelatedProfile = await request('GET', `/profiles/${UNRELATED_PROVIDER_USER_ID}`, {
  cookie: buyer,
})
equals('profil provider tanpa relasi 200', unrelatedProfile.status, 200)
check('kontak provider tanpa relasi tersembunyi', unrelatedProfile.body?.data?.contact === null)

const directoryResponse = await request('GET', '/providers', { cookie: buyer })
const unrelatedProvider = directoryResponse.body?.data?.find(
  (item: any) => item.userId === UNRELATED_PROVIDER_USER_ID,
)
check('direktori provider membawa userId + rating', Boolean(unrelatedProvider?.userId) && Boolean(unrelatedProvider?.rating))
check(
  'alamat detail provider di direktori disembunyikan',
  unrelatedProvider?.locations?.every((location: any) => location.address === null),
)

/* Negative case rating: dobel, transaksi batal/belum selesai, role atau skor nggak valid. */
const duplicate = await request('POST', '/reviews', {
  cookie: buyer,
  body: { score: 5, relatedOfferId: CLOSED_OFFER_ID },
})
equals('rating ganda 409', duplicate.status, 409)
equals('kode rating ganda', duplicate.body?.error?.code, 'RATING_EXISTS')

const cancelledRating = await request('POST', '/reviews', {
  cookie: buyer,
  body: { score: 5, relatedOfferId: CANCELLED_OFFER_ID },
})
equals('rating transaksi batal 409', cancelledRating.status, 409)
equals('kode rating transaksi batal', cancelledRating.body?.error?.code, 'RATING_NOT_ALLOWED')

const unclosedRating = await request('POST', '/reviews', {
  cookie: buyer,
  body: { score: 5, relatedOfferId: MAIN_POOL_OFFER_ID },
})
equals('rating transaksi belum selesai 409', unclosedRating.status, 409)

const providerRate = await request('POST', '/reviews', {
  cookie: provider,
  body: { score: 5, relatedBookingId: UNRATED_BOOKING_ID },
})
equals('provider tidak boleh menilai buyer 403', providerRate.status, 403)

const invalidScore = await request('POST', '/reviews', {
  cookie: buyer,
  body: { score: 6, relatedOfferId: CLOSED_OFFER_ID },
})
equals('skor di luar 1-5 ditolak 400', invalidScore.status, 400)

const supplierRateWrongOffer = await request('POST', '/reviews', {
  cookie: supplierA,
  body: { score: 5, relatedBookingId: UNRATED_BOOKING_ID },
})
equals('participant tidak sah 403', supplierRateWrongOffer.status, 403)

/* Bagian ini beneran insert rating, makanya di-gate flag (sekali jalan, data seed berubah). */
if (mutate) {
  const create = await request('POST', '/reviews', {
    cookie: buyer,
    body: {
      score: 4,
      message: 'Koordinasi pengiriman baik.',
      relatedBookingId: UNRATED_BOOKING_ID,
    },
  })
  equals('rating transaksi completed 201', create.status, 201)
  equals('rating provider diturunkan server', create.body?.data?.reviewType, 'service_provider')
  const pendingAfter = await request('GET', '/reviews/pending', { cookie: buyer })
  check(
    'tugas rating hilang setelah dinilai',
    !pendingAfter.body?.data?.some((item: any) => item.activityId === UNRATED_BOOKING_ID),
  )
}

/* Exit code 1 kalau ada yang fail, biar bisa dipakai di CI. */
const failed = results.filter((result) => !result.ok)

for (const result of results) {
  console.log(
    `${result.ok ? 'PASS' : 'FAIL'}  ${result.label}${result.detail ? ` — ${result.detail}` : ''}`,
  )
}

console.log(`\n${results.length - failed.length}/${results.length} pemeriksaan API v1.2 lolos.`)

if (failed.length > 0) {
  console.error(`${failed.length} pemeriksaan gagal.`)
  process.exitCode = 1
}
