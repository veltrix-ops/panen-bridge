/** Helper kecil bareng-bareng buat route. */
import type { Context, Env } from 'hono'

/** Stub jujur untuk endpoint yang baru berupa template fase MVP. */
export function notImplemented<E extends Env>(c: Context<E>, phase: string, detail: string) {
  return c.json(
    {
      error: {
        code: 'NOT_IMPLEMENTED',
        message: `Template ${phase}: ${detail}`,
      },
    },
    501,
  )
}
