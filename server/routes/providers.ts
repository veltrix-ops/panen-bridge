import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { requireAuth, requireRole } from '../middleware/auth'
import type { AppEnv } from '../types'
import { db } from '../db/client'
import { requestServiceAssignments, serviceProviderProfiles } from '../db/schema'
import {
  getProviderAssignmentDetail,
  getProviderDetail,
  getProviderOfferings,
  listProviderAssignments,
  listProviderDirectory,
} from '../repositories/providers'

/**
 * Fase 6 — direktori, detail provider, dan penugasan layanan Provider.
 * Penugasan hanya dapat diakses oleh pemilik profil provider yang bersangkutan.
 */
export const providerRoutes = new Hono<AppEnv>()

providerRoutes.use('*', requireAuth)

async function currentProviderProfile(userId: string) {
  const rows = await db
    .select()
    .from(serviceProviderProfiles)
    .where(eq(serviceProviderProfiles.userId, userId))
    .limit(1)
  return rows[0] ?? null
}

providerRoutes.get('/assignments', requireRole('service_provider'), async (c) => {
  const profile = await currentProviderProfile(c.get('user')!.id)
  if (!profile) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil provider tidak ditemukan.' } }, 404)
  }
  const data = await listProviderAssignments(profile.id)
  return c.json({ data })
})

providerRoutes.get('/assignments/:id', requireRole('service_provider'), async (c) => {
  const user = c.get('user')!
  const profile = await currentProviderProfile(user.id)
  if (!profile) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil provider tidak ditemukan.' } }, 404)
  }
  const assignmentId = c.req.param('id')
  const existing = await db
    .select({ providerProfileId: requestServiceAssignments.providerProfileId })
    .from(requestServiceAssignments)
    .where(eq(requestServiceAssignments.id, assignmentId))
    .limit(1)
  if (!existing[0]) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Penugasan layanan tidak ditemukan.' } }, 404)
  }
  if (existing[0].providerProfileId !== profile.id) {
    return c.json({ error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki akses ke penugasan layanan ini.' } }, 403)
  }
  const detail = await getProviderAssignmentDetail(profile.id, assignmentId)
  if (!detail) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Penugasan layanan tidak ditemukan.' } }, 404)
  }
  return c.json({ data: detail })
})

providerRoutes.get('/', async (c) => {
  const result = await listProviderDirectory({
    serviceType: c.req.query('serviceType'),
    area: c.req.query('area'),
    commodity: c.req.query('commodity'),
    q: c.req.query('q'),
  })
  return c.json({ data: result.items, meta: result.meta })
})

providerRoutes.get('/:id', async (c) => {
  const user = c.get('user')!
  const detail = await getProviderDetail(c.req.param('id'), { id: user.id, role: user.role })
  if (!detail) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Provider tidak ditemukan.' } }, 404)
  }
  return c.json({ data: detail })
})

providerRoutes.get('/:id/offerings', async (c) => {
  const offerings = await getProviderOfferings(c.req.param('id'))
  if (!offerings) {
    return c.json({ error: { code: 'NOT_FOUND', message: 'Provider tidak ditemukan.' } }, 404)
  }
  return c.json({ data: offerings })
})
