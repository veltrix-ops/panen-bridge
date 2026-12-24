import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { requireRole } from '../middleware/auth'
import type { AppEnv } from '../types'
import { db } from '../db/client'
import {
  buyerProfiles,
  buyerRequests,
  commodities,
  groupChatMembers,
  groupChats,
  panenPools,
  regions,
  requestServiceAssignments,
  serviceOfferings,
  serviceProviderProfiles,
  supplierOffers,
  supplierProfiles,
} from '../db/schema'
import { getPoolSummary } from '../repositories/poolSummary'
import { notImplemented } from './helpers'

/**
 * Template Fase 4 — PanenPool sisi Buyer.
 * TODO(P4.1–P4.10): daftar RFQ, form create, accept/reject offer, detail pool.
 */
export const buyerRequestRoutes = new Hono<AppEnv>()

buyerRequestRoutes.use('*', requireRole('buyer'))

buyerRequestRoutes.get('/options', async (c) => {
  const commodityRows = await db.select().from(commodities).where(eq(commodities.isActive, true))
  const provinceRows = await db.select().from(regions).where(eq(regions.level, 'province'))
  const regencyRows = await db.select().from(regions).where(eq(regions.level, 'regency'))
  const districtRows = await db.select().from(regions).where(eq(regions.level, 'district'))
  const categoryRows = await db
    .selectDistinct({ serviceType: serviceOfferings.serviceType })
    .from(serviceOfferings)
    .where(eq(serviceOfferings.status, 'active'))
  return c.json({
    data: {
      commodities: commodityRows,
      provinces: provinceRows,
      regencies: regencyRows,
      districts: districtRows,
      categories: categoryRows,
    },
  })
})

buyerRequestRoutes.get('/providers', async (c) => {
  const category = c.req.query('category')
  if (!category) return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Kategori wajib dipilih.' } }, 400)
  const rows = await db
    .selectDistinct({
      id: serviceProviderProfiles.id,
      companyName: serviceProviderProfiles.companyName,
    })
    .from(serviceOfferings)
    .innerJoin(
      serviceProviderProfiles,
      eq(serviceOfferings.providerProfileId, serviceProviderProfiles.id),
    )
    .where(
      and(
        eq(serviceOfferings.status, 'active'),
        eq(serviceOfferings.serviceType, category),
      ),
    )
  return c.json({ data: rows })
})

buyerRequestRoutes.get('/', async (c) => {
  const user = c.get('user')!
  const profile = await db.select().from(buyerProfiles).where(eq(buyerProfiles.userId, user.id)).limit(1)
  if (!profile[0]) return c.json({ data: [] })
  const rows = await db
    .select({
      id: buyerRequests.id,
      title: buyerRequests.title,
      targetQuantity: buyerRequests.targetQuantity,
      minRequestQuantity: buyerRequests.minRequestQuantity,
      unit: buyerRequests.unit,
      destination: buyerRequests.destination,
      deadline: buyerRequests.deadline,
      status: buyerRequests.status,
      commodity: commodities.name,
      provinceCode: buyerRequests.regionProvinceCode,
      regencyCode: buyerRequests.regionRegencyCode,
      districtCode: buyerRequests.regionDistrictCode,
    })
    .from(buyerRequests)
    .innerJoin(commodities, eq(buyerRequests.commodityId, commodities.id))
    .where(eq(buyerRequests.buyerProfileId, profile[0].id))
  return c.json({ data: rows })
})

const createRequestSchema = z.object({
  title: z.string().trim().min(3).max(160),
  commodityId: z.string().uuid(),
  targetQuantity: z.number().positive(),
  minRequestQuantity: z.number().positive(),
  unit: z.string().trim().min(1).max(16),
  targetPriceMin: z.number().positive().optional(),
  targetPriceMax: z.number().positive().optional(),
  qualitySpecification: z.record(z.string(), z.string()).default({ grade: 'A' }),
  destination: z.string().trim().min(2).max(160),
  provinceCode: z.string().min(1).max(10),
  regencyCode: z.string().min(1).max(10),
  districtCode: z.string().min(1).max(10),
  useServiceProvider: z.boolean(),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  requiredServices: z.array(z.string()).default([]),
  notes: z.string().max(2000).optional(),
  assignments: z.array(z.object({ serviceType: z.string().min(1), providerProfileId: z.string().uuid() })).default([]),
})

