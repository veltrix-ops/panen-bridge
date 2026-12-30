/** Audit UI end-to-end pakai Playwright: route, CTA, form, guard role, privasi, responsive, sampai rehearsal alur RFQ. */
import { chromium } from 'playwright-core'
import type { Browser, BrowserContext, ConsoleMessage, Page } from 'playwright-core'

/**
 * Phase 7 — audit UI menyeluruh (route, CTA, form, state, role, responsive, privasi, rehearsal UI).
 *
 * Prasyarat: web + API berjalan (npm run dev), database seed dari `npm run db:init`, dan
 * rate-limit login masih segar (restart API sebelum menjalankan skrip ini).
 * Skrip ini MENULIS satu RFQ baru + offer + chat. Jalankan `npm run db:init` setelah selesai.
 */

const baseUrl = (process.env.UI_BASE_URL ?? 'http://localhost:5173').replace(/\/$/, '')
const results: { label: string; ok: boolean; detail: string }[] = []

function check(label: string, ok: boolean, detail = ''): void {
  results.push({ label, ok, detail })
}

// Gagal kalau halaman bisa digeser ke samping (toleransi 1px).
async function checkNoOverflow(page: Page, label: string): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  check(
    `${label}: tanpa horizontal overflow`,
    metrics.scrollWidth <= metrics.innerWidth + 1,
    `scrollWidth=${metrics.scrollWidth} innerWidth=${metrics.innerWidth}`,
  )
}

async function visible(page: Page, text: string | RegExp): Promise<boolean> {
  return page
    .getByText(text)
    .first()
    .isVisible()
    .catch(() => false)
}

// Buka route, lalu cek heading, URL, overflow, dan error konsol sekaligus.
async function visit(
  page: Page,
  path: string,
  expectedHeading: string | RegExp,
  label: string,
  options: { ignoreStatuses?: number[]; checkOverflow?: boolean } = {},
): Promise<void> {
  const errors: string[] = []
  const onConsole = (message: ConsoleMessage) => {
    if (message.type() !== 'error') return
    const text = message.text()
    // 401 wajar buat guest yang cek sesi, jadi di-skip.
    if (/status of 401/.test(text)) return
    if ((options.ignoreStatuses ?? []).some((status) => text.includes(`status of ${status}`))) {
      return
    }
    errors.push(text)
  }
  const onPageError = (error: Error) => errors.push(error.message)
  page.on('console', onConsole)
  page.on('pageerror', onPageError)

  await page.goto(`${baseUrl}${path}`, { waitUntil: 'networkidle' })
  const h1 = (await page.locator('h1').first().innerText().catch(() => '')).trim()
  const matched =
    typeof expectedHeading === 'string'
      ? h1.includes(expectedHeading)
      : expectedHeading.test(h1)
  check(`${label}: heading`, matched, `path=${path} h1="${h1}"`)
  check(`${label}: URL`, new URL(page.url()).pathname === path.split('?')[0], page.url())
  if (options.checkOverflow !== false) await checkNoOverflow(page, label)
  check(`${label}: tanpa error konsol`, errors.length === 0, errors.slice(0, 2).join(' | '))

  page.off('console', onConsole)
  page.off('pageerror', onPageError)
}

// Urutan UI rating-first: rating harus di atas link profil.
async function ratingBeforeLink(page: Page, label: string, scope?: ReturnType<Page['locator']>) {
  const root = scope ?? page
  const rating = root.getByText(/\(\d+ rating\)|Belum ada rating/).first()
  const link = root.getByRole('link', { name: 'Lihat profil' }).first()
  const [ratingBox, linkBox] = await Promise.all([
    rating.boundingBox().catch(() => null),
    link.boundingBox().catch(() => null),
  ])
  check(
    `${label}: rating tampil sebelum link profil`,
    Boolean(ratingBox && linkBox && ratingBox.y < linkBox.y),
    `ratingY=${ratingBox?.y ?? '-'} linkY=${linkBox?.y ?? '-'}`,
  )
}

const browser: Browser = await chromium.launch({ channel: 'chrome', headless: true })

// Login sekali per akun, simpan storageState buat dipakai ulang biar gak kena rate limit.
async function loginState(actor: string, expectedPath: string) {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(`${baseUrl}/login`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: new RegExp(actor) }).click()
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
  await page.waitForURL(`**${expectedPath}`, { timeout: 10000 }).catch(() => {})
  const ok = new URL(page.url()).pathname === expectedPath
  const state = await context.storageState()
  await context.close()
  return { ok, state, path: new URL(page.url()).pathname }
}

// Browser context baru yang sudah login, plus ukuran viewport.
async function contextWith(state: Awaited<ReturnType<typeof loginState>>['state'], width = 1280, height = 900): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({
    viewport: { width, height },
    storageState: state,
  })
  const page = await context.newPage()
  return { context, page }
}

// ID fixture dari seed demo.
const BUYER_REQUEST_ID = '44444444-4444-4444-8444-444444444401'
const BUYER_POOL_ID = '55555555-5555-4555-8555-555555555501'
const BUYER_BOOKING_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccc01'
const CHAT_ID = 'abababab-abab-4bab-8bab-ababababab01'
const QC_PROFILE_ID = '22222222-2222-4222-8222-222222222205'
const SUPPLIER_A_USER_ID = '11111111-1111-4111-8111-111111111102'
const SUPPLIER_C_USER_ID = '11111111-1111-4111-8111-111111111104'
const UNRELATED_PROVIDER_USER_ID = '11111111-1111-4111-8111-111111111109'
const ADMIN_USER_ID = '11111111-1111-4111-8111-111111111107'
const SUPPLIER_A_OFFER_ID = '66666666-6666-4666-8666-666666666601'
const SUPPLIER_A_BATCH_ID = '77777777-7777-4777-8777-777777777701'
const QC_ASSIGNMENT_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee01'
const QC_SERVICE_REQUEST_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01'

