/** Route profil publik dan rating-nya. */
import { Hono } from 'hono'
import { requireAuth } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'
import { getProfile } from '../repositories/profiles.js'
import { listRatingsForUser } from '../repositories/ratings.js'

export const profileRoutes = new Hono<AppEnv>()

profileRoutes.use('*', requireAuth)

// profil sendiri; harus di atas /:userId biar "me" gak dikira ID.
profileRoutes.get('/profiles/me', async (c) => {
  const user = c.get('user')!
  if (user.role === 'admin') {
    return c.json(
      { error: { code: 'PROFILE_NOT_FOUND', message: 'Profil publik tidak tersedia untuk admin.' } },
      404,
    )
  }
  const profile = await getProfile(user.id, { id: user.id, role: user.role })
  if (!profile) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil tidak ditemukan.' } }, 404)
  }
  return c.json({ data: profile })
})

// detail sensitif disaring di getProfile sesuai siapa yang lihat.
profileRoutes.get('/profiles/:userId', async (c) => {
  const user = c.get('user')!
  const profile = await getProfile(c.req.param('userId'), { id: user.id, role: user.role })
  if (!profile) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil tidak ditemukan.' } }, 404)
  }
  return c.json({ data: profile })
})

// cek profil bisa diakses dulu, baru kasih rating.
profileRoutes.get('/profiles/:userId/ratings', async (c) => {
  const user = c.get('user')!
  const targetUserId = c.req.param('userId')
  const profile = await getProfile(targetUserId, { id: user.id, role: user.role })
  if (!profile) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil tidak ditemukan.' } }, 404)
  }
  const ratings = await listRatingsForUser(targetUserId)
  return c.json({ data: ratings })
})
