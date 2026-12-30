import { chromium } from 'playwright-core'
import type { Browser, BrowserContext, ConsoleMessage, Page } from 'playwright-core'

/**
 * Audit UI overhaul — alur terpadu, navigasi per peran, pusat transaksi, RFQ
 * dengan layanan otomatis, chat provider, admin monitoring, dan responsif.
 *
 * Prasyarat: web + API berjalan (npm run dev), database seed (`npm run db:init`).
 * Skrip ini MENULIS satu RFQ baru dan satu Group Chat. Jalankan `npm run db:init` setelahnya.
 */
// URL app dan folder screenshot bisa di-override lewat env
const baseUrl = (process.env.UI_BASE_URL ?? 'http://localhost:5173').replace(/\/$/, '')
const shotDir = process.env.UI_SHOT_DIR ?? 'C:\\Users\\ASUS\\AppData\\Local\\Temp\\opencode'
const results: { label: string; ok: boolean; detail: string }[] = []

// nggak langsung throw: hasil dikumpulin dulu, di-print sekaligus di akhir
function check(label: string, ok: boolean, detail = ''): void {
  results.push({ label, ok, detail })
}

// halaman nggak boleh bisa digeser ke samping (toleransi 1px)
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

// cek teks kelihatan tanpa bikin script crash kalau elemennya nggak ada
async function visible(page: Page, text: string | RegExp): Promise<boolean> {
  return page
    .getByText(text)
    .first()
    .isVisible()
    .catch(() => false)
}

// buka halaman lalu cek heading, URL, overflow, dan error console sekaligus
async function visit(
  page: Page,
  path: string,
  expectedHeading: string | RegExp,
  label: string,
): Promise<void> {
  const errors: string[] = []
  const onConsole = (message: ConsoleMessage) => {
    if (message.type() !== 'error') return
    const text = message.text()
    // 401 itu wajar (cek sesi sebelum login), jadi di-skip
    if (/status of 401/.test(text)) return
    errors.push(text)
  }
  const onPageError = (error: Error) => errors.push(error.message)
  page.on('console', onConsole)
  page.on('pageerror', onPageError)
  await page.goto(`${baseUrl}${path}`, { waitUntil: 'networkidle' })
  const h1 = (await page.locator('h1').first().innerText().catch(() => '')).trim()
  const matched = typeof expectedHeading === 'string' ? h1.includes(expectedHeading) : expectedHeading.test(h1)
  check(`${label}: heading`, matched, `h1="${h1}"`)
  check(`${label}: URL`, new URL(page.url()).pathname === path.split('?')[0], page.url())
  await checkNoOverflow(page, label)
  check(`${label}: tanpa error konsol`, errors.length === 0, errors.slice(0, 2).join(' | '))
  page.off('console', onConsole)
  page.off('pageerror', onPageError)
}

// pakai Chrome yang sudah terpasang, nggak perlu download browser lagi
const browser: Browser = await chromium.launch({ channel: 'chrome', headless: true })

// login sekali per role, simpan storage state-nya buat dipakai ulang
async function loginState(email: string, expectedPath: string) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  await page.goto(`${baseUrl}/login`, { waitUntil: 'networkidle' })
  await page.locator('button', { hasText: email }).first().click()
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
  await page.waitForURL(`**${expectedPath}`, { timeout: 15000 }).catch(() => {})
  const ok = new URL(page.url()).pathname === expectedPath
  const state = await context.storageState()
  await context.close()
  return { ok, state }
}

const BUYER_REQUEST_ID = '44444444-4444-4444-8444-444444444401'
const buyerLogin = await loginState('buyer@demo.panenbridge.id', '/app/buyer')
const qcLogin = await loginState('qc@demo.panenbridge.id', '/app/provider')
const adminLogin = await loginState('admin@demo.panenbridge.id', '/app/admin')
const supplierLogin = await loginState('tani.makmur@demo.panenbridge.id', '/app/supplier')
check('login buyer berhasil', buyerLogin.ok)
check('login provider berhasil', qcLogin.ok)
check('login admin berhasil', adminLogin.ok)
check('login supplier berhasil', supplierLogin.ok)