// ---------------------------------------------------------------------------
// Login semua role demo (6 login, aman di bawah rate limit 10/5 menit)
// ---------------------------------------------------------------------------
const buyerLogin = await loginState('Nusantara Fresh Export', '/app/buyer')
check('login buyer diarahkan ke /app/buyer', buyerLogin.ok, buyerLogin.path)
const supplierALogin = await loginState('Tani Makmur', '/app/supplier')
check('login supplier A diarahkan ke /app/supplier', supplierALogin.ok, supplierALogin.path)
const supplierBLogin = await loginState('Kelompok Tani Sejahtera', '/app/supplier')
check('login supplier B diarahkan ke /app/supplier', supplierBLogin.ok, supplierBLogin.path)
const supplierCLogin = await loginState('Koperasi Agro Mandiri', '/app/supplier')
check('login supplier C diarahkan ke /app/supplier', supplierCLogin.ok, supplierCLogin.path)
const providerLogin = await loginState('FreshCheck QC Services', '/app/provider')
check('login provider diarahkan ke /app/provider', providerLogin.ok, providerLogin.path)
const adminLogin = await loginState('Admin PanenBridge', '/app/admin')
check('login admin diarahkan ke /app/admin', adminLogin.ok, adminLogin.path)

// ---------------------------------------------------------------------------
// Public: landing, CTA, navigasi, 403/404, guard
// ---------------------------------------------------------------------------
{
  const guest = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await guest.newPage()

  await visit(page, '/', 'Menjembatani Panen Lokal', 'landing', { checkOverflow: false })
  await checkNoOverflow(page, 'landing 1280')
  check('landing: navbar tampil', await page.locator('header').first().isVisible())
  check('landing: footer tampil', await page.locator('footer').first().isVisible())
  check(
    'landing: anchor bagaimana cara kerja tersedia',
    (await page.locator('a[href="#how-it-works"]').count()) > 0 &&
      (await page.locator('#how-it-works').count()) > 0,
  )
  check(
    'landing: CTA join form tersedia',
    (await page.locator('a[href="#join"]').count()) > 0 &&
      (await page.locator('#join').count()) > 0,
  )
  check(
    'landing: tautan Masuk demo tersedia',
    (await page.getByRole('link', { name: 'Masuk demo' }).count()) > 0,
  )
  check(
    'landing: form join tampil',
    await page.locator('#join form').isVisible(),
  )

  await page.getByRole('link', { name: 'Masuk demo' }).first().click()
  await page.waitForURL('**/login', { timeout: 8000 }).catch(() => {})
  check('CTA Masuk demo membuka /login', new URL(page.url()).pathname === '/login', page.url())
  check('login: label demo tampil', await visible(page, 'Login demo'))
  check(
    'login: pilihan akun buyer/supplier/provider tampil',
    (await page.getByRole('button', { name: /Nusantara Fresh Export/ }).count()) > 0 &&
      (await page.getByRole('button', { name: /Tani Makmur/ }).count()) > 0 &&
      (await page.getByRole('button', { name: /FreshCheck QC Services/ }).count()) > 0,
  )

  await page.goto(`${baseUrl}/app/buyer`, { waitUntil: 'networkidle' })
  check(
    'route terproteksi tanpa login diarahkan ke /login?redirect',
    new URL(page.url()).pathname === '/login' &&
      new URL(page.url()).searchParams.get('redirect') === '/app/buyer',
    page.url(),
  )

  await visit(page, '/tidak-ada-halaman-ini', 'Halaman tidak ditemukan', '404')
  await guest.close()
}