buyerRequestRoutes.post('/', zValidator('json', createRequestSchema, (result, c) => {
  if (!result.success) return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Data permintaan tidak valid.', fields: {} } }, 400)
}), async (c) => {
  const body = c.req.valid('json')
  if (body.minRequestQuantity > body.targetQuantity) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Minimum quantity tidak boleh melebihi target quantity.' } }, 400)
  }
  if (body.targetPriceMin && body.targetPriceMax && body.targetPriceMin > body.targetPriceMax) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Target harga minimum tidak boleh melebihi maksimum.' } }, 400)
  }

  const province = await db.select().from(regions).where(and(eq(regions.code, body.provinceCode), eq(regions.level, 'province'))).limit(1)
  const regency = await db.select().from(regions).where(and(eq(regions.code, body.regencyCode), eq(regions.level, 'regency'), eq(regions.parentCode, body.provinceCode))).limit(1)
  const district = await db.select().from(regions).where(and(eq(regions.code, body.districtCode), eq(regions.level, 'district'), eq(regions.parentCode, body.regencyCode))).limit(1)
  if (!province[0] || !regency[0] || !district[0]) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Relasi provinsi, kabupaten, dan kecamatan tidak valid.' } }, 400)
  }

  if (body.useServiceProvider && body.assignments.length === 0) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Pilih minimal satu Service Provider.' } }, 400)
  }

  const user = c.get('user')!
  const profile = await db.select().from(buyerProfiles).where(eq(buyerProfiles.userId, user.id)).limit(1)
  if (!profile[0]) return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil buyer tidak ditemukan.' } }, 404)

  const activeProviders = body.assignments.length
    ? await db.selectDistinct({ id: serviceProviderProfiles.id, type: serviceOfferings.serviceType })
        .from(serviceProviderProfiles)
        .innerJoin(serviceOfferings, eq(serviceOfferings.providerProfileId, serviceProviderProfiles.id))
        .where(and(inArray(serviceProviderProfiles.id, body.assignments.map((item) => item.providerProfileId)), eq(serviceOfferings.status, 'active')))
    : []
  for (const assignment of body.assignments) {
    if (!activeProviders.some((provider) => provider.id === assignment.providerProfileId && provider.type === assignment.serviceType)) {
      return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Perusahaan atau kategori layanan tidak aktif.' } }, 400)
    }
  }

  const created = await db.transaction(async (tx) => {
    const requestRows = await tx.insert(buyerRequests).values({
      buyerProfileId: profile[0].id,
      title: body.title,
      commodityId: body.commodityId,
      targetQuantity: body.targetQuantity,
      minRequestQuantity: body.minRequestQuantity,
      unit: body.unit,
      targetPriceMin: body.targetPriceMin,
      targetPriceMax: body.targetPriceMax,
      qualitySpecification: body.qualitySpecification,
      destination: body.destination,
      regionProvinceCode: body.provinceCode,
      regionRegencyCode: body.regencyCode,
      regionDistrictCode: body.districtCode,
      useServiceProvider: body.useServiceProvider,
      deadline: body.deadline,
      requiredServices: body.requiredServices,
      notes: body.notes,
      status: 'open',
    }).$returningId()
    const requestId = requestRows[0].id
    await tx.insert(panenPools).values({ buyerRequestId: requestId, status: 'open', intakeOpen: true })
    for (const assignment of body.assignments) {
      await tx.insert(requestServiceAssignments).values({
        buyerRequestId: requestId,
        serviceType: assignment.serviceType,
        providerProfileId: assignment.providerProfileId,
        status: 'assigned',
      })
    }
    return requestId
  })

  const pool = await db.select().from(panenPools).where(eq(panenPools.buyerRequestId, created)).limit(1)
  return c.json({ data: { requestId: created, poolId: pool[0]?.id } }, 201)
})

