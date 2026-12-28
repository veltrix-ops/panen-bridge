import { chromium } from 'playwright-core'
import type { Browser, Page } from 'playwright-core'

const baseUrl = process.env.UI_BASE_URL ?? 'http://localhost:5173'
const results: { label: string; ok: boolean; detail: string }[] = []

function check(label: string, ok: boolean, detail = ''): void {
  results.push({ label, ok, detail })
}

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

async function checkRatingFirst(page: Page, label: string): Promise<void> {
  try {
    const ratingBox = await page
      .getByText(/rating pengguna/i)
      .first()
      .boundingBox({ timeout: 5000 })
    const detailBox = await page
      .getByText(/^kontak$/i)
      .first()
      .boundingBox({ timeout: 5000 })
    check(
      `${label}: rating tampil sebelum detail profil`,
      Boolean(ratingBox && detailBox && ratingBox.y < detailBox.y),
      `ratingY=${ratingBox?.y ?? '-'} detailY=${detailBox?.y ?? '-'}`,
    )
  } catch {
    check(`${label}: rating tampil sebelum detail profil`, false, 'elemen rating/detail tidak ditemukan')
  }
}

const browser: Browser = await chromium.launch({ channel: 'chrome', headless: true })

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

const buyerLogin = await loginState('Nusantara Fresh Export', '/app/buyer')
check('login buyer diarahkan ke /app/buyer', buyerLogin.ok, buyerLogin.path)
const supplierLogin = await loginState('Kelompok Tani Sejahtera', '/app/supplier')
check('login supplier diarahkan ke /app/supplier', supplierLogin.ok, supplierLogin.path)
const providerLogin = await loginState('FreshCheck QC Services', '/app/provider')
check('login provider diarahkan ke /app/provider', providerLogin.ok, providerLogin.path)

const viewports = [
  { name: 'mobile 360', width: 360, height: 800 },
  { name: 'mobile 390', width: 390, height: 844 },
  { name: 'tablet 768', width: 768, height: 1024 },
  { name: 'desktop 1280', width: 1280, height: 900 },
  { name: 'desktop 1440', width: 1440, height: 900 },
]

const supplierCProfileId = '11111111-1111-4111-8111-111111111104'
const mainRequestId = '44444444-4444-4444-8444-444444444401'

for (const viewport of viewports) {
  const guestContext = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
  })
  const guestPage = await guestContext.newPage()
  await guestPage.goto(`${baseUrl}/login`, { waitUntil: 'networkidle' })
  await checkNoOverflow(guestPage, `${viewport.name} login`)
  await guestContext.close()

  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    storageState: buyerLogin.state,
  })
  const page = await context.newPage()
  const consoleErrors: string[] = []

  page.on('console', (message) => {
    if (message.type() !== 'error') return
    const text = message.text()
    if (/status of 401/.test(text)) return
    consoleErrors.push(text)
  })
  page.on('pageerror', (error) => consoleErrors.push(error.message))

  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' })
  check(
    `${viewport.name}: hero landing tampil`,
    (await page.locator('h1').innerText()).includes('Menjembatani Panen Lokal'),
  )
  await checkNoOverflow(page, `${viewport.name} landing`)

  if (viewport.width < 1024) {
    await page.getByRole('button', { name: 'Buka menu' }).click()
  }
  check(
    `${viewport.name}: tautan Masuk demo terlihat`,
    await page.getByRole('link', { name: 'Masuk demo' }).first().isVisible(),
  )

  await page.goto(`${baseUrl}/login`, { waitUntil: 'networkidle' })
  check(
    `${viewport.name}: sesi buyer diarahkan dari /login ke /app/buyer`,
    new URL(page.url()).pathname === '/app/buyer',
    page.url(),
  )

  await page.goto(`${baseUrl}/app/buyer`, { waitUntil: 'networkidle' })
  await checkNoOverflow(page, `${viewport.name} dashboard`)

  if (viewport.width >= 1024) {
    check(`${viewport.name}: sidebar dashboard terlihat`, await page.locator('aside').first().isVisible())
  } else {
    check(
      `${viewport.name}: tombol navigasi mobile tersedia`,
      await page.getByRole('button', { name: 'Buka navigasi dashboard' }).isVisible(),
    )
  }

  await page.goto(`${baseUrl}/app/buyer/history`, { waitUntil: 'networkidle' })
  check(
    `${viewport.name}: halaman riwayat buyer tampil`,
    await page.getByRole('heading', { name: 'Riwayat Pembeli' }).isVisible(),
  )
  check(
    `${viewport.name}: badge Dibatalkan tampil di riwayat`,
    await page.locator('main span', { hasText: 'Dibatalkan' }).first().isVisible(),
  )
  await checkNoOverflow(page, `${viewport.name} riwayat buyer`)

  await page.goto(`${baseUrl}/app/profile/${supplierCProfileId}`, { waitUntil: 'networkidle' })
  check(
    `${viewport.name}: empty rating profil tampil`,
    await page.getByText('Belum ada rating').first().isVisible(),
  )
  await checkRatingFirst(page, `${viewport.name} profil`)
  await checkNoOverflow(page, `${viewport.name} profil`)

  await page.goto(`${baseUrl}/app/buyer/partners`, { waitUntil: 'networkidle' })
  check(
    `${viewport.name}: preview provider menampilkan link profil`,
    await page.getByRole('link', { name: 'Lihat profil' }).first().isVisible(),
  )
  await checkNoOverflow(page, `${viewport.name} direktori provider`)

  await page.goto(`${baseUrl}/app/buyer/requests/${mainRequestId}`, { waitUntil: 'networkidle' })
  await page.getByRole('tab', { name: /Penawaran supplier/ }).click()
  check(
    `${viewport.name}: preview supplier di offer menampilkan link profil`,
    await page.getByRole('link', { name: 'Lihat profil' }).first().isVisible(),
  )
  await checkNoOverflow(page, `${viewport.name} detail permintaan`)

  await page.goto(`${baseUrl}/app/supplier`, { waitUntil: 'networkidle' })
  check(
    `${viewport.name}: role salah diarahkan ke /403`,
    new URL(page.url()).pathname === '/403',
    page.url(),
  )

  check(
    `${viewport.name}: tanpa error konsol`,
    consoleErrors.length === 0,
    consoleErrors.slice(0, 2).join(' | '),
  )

  await context.close()
}

