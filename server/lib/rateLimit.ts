/** key (mis. IP/email) -> jumlah gagal dan kapan window-nya reset */
const attempts = new Map<string, { count: number; resetAt: number }>()

/**
 * Rate limiter sederhana in-memory (best-effort, cukup untuk demo satu proses).
 * Untuk produksi, pindahkan ke penyimpanan bersama (mis. Redis).
 */
/** Cek saja, gak nambah hitungan. false artinya sudah mentok limit. */
export function checkRateLimit(key: string, limit = 10): boolean {
  const now = Date.now()
  const entry = attempts.get(key)

  if (!entry || entry.resetAt <= now) {
    attempts.delete(key)
    return true
  }

  return entry.count < limit
}

/** Dipanggil hanya saat gagal; window dihitung dari kegagalan pertama. */
export function recordRateLimitFailure(key: string, limit = 10, windowMs = 5 * 60 * 1000): void {
  const now = Date.now()
  const entry = attempts.get(key)

  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs })
    return
  }

  entry.count = Math.min(entry.count + 1, limit)
}