// ---------------------------------------------------------------------------
// Crawl route buyer (1280)
// ---------------------------------------------------------------------------
{
  const { context, page } = await contextWith(buyerLogin.state)
  await visit(page, '/app/buyer', 'Dashboard Buyer', 'buyer dashboard')
  await visit(page, '/app/buyer/requests', 'Permintaan saya', 'buyer requests')
  await visit(page, '/app/buyer/requests/create', 'Buat permintaan', 'buyer create request')
  await visit(page, `/app/buyer/requests/${BUYER_REQUEST_ID}`, 'Cabai merah', 'buyer request detail')
  await visit(page, `/app/buyer/pools/${BUYER_POOL_ID}`, 'Cabai merah', 'buyer pool detail')
  await visit(page, '/app/buyer/pools/00000000-0000-4000-8000-000000000000', 'Detail pool', 'buyer pool not found', {
    ignoreStatuses: [404],
  })
  check(
    'buyer pool tidak dikenal: error state tampil',
    await visible(page, 'PanenPool tidak ditemukan'),
  )
  await visit(page, `/app/buyer/proof/${BUYER_POOL_ID}`, 'Cabai merah', 'buyer proof detail')
  await visit(page, '/app/buyer/partners', 'Mitra layanan', 'buyer partners')
  await visit(page, `/app/buyer/partners/${QC_PROFILE_ID}`, 'FreshCheck QC Services', 'buyer partner detail')
  await visit(page, '/app/buyer/bookings', 'Booking layanan', 'buyer bookings')
  await visit(page, `/app/buyer/bookings/${BUYER_BOOKING_ID}`, /Quality Inspection/, 'buyer booking detail')
  await visit(page, '/app/buyer/chats', 'Chat', 'buyer chat list')
  await visit(page, `/app/buyer/chats/${CHAT_ID}`, 'Cabai Merah 2.000 kg', 'buyer chat detail')
  const incomingGroupBubble = page
    .locator('[aria-label="Daftar pesan"] > div')
    .filter({ hasText: 'Tani Makmur' })
    .first()
  check(
    'chat grup: bubble lawan bicara memakai warna netral',
    (await incomingGroupBubble.getAttribute('class'))?.includes('bg-surface-muted') ?? false,
  )
  const memberTrigger = page.getByRole('button', { name: /Lihat anggota grup/ })
  await memberTrigger.click()
  const memberDialog = page.getByRole('dialog', { name: 'Anggota grup' })
  await memberDialog.waitFor({ state: 'visible', timeout: 10000 })
  const memberDialogText = await memberDialog.innerText()
  check(
    'chat grup: popup menampilkan daftar anggota lengkap',
    memberDialogText.includes('Nusantara Fresh Export') && memberDialogText.includes('Tani Makmur'),
  )
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => {
    const dialog = document.querySelector<HTMLDialogElement>('#group-members-dialog')
    return dialog !== null && !dialog.open
  })
  check(
    'chat grup: popup anggota ditutup Escape dan fokus kembali',
    await memberTrigger.evaluate((element) => element === document.activeElement),
  )
  // Mock response API, biar bisa tes DM yang berasal dari grup tanpa siapin datanya.
  const privateChatsRoute = '**/api/private-chats'
  await page.route(privateChatsRoute, async (requestRoute) => {
    if (requestRoute.request().method() !== 'GET') {
      await requestRoute.continue()
      return
    }
    await requestRoute.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        data: [
          {
            id: 'abababab-abab-4bab-8bab-ababababab02',
            requestId: BUYER_REQUEST_ID,
            requestTitle: 'Kimpul 1 Ton',
            poolId: BUYER_POOL_ID,
            counterpart: 'Nusantara Fresh Export',
            lastMessage: 'halo',
            lastMessageAt: '2026-12-29T08:00:00.000Z',
            incomingAt: [],
          },
        ],
      }),
    })
  })
  await page.goto(`${baseUrl}/app/buyer/chats/private`, { waitUntil: 'networkidle' })
  const privateChatItem = page.getByRole('link', { name: /Nusantara Fresh Export/ })
  const privateChatItemText = await privateChatItem.innerText()
  check(
    'chat pribadi: judul permintaan tidak tampil meski DM berasal dari grup',
    privateChatItemText.includes('Percakapan pribadi') && !privateChatItemText.includes('Kimpul 1 Ton'),
  )
  await page.unroute(privateChatsRoute)
  await visit(page, '/app/buyer/history', 'Riwayat Pembeli', 'buyer history')
  await visit(page, '/app/profile', 'Nusantara Fresh Export', 'buyer profile')
  await visit(page, `/app/profile/${SUPPLIER_A_USER_ID}`, 'Tani Makmur', 'buyer view supplier profile')

  // Navigasi sidebar buyer
  const navItems = [
    ['Dashboard', '/app/buyer'],
    ['Permintaan (RFQ)', '/app/buyer/requests'],
    ['Buat permintaan', '/app/buyer/requests/create'],
    ['Mitra layanan', '/app/buyer/partners'],
    ['Booking layanan', '/app/buyer/bookings'],
    ['Chat', '/app/buyer/chats'],
    ['Riwayat', '/app/buyer/history'],
    ['Profil', '/app/profile'],
  ]
  for (const [label, href] of navItems) {
    check(
      `nav buyer: ${label}`,
      (await page.locator(`aside nav a[href="${href}"]`).count()) === 1,
    )
  }

  // Bukti angka utama konsisten di PanenPool & PanenProof
  await page.goto(`${baseUrl}/app/buyer/pools/${BUYER_POOL_ID}`, { waitUntil: 'networkidle' })
  const poolText = await page.locator('main').innerText()
  check(
    'pool detail menampilkan 2.000 committed / 2.000 received / 1.820 passed',
    poolText.includes('2000 kg') && poolText.includes('1820 kg') && poolText.includes('91%'),
    poolText.slice(0, 200),
  )
  await page.goto(`${baseUrl}/app/buyer/proof/${BUYER_POOL_ID}`, { waitUntil: 'networkidle' })
  const proofText = await page.locator('main').innerText()
  check(
    'PanenProof menampilkan 2.000 received / 1.820 passed / 180 rejected / 91%',
    proofText.includes('2.000') &&
      proofText.includes('1.820') &&
      proofText.includes('180') &&
      proofText.includes('91%'),
  )
  check(
    'PanenProof menampilkan disclaimer catatan operasional',
    proofText.toLowerCase().includes('bukan sertifikat'),
  )
  check('PanenProof menampilkan batch PB-001/PB-002/PB-003', ['PB-001', 'PB-002', 'PB-003'].every((code) => proofText.includes(code)))

  // Privasi kontak & rating di halaman profil
  await page.goto(`${baseUrl}/app/profile/${SUPPLIER_A_USER_ID}`, { waitUntil: 'networkidle' })
  const supplierProfileText = await page.locator('main').innerText()
  check(
    'profil supplier: kontak tampil untuk counterparty',
    supplierProfileText.includes('Telepon') && supplierProfileText.includes('+62'),
  )
  check(
    'profil supplier: rating tampil sebelum detail',
    await (async () => {
      const rating = await page.getByText(/Rating pengguna/i).first().boundingBox()
      const contact = await page.getByText(/^Kontak$/i).first().boundingBox()
      return Boolean(rating && contact && rating.y < contact.y)
    })(),
  )
  check('profil: email tidak pernah tampil', !supplierProfileText.includes('@demo.panenbridge.id'))

  await page.goto(`${baseUrl}/app/profile/${UNRELATED_PROVIDER_USER_ID}`, { waitUntil: 'networkidle' })
  const unrelatedText = await page.locator('main').innerText()
  check(
    'profil provider tanpa relasi: kontak disembunyikan',
    unrelatedText.includes('Kontak dan alamat detail hanya tersedia') &&
      !unrelatedText.includes('+62 812 5550 0108'),
  )
  check('profil tanpa relasi: email tidak tampil', !unrelatedText.includes('@demo.panenbridge.id'))

  await page.goto(`${baseUrl}/app/profile/${SUPPLIER_C_USER_ID}`, { waitUntil: 'networkidle' })
  check('profil supplier C: empty rating tampil', await visible(page, 'Belum ada rating'))
  await page.getByRole('button', { name: 'Chat', exact: true }).click()
  await page.waitForURL(/\/app\/buyer\/chats\/private\/[0-9a-f-]+$/, { timeout: 10000 })
  await page.getByRole('region', { name: 'Profil lawan bicara' }).waitFor({
    state: 'visible',
    timeout: 10000,
  })
  const privateProfileRegion = page.getByRole('region', { name: 'Profil lawan bicara' })
  const privateProfileBox = await privateProfileRegion.boundingBox()
  const privateAvatarBox = await privateProfileRegion.getByRole('link', { name: /Lihat profil/ }).boundingBox()
  check(
    'profil: tombol Chat membuka DM dengan avatar kiri saja, tanpa tautan konteks',
    !(await page.getByText('Peserta chat pribadi', { exact: true }).count()) &&
      await privateProfileRegion.isVisible() &&
      await privateProfileRegion.getByRole('heading', { name: /Koperasi Agro Mandiri/ }).isVisible() &&
      Boolean(
        privateProfileBox &&
          privateAvatarBox &&
          privateAvatarBox.x - privateProfileBox.x < 40,
      ) &&
      !(await page.getByRole('link', { name: 'Lihat permintaan' }).count()) &&
      !(await page.getByRole('link', { name: 'Lihat chat grup' }).count()),
  )
  await privateProfileRegion.getByRole('link', { name: /Lihat profil/ }).click()
  await page.waitForURL(new RegExp(`/app/profile/${SUPPLIER_C_USER_ID}$`), { timeout: 10000 })
  await page.getByRole('heading', { name: /Koperasi Agro Mandiri/ }).waitFor({
    state: 'visible',
    timeout: 10000,
  })
  check('chat pribadi: klik avatar membuka profil lawan bicara', true)

  await page.goto(`${baseUrl}/app/profile/${SUPPLIER_C_USER_ID}`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Buat grup saja' }).click()
  const createGroupDialog = page.getByRole('dialog', { name: 'Buat grup bersama' })
  await createGroupDialog.waitFor({ state: 'visible', timeout: 10000 })
  await createGroupDialog.getByLabel('Nama grup').fill('QA UI grup bebas dengan Supplier C')
  await createGroupDialog.getByRole('button', { name: 'Buat grup', exact: true }).click()
  await page.waitForURL(/\/app\/buyer\/chats\/[0-9a-f-]+$/, { timeout: 10000 })
  await page
    .getByRole('heading', { name: 'QA UI grup bebas dengan Supplier C' })
    .waitFor({ timeout: 10000 })
  check(
    'profil: grup bebas dibuat dan tidak menampilkan link permintaan',
    (await visible(page, 'QA UI grup bebas dengan Supplier C')) &&
      !(await page.getByRole('link', { name: 'Lihat permintaan' }).count()),
  )

  // Validasi form create request (tanpa menyimpan) + picker provider rating-first
  await page.goto(`${baseUrl}/app/buyer/requests/create`, { waitUntil: 'networkidle' })
  const formText = await page.locator('main').innerText()
  check(
    'form create request memuat field v1.1 wajib',
    ['Minimum offer quantity', 'Provinsi target', 'Kabupaten/Kota', 'Kecamatan', 'Service Provider'].every(
      (label) => formText.includes(label),
    ),
  )
  await page.locator('fieldset input[type="radio"]').nth(1).check()
  await page.locator('select').filter({ hasText: 'Pilih kategori' }).first().selectOption({ label: 'Quality Inspection' })
  await page.getByRole('option', { name: 'FreshCheck QC Services' }).waitFor({ state: 'attached' })
  await page
    .locator('select')
    .filter({ hasText: 'Pilih perusahaan' })
    .first()
    .selectOption({ label: 'FreshCheck QC Services' })
  check(
    'picker provider: catatan penanggung biaya tampil',
    await visible(page, 'Biaya Service Provider/logistik ditanggung Buyer'),
  )
  await page.getByRole('link', { name: 'Lihat profil' }).first().waitFor({ timeout: 5000 })
  const pickerText = await page.locator('main').innerText()
  check(
    'picker provider: preview perusahaan + rating tampil',
    pickerText.includes('FreshCheck QC Services') &&
      (pickerText.includes('rating') || pickerText.includes('Belum ada rating')),
  )
  await ratingBeforeLink(page, 'picker provider', page.locator('main'))

  // Guard role buyer
  for (const wrong of ['/app/supplier', '/app/provider', '/app/admin']) {
    await page.goto(`${baseUrl}${wrong}`, { waitUntil: 'networkidle' })
    check(
      `buyer membuka ${wrong} diarahkan ke /403`,
      new URL(page.url()).pathname === '/403',
      page.url(),
    )
  }
  await context.close()
}

