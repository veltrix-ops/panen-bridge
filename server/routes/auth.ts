import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { eq } from 'drizzle-orm'
import { loginSchema } from '../../shared/schemas.js'
import { db } from '../db/client.js'
import { users } from '../db/schema.js'
import { sessionCookieName } from '../env.js'
import { checkRateLimit, recordRateLimitFailure } from '../lib/rateLimit.js'
import { verifyPassword } from '../lib/password.js'
import { createSession, deleteSession } from '../lib/session.js'
import { requireAuth } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'

export const authRoutes = new Hono<AppEnv>()

authRoutes.post(
  '/auth/login',
  zValidator('json', loginSchema, (result, c) => {
    if (!result.success) {
      const fields: Record<string, string> = {}
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? 'form')
        if (!fields[key]) fields[key] = issue.message
      }
      return c.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Isian belum benar.', fields } },
        400,
      )
    }
  }),
  async (c) => {
    const clientKey = c.req.header('x-forwarded-for') ?? 'local'
    if (!checkRateLimit(`login:${clientKey}`)) {
      return c.json(
        { error: { code: 'RATE_LIMITED', message: 'Terlalu banyak percobaan masuk. Coba lagi beberapa menit.' } },
        429,
      )
    }

    const { email, password } = c.req.valid('json')
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email.trim().toLowerCase()))
      .limit(1)
    const user = rows[0]

    const passwordOk = user ? await verifyPassword(user.passwordHash, password) : false

    if (!user || user.accountStatus !== 'active' || !passwordOk) {
      recordRateLimitFailure(`login:${clientKey}`)
      return c.json(
        { error: { code: 'INVALID_CREDENTIALS', message: 'Email atau password tidak cocok.' } },
        401,
      )
    }

    const { token, expiresAt } = await createSession(user.id)
    setCookie(c, sessionCookieName(), token, {
      httpOnly: true,
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE !== 'false',
      path: '/',
      maxAge: Math.max(Math.floor((expiresAt.getTime() - Date.now()) / 1000), 60),
    })

    return c.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    })
  },
)

authRoutes.post('/auth/logout', async (c) => {
  const token = getCookie(c, sessionCookieName())
  if (token) await deleteSession(token)
  deleteCookie(c, sessionCookieName(), { path: '/' })
  return c.json({ ok: true })
})

authRoutes.get('/me', requireAuth, (c) => c.json({ user: c.get('user') }))
