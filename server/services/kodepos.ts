/** Cari wilayah dari kode pos (kodepos.vercel.app), lalu cocokkan ke kode wilayah.id. */
import { listWilayah, WilayahUnavailableError, type Wilayah } from './wilayah.js'

export interface PostalMatch {
  provinceCode: string
  regencyCode: string
  districtCode: string
  /** null = nama desa dari sumber kode pos tidak ada di wilayah.id */
  villageCode: string | null
}

interface PostalRow {
  code: number | string
  village: string
  district: string
  regency: string
  province: string
}

/** Kedua sumber beda gaya tulis: "Bandung" vs "Kabupaten Bandung", spasi, tanda baca. */
const normalize = (name: string) =>
  name
    .toLowerCase()
    .replace(/\b(kabupaten|kota|administrasi|adm)\b/g, '')
    .replace(/[^a-z0-9]/g, '')

const sameName = (rows: Wilayah[], name: string) => rows.filter((row) => normalize(row.name) === normalize(name))

async function fetchRows(postalCode: string): Promise<PostalRow[]> {
  try {
    const response = await fetch(`https://kodepos.vercel.app/search?q=${postalCode}`, {
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const body = (await response.json()) as { data?: unknown }
    if (!Array.isArray(body.data)) throw new Error('Bentuk respons tidak dikenal')
    return (body.data as PostalRow[]).filter((row) => String(row?.code) === postalCode)
  } catch (error) {
    console.error('[kodepos]', postalCode, error)
    throw new WilayahUnavailableError('Pencarian kode pos sedang tidak dapat digunakan.')
  }
}

/** Satu nama kabupaten bisa berarti Kabupaten dan Kota, jadi kecamatan dan desa yang menentukan. */
async function match(row: PostalRow): Promise<PostalMatch[]> {
  const [province] = sameName(await listWilayah('provinces'), row.province)
  if (!province) return []
  const found: PostalMatch[] = []
  for (const regency of sameName(await listWilayah('regencies', province.code), row.regency)) {
    for (const district of sameName(await listWilayah('districts', regency.code), row.district)) {
      const [village] = sameName(await listWilayah('villages', district.code), row.village)
      found.push({
        provinceCode: province.code,
        regencyCode: regency.code,
        districtCode: district.code,
        villageCode: village?.code ?? null,
      })
    }
  }
  // Kalau desanya ketemu, buang kandidat yang cuma cocok nama kecamatannya.
  const exact = found.filter((item) => item.villageCode)
  return exact.length ? exact : found
}

export async function findByPostalCode(postalCode: string): Promise<PostalMatch[]> {
  const matches: PostalMatch[] = []
  for (const row of await fetchRows(postalCode)) matches.push(...(await match(row)))
  return matches
}