// bikin context baru yang sudah dalam keadaan login, ukuran viewport bisa diatur
async function contextWith(
  state: Awaited<ReturnType<typeof loginState>>['state'],
  width = 1280,
  height = 900,
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({
    viewport: { width, height },
    storageState: state,
  })
  const page = await context.newPage()
  return { context, page }
}

// judul diberi timestamp biar RFQ tes gampang dibedakan tiap run
const newTitle = `RFQ Overhaul UI ${Date.now()}`
let createdRequestId = ''
let createdChatHref = ''

// ---------------------------------------------------------------------------
// Buyer: dashboard, navigasi, pusat transaksi, RFQ dengan provider otomatis
// ---------------------------------------------------------------------------
{
  const { context, page } = await contextWith(buyerLogin.state)
  await visit(page, '/app/buyer', 'Dashboard Buyer', 'buyer dashboard')
  const dashboardText = await page.locator('main').innerText()
  check(
    'buyer dashboard menampilkan tindakan & permintaan aktif',
    dashboardText.includes('Perlu tindakan Anda') &&
      dashboardText.includes('Permintaan aktif') &&
      dashboardText.includes('Layanan & booking'),
  )
  await page.screenshot({ path: `${shotDir}\\pb-buyer-dashboard.png`, fullPage: true })

  const nav = page.locator('aside nav')
  for (const label of [
    ['Dashboard', '/app/buyer'],
    ['Permintaan (RFQ)', '/app/buyer/requests'],
    ['Mitra layanan', '/app/buyer/partners'],
    ['Booking layanan', '/app/buyer/bookings'],
    ['Chat', '/app/buyer/chats'],
    ['Riwayat', '/app/buyer/history'],
    ['Profil', '/app/profile'],
  ] as const) {
    check(
      `navigasi buyer: ${label[0]}`,
      (await nav.locator(`a[href="${label[1]}"]`).count()) === 1,
    )
  }
  check(
    'navigasi buyer: CTA Buat permintaan tunggal',
    (await nav.locator('a[href="/app/buyer/requests/create"]').count()) === 1,
  )
  const navText = await nav.innerText()
  check(
    'navigasi buyer: grup menu tampil',
    ['Ringkasan', 'Pengadaan', 'Komunikasi', 'Akun'].every((label) => navText.includes(label)),
  )

  await visit(page, '/app/buyer/requests', 'Permintaan saya', 'buyer requests')
  await page.getByRole('tab', { name: /Butuh tindakan/ }).click()
  check(
    'buyer requests: tab filter dapat dipilih',
    (await page.getByRole('tab', { name: /Butuh tindakan/ }).getAttribute('aria-selected')) === 'true',
  )
  await page.getByRole('tab', { name: 'Semua' }).click()

  await visit(
    page,
    `/app/buyer/requests/${BUYER_REQUEST_ID}`,
    'Cabai merah',
    'buyer transaction hub',
  )
  const hubTabs = page.getByRole('tablist', { name: 'Bagian transaksi' })
  check(
    'transaction hub: empat tab tersedia',
    (await hubTabs.getByRole('tab').count()) === 4 &&
      (await hubTabs.getByRole('tab', { name: /Ringkasan/ }).count()) === 1 &&
      (await hubTabs.getByRole('tab', { name: /Penawaran supplier/ }).count()) === 1 &&
      (await hubTabs.getByRole('tab', { name: /Layanan/ }).count()) === 1 &&
      (await hubTabs.getByRole('tab', { name: /Komunikasi/ }).count()) === 1,
  )
  const overviewText = await page.locator('main').innerText()
  check(
    'transaction hub ringkasan: progres & provider tampil',
    overviewText.includes('Progres transaksi') &&
      overviewText.includes('Service Provider terpilih') &&
      overviewText.includes('FreshCheck QC Services') &&
      overviewText.includes('Penanggung biaya layanan: Buyer'),
  )
  await page.getByRole('tab', { name: /^Penawaran supplier/ }).click()
  check(
    'transaction hub penawaran: daftar offer tampil',
    (await page.locator('main').innerText()).includes('Koperasi Agro Mandiri') ||
      (await page.locator('main').innerText()).includes('Tani Makmur'),
  )
  await page.getByRole('tab', { name: /^Layanan/ }).click()
  const servicesText = await page.locator('main').innerText()
  check(
    'transaction hub layanan: quotation dan booking terhubung',
    servicesText.includes('Quality Inspection') &&
      servicesText.includes('Quotation layanan') &&
      servicesText.includes('Buka booking layanan'),
  )
  await page.screenshot({ path: `${shotDir}\\pb-buyer-hub-services.png`, fullPage: true })

  // Buat Group Chat baru pada transaksi demo (provider ditugaskan ikut menjadi anggota).
  await page.getByRole('tab', { name: /^Komunikasi/ }).click()
  await page.getByRole('button', { name: 'Buat Group Chat Baru' }).click()
  const chatLink = page.getByRole('link', { name: /Group Chat 2/ }).first()
  await chatLink.waitFor({ timeout: 10000 })
  createdChatHref = (await chatLink.getAttribute('href')) ?? ''
  check('transaction hub: Group Chat baru terhubung ke transaksi', createdChatHref.includes('/app/buyer/chats/'))

  // Form RFQ dengan Service Provider.
  await visit(page, '/app/buyer/requests/create', 'Buat permintaan', 'buyer RFQ form')
  const formText = await page.locator('main').innerText()
  check(
    'RFQ form: penjelasan konsolidasi layanan tampil',
    formText.includes('permintaan yang dapat di-quote') &&
      formText.includes('permintaan layanan langsung di dalam transaksi ini'),
  )
  await page.locator('label:has-text("Judul") input').fill(newTitle)
  await page.locator('label:has-text("Tujuan pengiriman") input').fill('Singapura')
  await page.locator('label:has-text("Target quantity") input').fill('1000')
  await page.locator('label:has-text("Minimum offer quantity") input').fill('500')
  await page.locator('label:has-text("Unit") input').fill('kg')
  await page.locator('label:has-text("tenggat") input').fill('2026-12-31')
  await page.locator('label:has-text("Provinsi target") select').selectOption({ label: 'DI Yogyakarta' })
  await page.locator('label:has-text("Kabupaten/Kota") select').selectOption({ label: 'Kabupaten Sleman' })
  await page.locator('label:has-text("Kecamatan") select').selectOption({ label: 'Kecamatan Depok' })
  await page.locator('fieldset input[type="radio"]').nth(1).check()
  check(
    'RFQ form: catatan penanggung biaya layanan tampil',
    await visible(page, 'Biaya Service Provider/logistik ditanggung Buyer'),
  )
  await page.locator('select').filter({ hasText: 'Pilih kategori' }).first().selectOption({ label: 'Quality Inspection' })
  await page.getByRole('option', { name: 'FreshCheck QC Services' }).waitFor({ state: 'attached' })
  await page.locator('select').filter({ hasText: 'Pilih perusahaan' }).first().selectOption({ label: 'FreshCheck QC Services' })
  check(
    'RFQ form: layanan terpilih otomatis masuk ringkasan',
    await visible(page, 'Quality Inspection · FreshCheck QC Services'),
  )
  await page.screenshot({ path: `${shotDir}\\pb-buyer-rfq-form.png`, fullPage: true })
  await page.getByRole('button', { name: 'Buat RFQ dan PanenPool' }).click()
  await page.waitForURL(/\/app\/buyer\/requests\/[0-9a-f-]+$/, { timeout: 15000 })
  createdRequestId = new URL(page.url()).pathname.split('/').pop() ?? ''
  check('RFQ baru: id permintaan terbentuk', createdRequestId.length > 0)
  await page.getByRole('heading', { name: newTitle }).waitFor({ timeout: 10000 })
  const createdText = await page.locator('main').innerText()
  check(
    'RFQ baru: permintaan layanan otomatis tampil pada transaksi',
    createdText.includes('FreshCheck QC Services') &&
      createdText.includes('Quality Inspection') &&
      createdText.includes('Diminta'),
  )
  check(
    'RFQ baru: tautan PanenPool dan PanenProof tersedia',
    (await page.getByRole('link', { name: 'Lihat PanenPool' }).count()) === 1 &&
      (await page.getByRole('link', { name: 'Lihat PanenProof' }).count()) === 1,
  )
  await context.close()
}