buyerRequestRoutes.post('/:id/group-chats', async (c) => {
  const requestId = c.req.param('id')
  const user = c.get('user')!
  const profile = await db.select().from(buyerProfiles).where(eq(buyerProfiles.userId, user.id)).limit(1)
  if (!profile[0]) return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil buyer tidak ditemukan.' } }, 404)
  const requestRows = await db
    .select()
    .from(buyerRequests)
    .where(and(eq(buyerRequests.id, requestId), eq(buyerRequests.buyerProfileId, profile[0].id)))
    .limit(1)
  if (!requestRows[0]) return c.json({ error: { code: 'NOT_FOUND', message: 'Permintaan tidak ditemukan.' } }, 404)

  const poolRows = await db.select().from(panenPools).where(eq(panenPools.buyerRequestId, requestId)).limit(1)
  if (!poolRows[0]) return c.json({ error: { code: 'NOT_FOUND', message: 'PanenPool tidak ditemukan.' } }, 404)
  const offerRows = await db
    .select({ supplierProfileId: supplierOffers.supplierProfileId })
    .from(supplierOffers)
    .where(eq(supplierOffers.panenPoolId, poolRows[0].id))
  if (offerRows.length === 0) {
    return c.json({ error: { code: 'NO_SUPPLIER_OFFERS', message: 'Chat membutuhkan minimal satu supplier yang mengajukan penawaran.' } }, 409)
  }
  const supplierProfileIds = [...new Set(offerRows.map((row) => row.supplierProfileId))]
  const supplierUsers = await db
    .select({ userId: supplierProfiles.userId })
    .from(supplierProfiles)
    .where(inArray(supplierProfiles.id, supplierProfileIds))

  const existing = await db.select({ id: groupChats.id }).from(groupChats).where(eq(groupChats.buyerRequestId, requestId)).limit(1)
  if (existing[0]) return c.json({ data: { id: existing[0].id } })

  const chatRows = await db.insert(groupChats).values({
    buyerRequestId: requestId,
    panenPoolId: poolRows[0].id,
    title: `${requestRows[0].title} - Group Chat`,
    createdByUserId: user.id,
  }).$returningId()
  const chatId = chatRows[0].id
  await db.insert(groupChatMembers).values({
    chatId,
    userId: user.id,
    memberRole: 'buyer',
  })
  for (const supplier of supplierUsers) {
    await db.insert(groupChatMembers).values({
      chatId,
      userId: supplier.userId,
      memberRole: 'supplier',
    })
  }
  return c.json({ data: { id: chatId } }, 201)
})

buyerRequestRoutes.get('/:id', async (c) => {
  const id = c.req.param('id')
  const user = c.get('user')!
  const profile = await db.select().from(buyerProfiles).where(eq(buyerProfiles.userId, user.id)).limit(1)
  const requestRows = await db
    .select()
    .from(buyerRequests)
    .where(and(eq(buyerRequests.id, id), eq(buyerRequests.buyerProfileId, profile[0]?.id ?? '')))
    .limit(1)
  if (!requestRows[0]) return c.json({ error: { code: 'NOT_FOUND', message: 'Permintaan tidak ditemukan.' } }, 404)
  const pool = await db.select().from(panenPools).where(eq(panenPools.buyerRequestId, id)).limit(1)
  const summary = pool[0] ? await getPoolSummary(pool[0].id) : null
  const assignments = await db
    .select({
      serviceType: requestServiceAssignments.serviceType,
      providerId: requestServiceAssignments.providerProfileId,
      companyName: serviceProviderProfiles.companyName,
      status: requestServiceAssignments.status,
    })
    .from(requestServiceAssignments)
    .innerJoin(serviceProviderProfiles, eq(requestServiceAssignments.providerProfileId, serviceProviderProfiles.id))
    .where(eq(requestServiceAssignments.buyerRequestId, id))
  return c.json({ data: { request: requestRows[0], summary, assignments } })
})

buyerRequestRoutes.patch('/:id', (c) =>
  notImplemented(c, 'Fase 4', 'Ubah RFQ sesuai status belum diaktifkan (P4.4).'),
)

buyerRequestRoutes.post('/:id/close', (c) =>
  notImplemented(c, 'Fase 4', 'Tutup RFQ belum diaktifkan (PRD §11.2).'),
)
