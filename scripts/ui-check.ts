import { chromium } from 'playwright-core'
import type { Page } from 'playwright-core'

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

const browser = await chromium.launch({ channel: 'chrome', headless: true })

const viewports = [
  { name: 'mobile 390', width: 390, height: 844 },
  { name: 'tablet 768', width: 768, height: 1024 },
  { name: 'desktop 1280', width: 1280, height: 900 },
]

for (const viewport of viewports) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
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
    (await page.locator('h1').innerText()).includes('Gabungkan pasokan'),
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
  await checkNoOverflow(page, `${viewport.name} login`)

  await page.getByRole('button', { name: /Nusantara Fresh Export/ }).click()
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
  await page.waitForURL('**/app/buyer', { timeout: 10000 }).catch(() => {})
  check(
    `${viewport.name}: login buyer diarahkan ke /app/buyer`,
    new URL(page.url()).pathname === '/app/buyer',
    page.url(),
  )
  await checkNoOverflow(page, `${viewport.name} dashboard`)

  if (viewport.width >= 1024) {
    check(`${viewport.name}: sidebar dashboard terlihat`, await page.locator('aside').first().isVisible())
  } else {
    check(
      `${viewport.name}: tombol navigasi mobile tersedia`,
      await page.getByRole('button', { name: 'Buka navigasi dashboard' }).isVisible(),
    )
  }

  await page.goto(`${baseUrl}/app/supplier`, { waitUntil: 'networkidle' })
  check(
    `${viewport.name}: role salah diarahkan ke /403`,
    new URL(page.url()).pathname === '/403',
    page.url(),
  )

  await page.goto(`${baseUrl}/app/buyer`, { waitUntil: 'networkidle' })
  if (viewport.width >= 1024) {
    await page.getByRole('button', { name: 'Keluar' }).first().click()
  } else {
    await page.getByRole('button', { name: 'Buka navigasi dashboard' }).click()
    await page.getByRole('button', { name: 'Keluar' }).first().click()
  }
  await page.waitForURL(`${baseUrl}/`, { timeout: 8000 }).catch(() => {})
  check(
    `${viewport.name}: logout kembali ke beranda`,
    new URL(page.url()).pathname === '/',
    page.url(),
  )

  await page.goto(`${baseUrl}/app/buyer`, { waitUntil: 'networkidle' })
  check(
    `${viewport.name}: route terproteksi setelah logout diarahkan ke /login`,
    new URL(page.url()).pathname === '/login',
    page.url(),
  )

  check(
    `${viewport.name}: tanpa error konsol`,
    consoleErrors.length === 0,
    consoleErrors.slice(0, 2).join(' | '),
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