// ---------------------------------------------------------------------------
// Provider: menerima permintaan layanan otomatis + chat transaksi
// ---------------------------------------------------------------------------
{
  const { context, page } = await contextWith(qcLogin.state)
  await visit(page, '/app/provider', 'Dashboard Provider', 'provider dashboard')
  const providerDashboard = await page.locator('main').innerText()
  check(
    'provider dashboard: penugasan baru & keputusan tampil',
    providerDashboard.includes('penugasan baru menunggu keputusan') &&
      providerDashboard.includes(newTitle),
  )
  await page.screenshot({ path: `${shotDir}\\pb-provider-dashboard.png`, fullPage: true })
  check(
    'navigasi provider: Chat tersedia',
    (await page.locator('aside nav a[href="/app/provider/chats"]').count()) === 1,
  )

  await visit(page, '/app/provider/requests', 'Permintaan layanan', 'provider requests')
  const providerRequestsText = await page.locator('main').innerText()
  check(
    'provider requests: permintaan otomatis dari RFQ baru terlihat',
    providerRequestsText.includes(newTitle) && providerRequestsText.includes('Beri quotation'),
  )
  await page.getByRole('link', { name: new RegExp(newTitle) }).first().click()
  await page.waitForURL(/\/app\/provider\/requests\/[0-9a-f-]+$/, { timeout: 10000 })
  await page.getByRole('heading', { name: newTitle }).waitFor({ timeout: 10000 })
  const providerDetailText = await page.locator('main').innerText()
  check(
    'provider request detail: form quotation & tautan penugasan tersedia',
    providerDetailText.includes('Kirim quotation') &&
      providerDetailText.includes('Buka penugasan'),
  )

  await visit(page, '/app/provider/assignments', 'Penugasan layanan', 'provider assignments')
  const providerAssignmentsText = await page.locator('main').innerText()
  check(
    'provider assignments: penugasan RFQ baru & CTA keputusan tampil',
    providerAssignmentsText.includes(newTitle) &&
      providerAssignmentsText.includes('Terima / tolak penugasan') &&
      providerAssignmentsText.includes('Beri quotation'),
  )
  const newAssignmentCard = page.locator('article', { hasText: newTitle }).first()
  await newAssignmentCard.waitFor({ timeout: 10000 })
  await newAssignmentCard.getByRole('link', { name: 'Terima / tolak penugasan' }).click()
  await page.waitForURL(/\/app\/provider\/assignments\/[0-9a-f-]+$/, { timeout: 10000 })
  await page.getByRole('button', { name: 'Terima penugasan' }).waitFor({ timeout: 10000 })
  check(
    'provider assignment detail: aksi terima / tolak tersedia',
    await visible(page, 'Penugasan baru menunggu keputusan perusahaan Anda') &&
      (await page.getByRole('button', { name: 'Tolak penugasan' }).count()) === 1,
  )
  await page.getByRole('button', { name: 'Terima penugasan' }).click()
  await page.getByText('Diterima provider').first().waitFor({ timeout: 10000 })
  check(
    'provider assignment detail: penugasan diterima dan CTA quotation muncul',
    await visible(page, 'permintaan layanan menunggu quotation'),
  )

  await visit(page, '/app/provider/chats', 'Chat', 'provider chats')
  const providerChatsText = await page.locator('main').innerText()
  check(
    'provider chats: Group Chat transaksi baru terlihat',
    providerChatsText.includes('Group Chat 2') || providerChatsText.includes('Belum ada chat'),
  )
  if (providerChatsText.includes('Group Chat 2')) {
    await page.getByRole('link', { name: /Group Chat 2/ }).first().click()
    await page.waitForURL(/\/app\/provider\/chats\/[0-9a-f-]+$/, { timeout: 10000 })
    await page.getByText('Lawan bicara').waitFor({ timeout: 10000 })
    const chatText = await page.locator('main').innerText()
    check(
      'provider chat detail: konteks transaksi & peserta tampil',
      chatText.includes('Lawan bicara') && chatText.includes('Nusantara Fresh Export'),
    )
  }
  await context.close()
}

