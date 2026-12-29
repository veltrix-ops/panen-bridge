import type { SessionUser } from '../shared/roles.js'

export interface AppEnv {
  Variables: {
    user: SessionUser | null
  }
}