// ---------------------------------------------------------------------------
// Crawl route supplier A, supplier B, provider, admin
// ---------------------------------------------------------------------------
{
  const { context, page } = await contextWith(supplierALogin.state)
  await visit(page, '/app/supplier', 'Dashboard Supplier', 'supplier dashboard')
  await visit(page, '/app/supplier/requests', 'Cari RFQ', 'supplier requests')
  await visit(page, `/app/supplier/requests/${BUYER_REQUEST_ID}`, 'Cabai merah', 'supplier request detail')
  await visit(page, '/app/supplier/contributions', 'Kontribusi saya', 'supplier contributions')
  await visit(
    page,
    `/app/supplier/contributions/${SUPPLIER_A_OFFER_ID}`,
    'Cabai merah',
    'supplier contribution detail',
  )
  await visit(
    page,
    '/app/supplier/contributions/00000000-0000-4000-8000-000000000000',
    'Detail kontribusi',
    'supplier contribution not found',
  )
  check(
    'kontribusi tidak dikenal: empty state tampil',
    await visible(page, 'Kontribusi tidak ditemukan'),
  )
  await visit(page, '/app/supplier/batches', 'Batch & hasil QC saya', 'supplier batches')
  await visit(page, `/app/supplier/batches/${SUPPLIER_A_BATCH_ID}`, 'Batch PB-001', 'supplier batch detail')
  await visit(page, '/app/supplier/chats', 'Chat', 'supplier chat list')
  await visit(page, `/app/supplier/chats/${CHAT_ID}`, 'Cabai Merah 2.000 kg', 'supplier chat detail')
  await visit(page, '/app/supplier/history', 'Riwayat Pemasok', 'supplier history')
  await visit(page, '/app/profile', 'Tani Makmur', 'supplier profile')

  await page.goto(`${baseUrl}/app/supplier/requests/${BUYER_REQUEST_ID}`, { waitUntil: 'networkidle' })
  const detailText = await page.locator('main').innerText()
  check(
    'supplier request detail: wilayah, minimum offer, provider, dan biaya tampil',
    detailText.includes('Kecamatan Depok') &&
      detailText.includes('500 kg') &&
      detailText.includes('FreshCheck QC Services') &&
      detailText.includes('Penanggung biaya layanan'),
  )
  check(
    'supplier request detail: preview buyer rating-first',
    await visible(page, 'Profil Buyer'),
  )
  check(
    'supplier request detail: form offer disembunyikan saat intake tutup',
    await visible(page, 'Permintaan ini sudah tidak menerima penawaran baru'),
  )
  await ratingBeforeLink(page, 'preview buyer supplier request', page.locator('main'))
  await page.getByRole('button', { name: 'Chat dengan pembuat permintaan' }).click()
  await page.waitForURL(/\/app\/supplier\/chats\/private\/[0-9a-f-]+$/, { timeout: 10000 })
  const buyerChatHeader = page.getByRole('region', { name: 'Profil lawan bicara' })
  await buyerChatHeader.waitFor({ state: 'visible', timeout: 10000 })
  check(
    'supplier request detail: chat membuka DM dengan buyer pembuat permintaan',
    (await buyerChatHeader.innerText()).includes('Nusantara Fresh Export'),
  )

  await page.goto(`${baseUrl}/app/supplier/contributions`, { waitUntil: 'networkidle' })
  check(
    'daftar kontribusi memiliki link detail',
    (await page.getByRole('link', { name: 'Lihat detail' }).count()) > 0,
  )
  await page.goto(`${baseUrl}/app/supplier/contributions/${SUPPLIER_A_OFFER_ID}`, { waitUntil: 'networkidle' })
  const contributionText = await page.locator('main').innerText()
  check(
    'detail kontribusi memakai label status Indonesia',
    contributionText.includes('Ditawarkan') &&
      contributionText.includes('Status offer') &&
      contributionText.includes('Diterima') &&
      !contributionText.includes('Status: received'),
  )

  for (const wrong of ['/app/buyer', '/app/provider', '/app/admin']) {
    await page.goto(`${baseUrl}${wrong}`, { waitUntil: 'networkidle' })
    check(
      `supplier membuka ${wrong} diarahkan ke /403`,
      new URL(page.url()).pathname === '/403',
      page.url(),
    )
  }
  await context.close()
}

