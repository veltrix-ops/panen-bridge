import type { SessionUser } from '../shared/roles'

export interface AppEnv {
  Variables: {
    user: SessionUser | null
  }
}
