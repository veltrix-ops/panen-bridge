/** Middleware auth Hono: baca cookie sesi, lalu jaga route berdasarkan login dan role. */
import { createMiddleware } from 'hono/factory'
import { getCookie } from 'hono/cookie'
import type { Role } from '../../shared/roles.js'
import { sessionCookieName } from '../env.js'
import { findSessionUser } from '../lib/session.js'
import type { AppEnv } from '../types.js'

// nggak pernah nolak request, cuma nempelin user (atau null) ke context
export const loadSession = createMiddleware<AppEnv>(async (c, next) => {
  const token = getCookie(c, sessionCookieName())
  c.set('user', token ? await findSessionUser(token) : null)
  await next()
})

// wajib login, kalau nggak: 401
export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  if (!c.get('user')) {
    return c.json(
      { error: { code: 'UNAUTHORIZED', message: 'Sesi tidak valid atau sudah berakhir.' } },
      401,
    )
  }
  await next()
})

// wajib login DAN role-nya cocok; 401 = belum login, 403 = login tapi nggak berhak
export function requireRole(...roles: Role[]) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const user = c.get('user')

    if (!user) {
      return c.json(
        { error: { code: 'UNAUTHORIZED', message: 'Sesi tidak valid atau sudah berakhir.' } },
        401,
      )
    }

    if (!roles.includes(user.role)) {
      return c.json(
        { error: { code: 'FORBIDDEN', message: 'Peran ini tidak memiliki akses ke endpoint tersebut.' } },
        403,
      )
    }

    await next()
  })
}