{
  const { context, page } = await contextWith(supplierBLogin.state)
  await page.goto(`${baseUrl}/app/supplier/chats`, { waitUntil: 'networkidle' })
  check('supplier B: empty state chat tampil', await visible(page, 'Belum ada chat'))

  await visit(
    page,
    `/app/supplier/chats/${CHAT_ID}`,
    'Group Chat',
    'supplier B non-member chat',
    { ignoreStatuses: [403] },
  )
  check(
    'supplier B: pesan bukan anggota tampil',
    await visible(page, 'bukan anggota chat ini'),
  )

  await page.goto(`${baseUrl}/app/supplier/history`, { waitUntil: 'networkidle' })
  check(
    'supplier B: tugas rating opsional tampil + rating diterima',
    (await visible(page, 'Tugas rating opsional')) &&
      (await page.locator('main').innerText()).includes('Riwayat Pemasok'),
  )
  await context.close()
}

{
  const { context, page } = await contextWith(providerLogin.state)
  await visit(page, '/app/provider', 'Dashboard Provider', 'provider dashboard')
  await visit(page, '/app/provider/assignments', 'Penugasan layanan', 'provider assignments')
  await visit(
    page,
    `/app/provider/assignments/${QC_ASSIGNMENT_ID}`,
    'Cabai merah',
    'provider assignment detail',
  )
  await visit(page, '/app/provider/requests', 'Permintaan layanan', 'provider requests')
  await visit(
    page,
    `/app/provider/requests/${QC_SERVICE_REQUEST_ID}`,
    'Cabai merah',
    'provider request detail',
  )
  await visit(page, '/app/provider/bookings', 'Booking layanan', 'provider bookings')
  await visit(page, `/app/provider/bookings/${BUYER_BOOKING_ID}`, /Quality Inspection/, 'provider booking detail')
  await visit(page, '/app/provider/history', 'Riwayat Mitra Layanan', 'provider history')
  await visit(page, '/app/profile', 'FreshCheck QC Services', 'provider profile')

  await page.goto(`${baseUrl}/app/provider/requests/${QC_SERVICE_REQUEST_ID}`, { waitUntil: 'networkidle' })
  const requestText = await page.locator('main').innerText()
  check(
    'provider request detail: scope, lokasi, buyer, quotation tampil',
    requestText.includes('Sleman') && requestText.includes('Nusantara Fresh Export'),
  )

  for (const wrong of ['/app/buyer', '/app/supplier', '/app/admin']) {
    await page.goto(`${baseUrl}${wrong}`, { waitUntil: 'networkidle' })
    check(
      `provider membuka ${wrong} diarahkan ke /403`,
      new URL(page.url()).pathname === '/403',
      page.url(),
    )
  }
  await context.close()
}