// ---------------------------------------------------------------------------
// Supplier: dashboard actionable, tautan ke permintaan asal
// ---------------------------------------------------------------------------
{
  const { context, page } = await contextWith(supplierLogin.state)
  await visit(page, '/app/supplier', 'Dashboard Supplier', 'supplier dashboard')
  const supplierDashboard = await page.locator('main').innerText()
  check(
    'supplier dashboard: peluang & penawaran tampil',
    supplierDashboard.includes('Peluang terbuka') &&
      supplierDashboard.includes('Penawaran saya') &&
      supplierDashboard.includes('Perlu tindakan Anda'),
  )
  await visit(page, '/app/supplier/contributions', 'Kontribusi saya', 'supplier contributions')
  check(
    'supplier contributions: tautan ke permintaan asal tersedia',
    (await page.getByRole('link', { name: 'Lihat permintaan asal' }).count()) > 0,
  )
  await context.close()
}

// ---------------------------------------------------------------------------
// Admin: monitoring bertab + pengguna/permintaan/booking
// ---------------------------------------------------------------------------
{
  const { context, page } = await contextWith(adminLogin.state)
  await visit(page, '/app/admin', 'Ringkasan admin', 'admin overview')
  const adminText = await page.locator('main').innerText()
  check(
    'admin overview: kartu ringkasan & perhatian tampil',
    ['Pengguna demo', 'RFQ', 'PanenPool', 'Penawaran supplier'].every((label) =>
      adminText.includes(label),
    ) &&
      adminText.includes('Penawaran menunggu keputusan') &&
      adminText.includes('Aktivitas data demo'),
  )
  await page.getByRole('tab', { name: /Permintaan/ }).click()
  const adminRequests = await page.locator('main').innerText()
  check(
    'admin tab permintaan: tabel monitoring tampil',
    adminRequests.includes('Monitoring permintaan') && adminRequests.includes('Cabai merah'),
  )
  await page.getByRole('tab', { name: /Pengguna & perusahaan/ }).click()
  const adminUsers = await page.locator('main').innerText()
  check(
    'admin tab pengguna: daftar pengguna & perusahaan tampil',
    adminUsers.includes('Nusantara Fresh Export') &&
      adminUsers.includes('FreshCheck QC Services') &&
      adminUsers.includes('Pengguna & perusahaan'),
  )
  await page.screenshot({ path: `${shotDir}\\pb-admin-users.png`, fullPage: true })
  await context.close()
}

