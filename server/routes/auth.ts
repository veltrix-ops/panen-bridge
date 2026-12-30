// Endpoint auth: login, logout, dan cek siapa user yang sedang login. Sesi disimpan di cookie.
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
    // Error zod diratakan jadi satu pesan per field biar gampang ditempel di form.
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
        // Rate limit per IP (header dari proxy), fallback 'local' saat dev.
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

        // Akun tidak ada, suspended, atau password salah dibalas sama persis supaya email tidak bisa ditebak.
    const passwordOk = user ? await verifyPassword(user.passwordHash, password) : false

    if (!user || user.accountStatus !== 'active' || !passwordOk) {
      recordRateLimitFailure(`login:${clientKey}`)
      return c.json(
        { error: { code: 'INVALID_CREDENTIALS', message: 'Email atau password tidak cocok.' } },
        401,
      )
    }

    const { token, expiresAt } = await createSession(user.id)
        // httpOnly = tidak bisa dibaca JS. secure hanya di production (bisa dimatikan via COOKIE_SECURE).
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

// Logout: hapus sesi di DB sekalian cookie-nya.
authRoutes.post('/auth/logout', async (c) => {
  const token = getCookie(c, sessionCookieName())
  if (token) await deleteSession(token)
  deleteCookie(c, sessionCookieName(), { path: '/' })
  return c.json({ ok: true })
})

// Dipakai frontend untuk restore sesi saat reload.
authRoutes.get('/me', requireAuth, (c) => c.json({ user: c.get('user') }))