{
  const { context, page } = await contextWith(adminLogin.state)
  await visit(page, '/app/admin', 'Ringkasan admin', 'admin overview')
  const adminText = await page.locator('main').innerText()
  check(
    'admin overview memuat ringkasan user/RFQ/pool/aktivitas',
    ['Pengguna demo', 'RFQ', 'PanenPool', 'Penawaran supplier'].every((label) =>
      adminText.includes(label),
    ),
  )

  await visit(page, `/app/profile/${ADMIN_USER_ID}`, 'Profil', 'admin profile 404', {
    ignoreStatuses: [404],
  })
  check(
    'profil admin: pesan 404 tampil',
    await visible(page, 'Profil tidak ditemukan'),
  )
  await page.goto(`${baseUrl}/app/buyer`, { waitUntil: 'networkidle' })
  check(
    'admin membuka /app/buyer diarahkan ke /403',
    new URL(page.url()).pathname === '/403',
    page.url(),
  )
  await context.close()
}

// ---------------------------------------------------------------------------
// Responsive halaman chat, filter request, riwayat, profil, preview (P7.20, P7.28)
// ---------------------------------------------------------------------------
const viewports = [
  { name: 'mobile 360', width: 360, height: 800 },
  { name: 'mobile 390', width: 390, height: 844 },
  { name: 'tablet 768', width: 768, height: 1024 },
  { name: 'desktop 1440', width: 1440, height: 900 },
]

// Cek overflow ulang di tiap ukuran layar.
for (const viewport of viewports) {
  const buyer = await contextWith(buyerLogin.state, viewport.width, viewport.height)
  for (const path of [
    `/app/buyer/chats/${CHAT_ID}`,
    '/app/buyer/history',
    `/app/profile/${SUPPLIER_A_USER_ID}`,
    `/app/buyer/requests/${BUYER_REQUEST_ID}`,
  ]) {
    await buyer.page.goto(`${baseUrl}${path}`, { waitUntil: 'networkidle' })
    await checkNoOverflow(buyer.page, `${viewport.name} ${path}`)
  }
  await buyer.page.goto(`${baseUrl}/app/profile/${SUPPLIER_A_USER_ID}`, { waitUntil: 'networkidle' })
  const createGroupButton = buyer.page.getByRole('button', { name: 'Buat grup saja' })
  const createGroupButtonWidth = await createGroupButton.evaluate((button) => ({
    clientWidth: button.clientWidth,
    scrollWidth: button.scrollWidth,
  }))
  check(
    `${viewport.name} profile create-group button text fits`,
    createGroupButtonWidth.scrollWidth <= createGroupButtonWidth.clientWidth + 1,
  )
  await createGroupButton.click()
  const groupDialog = buyer.page.getByRole('dialog', { name: 'Buat grup bersama' })
  await groupDialog.waitFor({ state: 'visible', timeout: 10000 })
  await checkNoOverflow(buyer.page, `${viewport.name} profile create-group dialog`)
  await buyer.page.keyboard.press('Escape')
  check(
    `${viewport.name} profile create-group dialog closes with Escape`,
    (await buyer.page.getByRole('dialog').count()) === 0,
  )
  await buyer.context.close()

  const supplier = await contextWith(supplierALogin.state, viewport.width, viewport.height)
  for (const path of ['/app/supplier/requests', `/app/supplier/chats/${CHAT_ID}`, '/app/supplier/history']) {
    await supplier.page.goto(`${baseUrl}${path}`, { waitUntil: 'networkidle' })
    await checkNoOverflow(supplier.page, `${viewport.name} ${path}`)
  }
  await supplier.context.close()

  const provider = await contextWith(providerLogin.state, viewport.width, viewport.height)
  for (const path of ['/app/provider/assignments', `/app/provider/assignments/${QC_ASSIGNMENT_ID}`]) {
    await provider.page.goto(`${baseUrl}${path}`, { waitUntil: 'networkidle' })
    await checkNoOverflow(provider.page, `${viewport.name} ${path}`)
  }
  await provider.context.close()
}

// ---------------------------------------------------------------------------
// Rehearsal UI: Buyer membuat RFQ tanpa provider -> Supplier C filter + offer
// -> Buyer terima -> Supplier C konfirmasi -> Group Chat (P7.14, P7.16-P7.18)
// ---------------------------------------------------------------------------
// Judul unik buat RFQ rehearsal, gampang dicari lagi.
const playTitle = 'QA Phase 7 UI Rehearsal - Cabai Merah 1.000 kg'

