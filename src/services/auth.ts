/** Wrapper API auth (login, logout, me) biar store nggak ngurus URL dan method. */
import type { SessionUser } from '../../shared/roles'
import { apiFetch } from '../lib/http'

export interface SessionResponse {
  user: SessionUser
}

export const authService = {
  login(email: string, password: string): Promise<SessionResponse> {
    return apiFetch<SessionResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },
  logout(): Promise<{ ok: boolean }> {
    return apiFetch<{ ok: boolean }>('/auth/logout', { method: 'POST' })
  },
  me(): Promise<SessionResponse> {
    return apiFetch<SessionResponse>('/me')
  },
}
