/** Resolve wilayah pemasok ke tabel regions lokal (dibuat on-demand dari wilayah.id). */
import { and, eq } from 'drizzle-orm'
import { db } from '../db/client.js'
import { regions } from '../db/schema.js'
import { listWilayah, PARENT_PATTERN, type Wilayah } from './wilayah.js'

/** level wilayah yang dipakai pemasok, sampai kecamatan */
type Level = 'province' | 'regency' | 'district'
export interface RegionRef {
  code: string
  name: string
}

/** samakan nama biar "Kecamatan X" dan "X" dianggap sama */
const normalize = (name: string) => name.toLowerCase().replace(/^kecamatan\s+/, '').trim()

/** query anak wilayah di tabel lokal */
const children = (level: Level, parent: string | null) =>
  db
    .select({ code: regions.code, name: regions.name })
    .from(regions)
    .where(
      parent
        ? and(eq(regions.level, level), eq(regions.parentCode, parent))
        : eq(regions.level, level),
    )

/** Pakai baris yang sudah ada agar filter wilayah pemasok tidak terpecah dua. */
async function ensure(level: Level, source: Wilayah, parent: string | null): Promise<RegionRef> {
  const rows = await children(level, parent)
  const found = rows.find((row) =>
    level === 'province' ? row.code === source.code : normalize(row.name) === normalize(source.name),
  )
  if (found) return found
  const name = level === 'district' ? `Kecamatan ${source.name}` : source.name
  await db
    .insert(regions)
    .values({ code: source.code, name, level, parentCode: parent })
    .onDuplicateKeyUpdate({ set: { code: source.code } })
  return { code: source.code, name }
}

/**
 * Menerima kode lokal (data lama dan skrip QA) atau kode wilayah.id.
 * Mengembalikan null bila hierarkinya tidak cocok.
 */
export async function resolveSupplierRegion(
  provinceCode: string,
  regencyCode: string,
  districtCode: string,
): Promise<[RegionRef, RegionRef, RegionRef] | null> {
  /** jalur cepat: kodenya sudah cocok dengan data lokal */
  const localProvince = (await children('province', null)).find((row) => row.code === provinceCode)
  if (localProvince) {
    const regency = (await children('regency', provinceCode)).find((row) => row.code === regencyCode)
    const district = regency && (await children('district', regencyCode)).find((row) => row.code === districtCode)
    if (regency && district) return [localProvince, regency, district]
  }

  /* selain itu anggap kode wilayah.id, lalu simpan yang belum ada */
  if (!PARENT_PATTERN.regencies.test(provinceCode) || !PARENT_PATTERN.districts.test(regencyCode)) return null
  const province = (await listWilayah('provinces')).find((row) => row.code === provinceCode)
  const regency = province && (await listWilayah('regencies', provinceCode)).find((row) => row.code === regencyCode)
  const district = regency && (await listWilayah('districts', regencyCode)).find((row) => row.code === districtCode)
  if (!province || !regency || !district) return null

  const savedProvince = await ensure('province', province, null)
  const savedRegency = await ensure('regency', regency, savedProvince.code)
  return [savedProvince, savedRegency, await ensure('district', district, savedRegency.code)]
}
