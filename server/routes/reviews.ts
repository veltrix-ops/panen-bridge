import { Hono } from 'hono'
import type { Context } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { createRatingSchema } from '../../shared/schemas.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'
import {
  createRating,
  listPendingReviews,
  RatingHttpError,
} from '../repositories/ratings.js'

function validationErrorBody(issues: readonly { path?: PropertyKey[]; message: string }[]) {
  const fields: Record<string, string> = {}
  for (const issue of issues) {
    const key = String(issue.path?.[0] ?? 'form')
    if (!fields[key]) fields[key] = issue.message
  }
  return { error: { code: 'VALIDATION_ERROR', message: 'Isian belum benar.', fields } }
}

function respondRatingError(c: Context<AppEnv>, error: unknown) {
  if (error instanceof RatingHttpError) {
    return c.json({ error: { code: error.code, message: error.message } }, error.status)
  }
  throw error
}

export const reviewRoutes = new Hono<AppEnv>()

reviewRoutes.use('*', requireAuth)

reviewRoutes.get('/reviews/pending', async (c) => {
  const user = c.get('user')!
  const data = await listPendingReviews(user)
  return c.json({ data })
})

reviewRoutes.post(
  '/reviews',
  requireRole('buyer', 'supplier'),
  zValidator('json', createRatingSchema, (result, c) => {
    if (!result.success) return c.json(validationErrorBody(result.error.issues), 400)
  }),
  async (c) => {
    const user = c.get('user')!
    const body = c.req.valid('json')
    try {
      const rating = await createRating({
        reviewer: { id: user.id, role: user.role, name: user.name },
        score: body.score,
        message: body.message,
        relatedOfferId: body.relatedOfferId,
        relatedBookingId: body.relatedBookingId,
      })
      return c.json({ data: rating }, 201)
    } catch (error) {
      return respondRatingError(c, error)
    }
  },
)
