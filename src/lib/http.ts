// Wrapper fetch untuk semua panggilan API, biar error handling seragam.
export interface ApiErrorBody {
  error?: {
    code?: string
    message?: string
    fields?: Record<string, string>
  }
}

/** Error API yang bawa status, code, dan error per field untuk form. */
export class ApiError extends Error {
  status: number
  code: string
  fields: Record<string, string> | undefined

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
  }
}

/** Fetch ke /api dengan cookie sesi. Gagal apa pun dilempar sebagai ApiError. */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(`/api${path}`, { credentials: 'include', ...init, headers })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Tidak dapat terhubung ke API. Pastikan server berjalan.')
  }

    // Baca sebagai text dulu, jaga-jaga body kosong atau bukan JSON.
  const text = await response.text()
  let payload: unknown = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const error = (payload as ApiErrorBody | null)?.error
    throw new ApiError(
      response.status,
      error?.code ?? 'HTTP_ERROR',
      error?.message ?? 'Permintaan gagal. Coba lagi.',
      error?.fields,
    )
  }

  return payload as T
}