{
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    storageState: supplierLogin.state,
  })
  const page = await context.newPage()

  await page.goto(`${baseUrl}/app/supplier/history`, { waitUntil: 'networkidle' })
  check(
    'supplier: halaman riwayat tampil',
    await page.getByRole('heading', { name: 'Riwayat Pemasok' }).isVisible(),
  )
  check(
    'supplier: tugas rating opsional tampil',
    await page.getByText('Tugas rating opsional').first().isVisible(),
  )
  await checkNoOverflow(page, 'supplier riwayat')

  await page.goto(`${baseUrl}/app/supplier/requests/${mainRequestId}`, { waitUntil: 'networkidle' })
  check(
    'supplier: preview buyer tampil di detail request',
    await page.getByText(/profil buyer/i).first().isVisible(),
  )
  check(
    'supplier: preview buyer rating-first + link profil',
    await page.getByRole('link', { name: 'Lihat profil' }).first().isVisible(),
  )
  await checkNoOverflow(page, 'supplier detail request')

  await page.goto(`${baseUrl}/app/profile`, { waitUntil: 'networkidle' })
  check(
    'supplier: profil sendiri tampil',
    await page.getByText('Profil saya', { exact: true }).isVisible(),
  )
  await checkRatingFirst(page, 'supplier profil')
  await checkNoOverflow(page, 'supplier profil')

  await context.close()
}

{
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    storageState: providerLogin.state,
  })
  const page = await context.newPage()

  await page.goto(`${baseUrl}/app/provider/history`, { waitUntil: 'networkidle' })
  check(
    'provider: halaman riwayat tampil',
    await page.getByRole('heading', { name: 'Riwayat Mitra Layanan' }).isVisible(),
  )
  check(
    'provider: riwayat menampilkan rating diterima tanpa aksi menilai buyer',
    (await page.getByText(/rating diterima/i).first().isVisible()) &&
      (await page.getByRole('button', { name: /nilai/i }).count()) === 0,
  )
  await checkNoOverflow(page, 'provider riwayat')

  await page.goto(`${baseUrl}/app/profile`, { waitUntil: 'networkidle' })
  check(
    'provider: profil sendiri tampil',
    await page.getByText('Profil saya', { exact: true }).isVisible(),
  )
  await checkRatingFirst(page, 'provider profil')
  await checkNoOverflow(page, 'provider profil')

  await context.close()
}

{
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    storageState: buyerLogin.state,
  })
  const page = await context.newPage()

  await page.goto(`${baseUrl}/app/buyer`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Keluar' }).first().click()
  await page.waitForURL(`${baseUrl}/`, { timeout: 8000 }).catch(() => {})
  check('logout kembali ke beranda', new URL(page.url()).pathname === '/', page.url())

  await page.goto(`${baseUrl}/app/buyer`, { waitUntil: 'networkidle' })
  check(
    'route terproteksi setelah logout diarahkan ke /login',
    new URL(page.url()).pathname === '/login',
    page.url(),
  )

  await context.close()
}

await browser.close()

const failed = results.filter((result) => !result.ok)

for (const result of results) {
  console.log(`${result.ok ? 'PASS' : 'FAIL'}  ${result.label}${result.detail ? ` — ${result.detail}` : ''}`)
}

console.log(`\n${results.length - failed.length}/${results.length} pemeriksaan UI lolos.`)

if (failed.length > 0) {
  process.exitCode = 1
}