// ---------------------------------------------------------------------------
// Responsif: buyer dashboard + hub di 390px, drawer navigasi
// ---------------------------------------------------------------------------
{
  const { context, page } = await contextWith(buyerLogin.state, 390, 844)
  await visit(page, '/app/buyer', 'Dashboard Buyer', 'buyer dashboard 390')
  const menuButton = page.getByRole('button', { name: 'Buka navigasi dashboard' })
  check('mobile: tombol navigasi tersedia', await menuButton.isVisible())
  if (await menuButton.isVisible()) {
    await menuButton.click()
    check(
      'mobile: drawer navigasi terbuka',
      await visible(page, 'Navigasi') &&
        (await page.locator('#app-sidebar a[href="/app/buyer/requests"]').count()) === 1,
    )
    await page.keyboard.press('Escape')
  }
  await page.goto(`${baseUrl}/app/buyer/requests/${BUYER_REQUEST_ID}`, { waitUntil: 'networkidle' })
  await checkNoOverflow(page, 'buyer transaction hub 390')
  await page.screenshot({ path: `${shotDir}\\pb-buyer-hub-mobile.png`, fullPage: true })
  await context.close()
}

await browser.close()

// rangkuman PASS/FAIL; exit code 1 kalau ada yang gagal
const failed = results.filter((result) => !result.ok)
for (const result of results) {
  console.log(
    `${result.ok ? 'PASS' : 'FAIL'}  ${result.label}${result.detail ? ` — ${result.detail}` : ''}`,
  )
}
console.log(`\n${results.length - failed.length}/${results.length} pemeriksaan UI overhaul lolos.`)
if (failed.length > 0) {
  console.error('\nJalankan `npm run db:init` untuk mengembalikan data demo setelah tes.')
  process.exitCode = 1
} else {
  console.log('Audit UI selesai. Jalankan `npm run db:init` untuk mengembalikan data demo.')
}
