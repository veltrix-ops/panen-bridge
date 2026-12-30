/** Tipe environment Hono, biar c.get('user') ke-type dengan benar di semua route. */
import type { SessionUser } from '../shared/roles.js'

export interface AppEnv {
  Variables: {
    user: SessionUser | null
  }
}
