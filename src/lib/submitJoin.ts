/** Submit form gabung. Masih mode demo, data belum dikirim ke mana pun. */
import type { JoinFormInput } from './validateForm'

export type SubmitMode = 'demo' | 'endpoint'

export interface SubmitResult {
  ok: boolean
  delivered: boolean
  demo: boolean
}

/**
 * Demo mode until an approved endpoint exists (planning.md Q4 / D10).
 * Swap the body of this function to POST to a form service or Vercel Function;
 * never hard-code secrets in the bundle.
 */
export const submitMode: SubmitMode = 'demo'

export async function submitJoin(payload: JoinFormInput): Promise<SubmitResult> {
  void payload
  await new Promise((resolve) => setTimeout(resolve, 350))

  return { ok: true, delivered: false, demo: submitMode === 'demo' }
}
