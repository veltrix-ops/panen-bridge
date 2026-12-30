/** Proxy ke wilayah.id: API itu tidak mengirim header CORS, jadi harus lewat server. */
const BASE_URL = 'https://wilayah.id/api'
/* Cache in-memory 24 jam, reset tiap server restart. */
const TTL_MS = 24 * 60 * 60 * 1000

export interface Wilayah {
  code: string
  name: string
}

export type WilayahLevel = 'provinces' | 'regencies' | 'districts' | 'villages'

/* Validasi format kode parent sebelum ditempel ke URL. */
export const PARENT_PATTERN: Record<Exclude<WilayahLevel, 'provinces'>, RegExp> = {
  regencies: /^\d{2}$/,
  districts: /^\d{2}\.\d{2}$/,
  villages: /^\d{2}\.\d{2}\.\d{2}$/,
}

const cache = new Map<string, { at: number; data: Wilayah[] }>()

/* Error khusus biar route bisa balas status yang pas kalau upstream down. */
export class WilayahUnavailableError extends Error {}

/* Ambil daftar wilayah per level, cache dulu baru fetch. */
export async function listWilayah(level: WilayahLevel, parent = ''): Promise<Wilayah[]> {
  const path = level === 'provinces' ? 'provinces' : `${level}/${parent}`
  const cached = cache.get(path)
  if (cached && Date.now() - cached.at < TTL_MS) return cached.data

  try {
    const response = await fetch(`${BASE_URL}/${path}.json`, { signal: AbortSignal.timeout(8000) })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const body = (await response.json()) as { data?: unknown }
    if (!Array.isArray(body.data)) throw new Error('Bentuk respons tidak dikenal')
    const data = (body.data as Wilayah[])
      .filter((row) => typeof row?.code === 'string' && typeof row?.name === 'string')
      .map((row) => ({ code: row.code, name: row.name }))
    cache.set(path, { at: Date.now(), data })
    return data
  } catch (error) {
    // Data wilayah jarang berubah: salinan lama lebih baik daripada gagal.
    if (cached) return cached.data
    console.error('[wilayah]', path, error)
    throw new WilayahUnavailableError('Data wilayah sedang tidak dapat diambil.')
  }
}