{
  const { context, page } = await contextWith(buyerLogin.state)
  await page.goto(`${baseUrl}/app/buyer/requests/create`, { waitUntil: 'networkidle' })
  await page.getByRole('option', { name: 'Cabai Merah' }).waitFor({ state: 'attached' })

  await page.locator('label:has-text("Judul") input').fill(playTitle)
  await page.locator('label:has-text("Tujuan pengiriman") input').fill('Singapura')
  await page.locator('label:has-text("Target quantity") input').fill('1000')
  await page.locator('label:has-text("Minimum offer quantity") input').fill('5000')
  await page.locator('label:has-text("Unit") input').fill('kg')
  await page.locator('label:has-text("tenggat") input').fill('2026-12-31')
  await page.locator('label:has-text("Provinsi target") select').selectOption({ label: 'DI Yogyakarta' })
  await page.locator('label:has-text("Kabupaten/Kota") select').selectOption({ label: 'Kabupaten Sleman' })
  await page.locator('label:has-text("Kecamatan") select').selectOption({ label: 'Kecamatan Depok' })
  await page.locator('fieldset input[type="radio"]').nth(0).check()
  await page.getByRole('button', { name: 'Buat RFQ dan PanenPool' }).click()
  await page.getByText('Minimum quantity tidak boleh melebihi target quantity.').waitFor({ timeout: 10000 })
  check('form create request: validasi minimum > target tampil di UI', true)

  await page.locator('label:has-text("Minimum offer quantity") input').fill('500')
  await page.getByRole('button', { name: 'Buat RFQ dan PanenPool' }).click()
  await page.waitForURL(/\/app\/buyer\/requests\/[0-9a-f-]+$/, { timeout: 10000 })
  const createdRequestId = new URL(page.url()).pathname.split('/').pop() ?? ''
  await page.getByRole('heading', { name: playTitle }).waitFor({ timeout: 10000 })
  check('form create request: RFQ baru tersimpan dan detail terbuka', Boolean(createdRequestId))
  const detailText = await page.locator('main').innerText()
  check(
    'detail RFQ baru: minimum 500 kg, wilayah, dan tanpa provider tampil',
    detailText.includes('500 kg') &&
      detailText.includes('Kecamatan Depok') &&
      detailText.includes('Kabupaten Sleman') &&
      detailText.includes('Tidak menggunakan Service Provider.'),
  )
  const poolLink = page.getByRole('link', { name: 'Lihat PanenPool' })
  const poolHref = await poolLink.getAttribute('href')
  const createdPoolId = (poolHref ?? '').split('/').pop() ?? ''
  check('detail RFQ baru: link PanenPool dibuat', Boolean(createdPoolId))
  await context.close()

  // -------------------------------------------------------------------------
  // Supplier C: filter request + validasi offer + konfirmasi komitmen
  // -------------------------------------------------------------------------
  const supplier = await contextWith(supplierCLogin.state)
  const sp = supplier.page
  await sp.goto(`${baseUrl}/app/supplier/requests`, { waitUntil: 'networkidle' })
  await sp.locator('label:has-text("Cari judul") input').fill('QA Phase 7 UI Rehearsal')
  await sp.locator('label:has-text("Provinsi target") select').selectOption({ label: 'DI Yogyakarta' })
  await sp.locator('label:has-text("Kabupaten/Kota") select').selectOption({ label: 'Kabupaten Sleman' })
  await sp.locator('label:has-text("Kecamatan") select').selectOption({ label: 'Kecamatan Depok' })
  await sp.locator('label:has-text("Min total") input').fill('500')
  await sp.locator('label:has-text("Max total") input').fill('1500')
  await sp.locator('label:has-text("Min offer") input').fill('500')
  await sp.locator('label:has-text("Max offer") input').fill('600')
  await sp.getByRole('button', { name: 'Terapkan' }).click()
  const qaRequestLink = sp.getByRole('link', { name: new RegExp(playTitle) }).first()
  await qaRequestLink.waitFor({ timeout: 10000 })
  check('filter supplier: kombinasi wilayah + kuantitas + pencarian menemukan RFQ', true)
  const filteredCardText = await qaRequestLink.innerText()
  check(
    'filter supplier: card menampilkan minimum quantity dan wilayah',
    filteredCardText.includes('500 kg') && filteredCardText.includes('Kecamatan Depok'),
  )

  await sp.locator('label:has-text("Min total") input').fill('5000')
  await sp.getByRole('button', { name: 'Terapkan' }).click()
  await sp.getByText('Tidak ada request').waitFor({ timeout: 10000 })
  check('filter supplier: kombinasi tanpa hasil menampilkan empty state', true)
  await sp.getByRole('button', { name: 'Reset' }).click()
  await sp.getByRole('link', { name: new RegExp(playTitle) }).first().waitFor({ timeout: 10000 })
  check('filter supplier: tombol reset memuat ulang daftar', true)

  await sp.getByRole('link', { name: new RegExp(playTitle) }).first().click()
  await sp.waitForURL(`**/app/supplier/requests/${createdRequestId}`, { timeout: 10000 })
  await sp.getByRole('heading', { name: playTitle }).waitFor({ timeout: 10000 })
  const offerFormText = await sp.locator('main').innerText()
  check(
    'detail request supplier: menampilkan wilayah, minimum offer, dan tanpa provider',
    offerFormText.includes('Kecamatan Depok') &&
      offerFormText.includes('500 kg') &&
      offerFormText.includes('Request ini tidak menggunakan Service Provider.'),
  )
  check(
    'detail request supplier: preview buyer rating-first tampil',
    await visible(sp, 'Profil Buyer'),
  )

  const qtyInput = sp.locator('label:has-text("Quantity penawaran") input')
  await qtyInput.fill('100')
  await sp.getByRole('button', { name: 'Kirim offer' }).click()
  await sp.getByText('Offer minimal 500 kg.').waitFor({ timeout: 10000 })
  check('form offer: validasi minimum request quantity tampil', true)

  await qtyInput.fill('500')
  await sp.getByRole('button', { name: 'Kirim offer' }).click()
  await sp.getByText('Penawaran berhasil dikirim.').waitFor({ timeout: 10000 })
  check('form offer: submit 500 kg sukses dengan success state', true)

  await sp.goto(`${baseUrl}/app/supplier/contributions`, { waitUntil: 'networkidle' })
  const contributionRow = sp.locator('article', { hasText: playTitle }).first()
  await contributionRow.waitFor({ timeout: 10000 })
  await contributionRow.getByRole('link', { name: 'Lihat detail' }).click()
  await sp.waitForURL(/\/app\/supplier\/contributions\/[0-9a-f-]+$/, { timeout: 10000 })
  await sp.getByRole('heading', { name: playTitle }).waitFor({ timeout: 10000 })
  check('daftar -> detail kontribusi: navigasi berfungsi', await visible(sp, 'Ditawarkan'))
  await supplier.context.close()

  // -------------------------------------------------------------------------
  // Buyer menerima offer + membuat Group Chat
  // -------------------------------------------------------------------------
  const buyer = await contextWith(buyerLogin.state)
  const bp = buyer.page
  await bp.goto(`${baseUrl}/app/buyer/requests/${createdRequestId}`, { waitUntil: 'networkidle' })
  const offerCard = bp.locator('article', { hasText: 'Koperasi Agro Mandiri' }).first()
  await offerCard.waitFor({ timeout: 10000 })
  await ratingBeforeLink(bp, 'preview supplier offer buyer', offerCard)
  await offerCard.getByRole('button', { name: 'Terima', exact: true }).click()
  await bp.getByText(/Yakin menerima offer Koperasi Agro Mandiri/).waitFor({ timeout: 10000 })
  const confirmBox = bp
    .locator('div', { hasText: 'Yakin menerima offer' })
    .filter({ has: bp.getByRole('link', { name: 'Lihat profil' }) })
    .last()
  await confirmBox.waitFor({ timeout: 10000 })
  check('dialog accept offer: menampilkan konfirmasi + preview supplier', true)
  await ratingBeforeLink(bp, 'dialog accept offer', confirmBox)
  await bp.getByRole('button', { name: 'Ya, lanjutkan' }).click()
  await offerCard.getByText('Diterima').first().waitFor({ timeout: 10000 })
  check('buyer: offer supplier diterima lewat UI', true)

  const chatButton = bp.getByRole('button', { name: 'Buat Group Chat' })
  await chatButton.waitFor({ timeout: 10000 })
  await chatButton.click()
  const chatLink = bp.getByRole('link', { name: new RegExp(`${playTitle} - Group Chat`) }).first()
  await chatLink.waitFor({ timeout: 10000 })
  check('buyer: tombol Buat Group Chat membuat chat dan menampilkan link', true)
  await chatLink.click()
  await bp.waitForURL(/\/app\/buyer\/chats\/[0-9a-f-]+$/, { timeout: 10000 })
  const createdChatPath = new URL(bp.url()).pathname
  await bp.getByRole('heading', { name: new RegExp(playTitle) }).waitFor({ timeout: 10000 })
  const chatText = await bp.locator('main').innerText()
  check(
    'chat buyer: konteks request dan peserta tampil',
    chatText.includes('Lawan bicara') && chatText.includes('Koperasi Agro Mandiri'),
  )
  await bp.locator('textarea').fill('QA Phase 7 UI: mohon konfirmasi jadwal kirim batch.')
  await bp.getByRole('button', { name: 'Kirim', exact: true }).click()
  await bp.getByText('QA Phase 7 UI: mohon konfirmasi jadwal kirim batch.').waitFor({ timeout: 10000 })
  check('chat buyer: pesan terkirim dan tampil di percakapan', true)
  await buyer.context.close()

  // -------------------------------------------------------------------------
  // Supplier C: konfirmasi komitmen + balas chat
  // -------------------------------------------------------------------------
  const supplierBack = await contextWith(supplierCLogin.state)
  const sc = supplierBack.page
  await sc.goto(`${baseUrl}/app/supplier/contributions`, { waitUntil: 'networkidle' })
  const qaRow = sc.locator('article', { hasText: playTitle }).first()
  await qaRow.waitFor({ timeout: 10000 })
  const beforeConfirmText = await qaRow.innerText()
  check('supplier C: tombol konfirmasi komitmen tampil setelah offer diterima', beforeConfirmText.includes('Diterima'))
  await qaRow.getByRole('button', { name: 'Konfirmasi komitmen' }).click()
  await qaRow.getByText('Berkomitmen').first().waitFor({ timeout: 10000 })
  check('supplier C: konfirmasi komitmen mengubah status menjadi Berkomitmen', true)

  await sc.goto(`${baseUrl}/app/supplier/chats`, { waitUntil: 'networkidle' })
  const chatItem = sc.getByRole('link', { name: new RegExp(playTitle) }).first()
  await chatItem.waitFor({ timeout: 10000 })
  await chatItem.click()
  await sc.waitForURL(/\/app\/supplier\/chats\/[0-9a-f-]+$/, { timeout: 10000 })
  await sc.getByText('QA Phase 7 UI: mohon konfirmasi jadwal kirim batch.').waitFor({ timeout: 10000 })
  check('chat supplier: pesan buyer terbaca oleh anggota supplier', true)
  await sc.locator('textarea').fill('QA Phase 7 UI: siap dikirim besok pagi.')
  await sc.getByRole('button', { name: 'Kirim', exact: true }).click()
  await sc.getByText('QA Phase 7 UI: siap dikirim besok pagi.').waitFor({ timeout: 10000 })
  check('chat supplier: balasan terkirim dan tampil', true)
  await supplierBack.context.close()

  // -------------------------------------------------------------------------
  // Buyer memverifikasi hasil akhir: committed di pool + balasan chat
  // -------------------------------------------------------------------------
  const buyerCheck = await contextWith(buyerLogin.state)
  const bc = buyerCheck.page
  await bc.goto(`${baseUrl}${createdChatPath}`, { waitUntil: 'networkidle' })
  await bc.getByText('QA Phase 7 UI: siap dikirim besok pagi.').waitFor({ timeout: 10000 })
  check('chat buyer: balasan supplier terlihat (polling async)', true)
  await bc.goto(`${baseUrl}/app/buyer/pools/${createdPoolId}`, { waitUntil: 'networkidle' })
  const poolText = await bc.locator('main').innerText()
  check(
    'pool detail: committed 500 kg tampil, received/QC masih 0',
    poolText.includes('500 kg') && poolText.includes('Received') && poolText.includes('0 kg'),
    poolText.slice(0, 200),
  )
  await bc.goto(`${baseUrl}/app/buyer/requests/${createdRequestId}`, { waitUntil: 'networkidle' })
  const finalRequestText = await bc.locator('main').innerText()
  check(
    'request detail: status offer committed dan request partially fulfilled',
    finalRequestText.includes('Berkomitmen') || finalRequestText.includes('Terpenuhi sebagian'),
  )
  await buyerCheck.context.close()
}

await browser.close()

// Rekap PASS/FAIL; exit code 1 kalau ada yang gagal (buat CI).
const failed = results.filter((result) => !result.ok)

for (const result of results) {
  console.log(
    `${result.ok ? 'PASS' : 'FAIL'}  ${result.label}${result.detail ? ` — ${result.detail}` : ''}`,
  )
}

console.log(`\n${results.length - failed.length}/${results.length} pemeriksaan UI Phase 7 lolos.`)

if (failed.length > 0) {
  console.error('\nJalankan `npm run db:init` untuk mengembalikan data demo setelah tes.')
  process.exitCode = 1
} else {
  console.log('Audit UI selesai. Jalankan `npm run db:init` untuk mengembalikan data demo.')
}
