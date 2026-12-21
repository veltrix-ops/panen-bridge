const attempts = new Map<string, { count: number; resetAt: number }>()

/**
 * Rate limiter sederhana in-memory (best-effort, cukup untuk demo satu proses).
 * Untuk produksi, pindahkan ke penyimpanan bersama (mis. Redis).
 */
export function checkRateLimit(key: string, limit = 10, windowMs = 5 * 60 * 1000): boolean {
  const now = Date.now()
  const entry = attempts.get(key)

  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }

  if (entry.count >= limit) return false

  entry.count += 1
  return true
}
