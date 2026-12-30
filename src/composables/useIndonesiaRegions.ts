/** Composable data wilayah Indonesia bertingkat, pakai cache. */
import { reactive } from 'vue'
import { apiFetch, ApiError } from '../lib/http'

export type RegionLevel = 'provinces' | 'regencies' | 'districts' | 'villages'

interface LevelState {
  options: { value: string; label: string }[]
  loading: boolean
  error: string
}

const ORDER: RegionLevel[] = ['provinces', 'regencies', 'districts', 'villages']
// cache level modul, dibagi semua komponen selama sesi.
const cache = new Map<string, LevelState['options']>()

export function useIndonesiaRegions() {
  const empty = (): LevelState => ({ options: [], loading: false, error: '' })
  const levels = reactive<Record<RegionLevel, LevelState>>({
    provinces: empty(),
    regencies: empty(),
    districts: empty(),
    villages: empty(),
  })
  /** Nomor permintaan terbaru per tingkat, agar respons lama tidak menimpa pilihan baru. */
  const latest: Record<RegionLevel, number> = { provinces: 0, regencies: 0, districts: 0, villages: 0 }

  /** Kosongkan tingkat ini dan semua turunannya. */
  function reset(from: RegionLevel) {
    for (const level of ORDER.slice(ORDER.indexOf(from))) {
      latest[level] += 1
      Object.assign(levels[level], empty())
    }
  }

  // Load satu level; respons basi diabaikan.
  async function load(level: RegionLevel, parent = '') {
    reset(level)
    if (level !== 'provinces' && !parent) return
    const request = latest[level]
    const path = parent ? `/wilayah/${level}/${parent}` : `/wilayah/${level}`
    const cached = cache.get(path)
    if (cached) {
      levels[level].options = cached
      return
    }
    levels[level].loading = true
    try {
      const result = await apiFetch<{ data: { code: string; name: string }[] }>(path)
      const options = result.data.map((row) => ({ value: row.code, label: row.name }))
      cache.set(path, options)
      if (request === latest[level]) levels[level].options = options
    } catch (caught) {
      if (request === latest[level]) {
        levels[level].error = caught instanceof ApiError ? caught.message : 'Data wilayah gagal dimuat.'
      }
    } finally {
      if (request === latest[level]) levels[level].loading = false
    }
  }

  return { levels, load, reset }
}
