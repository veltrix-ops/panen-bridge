/** API sisi buyer: opsi form, daftar/buat/detail/tutup RFQ, dan bikin group chat. */
import { Hono } from 'hono'
import type { Context } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { and, desc, eq, inArray } from 'drizzle-orm'
import { alias } from 'drizzle-orm/mysql-core'
import { z } from 'zod'
import { requireRole } from '../middleware/auth.js'
import type { AppEnv } from '../types.js'
import { db } from '../db/client.js'
import {
  buyerAddresses,
  buyerProfiles,
  buyerRequests,
  groupChatMembers,
  groupChats,
  panenPools,
  regions,
  requestServiceAssignments,
  serviceOfferings,
  serviceProviderProfiles,
  serviceQuotations,
  serviceRequests,
  supplierOffers,
  supplierProfiles,
  users,
} from '../db/schema.js'
import { getPoolSummary } from '../repositories/poolSummary.js'
import { resolveSupplierRegion } from '../services/supplierRegion.js'
import { resolveDeliveryAddress } from '../services/deliveryAddress.js'
import { WilayahUnavailableError } from '../services/wilayah.js'
import { defaultAddressLabel, deliveryAddressInputSchema, publicDestination } from '../../shared/address.js'
import { getProfilePreviews } from '../repositories/profiles.js'
import { getRatingSummaries } from '../repositories/ratings.js'
import { listBookingSummaries } from '../repositories/bookings.js'
import { listServiceRequests } from '../repositories/serviceRequests.js'
import type { QuotationSummaryDto } from '../../shared/dto.js'
import {
  ACTIVE_SERVICE_ASSIGNMENT_STATUSES, EDITABLE_OFFER_STATUSES, COMMITTED_OFFER_STATUSES,
  CHAT_ELIGIBLE_OFFER_STATUSES,
} from '../../shared/status.js'
import type { OfferChangeDto } from '../../shared/dto.js'
import { buildAutoServiceRequestDraft, defaultServiceSchedule, MIN_DEADLINE_DAYS, shiftDate } from '../../shared/serviceRequests.js'
import { minimumOfferFloor } from '../../shared/quantities.js'
import { notImplemented } from './helpers.js'

/* Alias tabel regions karena di-join tiga kali (provinsi, kabupaten, kecamatan). */
const provinceRegion = alias(regions, 'province_region')
const regencyRegion = alias(regions, 'regency_region')
const districtRegion = alias(regions, 'district_region')

/* Error bertipe biar bisa di-throw dari dalam transaction lalu diubah jadi JSON. */
class BuyerHttpError extends Error {
  constructor(
    readonly status: 400 | 403 | 404 | 409,
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

/* Mapping error ke response, error lain diterusin ke handler global. */
function respondBuyerError(c: Context<AppEnv>, error: unknown) {
  if (error instanceof BuyerHttpError) {
    return c.json({ error: { code: error.code, message: error.message } }, error.status)
  }
  throw error
}

/**
 * Template Fase 4 — PanenPool sisi Buyer.
 * TODO(P4.1–P4.10): daftar RFQ, form create, accept/reject offer, detail pool.
 */
export const buyerRequestRoutes = new Hono<AppEnv>()

/* Semua endpoint di file ini khusus buyer. */
buyerRequestRoutes.use('*', requireRole('buyer'))

/* Data dropdown buat form RFQ. */
buyerRequestRoutes.get('/options', async (c) => {
  const provinceRows = await db.select().from(regions).where(eq(regions.level, 'province'))
  const regencyRows = await db.select().from(regions).where(eq(regions.level, 'regency'))
  const districtRows = await db.select().from(regions).where(eq(regions.level, 'district'))
  const categoryRows = await db
    .selectDistinct({ serviceType: serviceOfferings.serviceType })
    .from(serviceOfferings)
    .where(eq(serviceOfferings.status, 'active'))
  return c.json({
    data: {
      provinces: provinceRows,
      regencies: regencyRows,
      districts: districtRows,
      categories: categoryRows,
    },
  })
})

/* Provider aktif per kategori layanan, buat dipilih di form. */
buyerRequestRoutes.get('/providers', async (c) => {
  const category = c.req.query('category')
  if (!category) return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Kategori wajib dipilih.' } }, 400)
  const rows = await db
    .selectDistinct({
      id: serviceProviderProfiles.id,
      userId: serviceProviderProfiles.userId,
      companyName: serviceProviderProfiles.companyName,
      verificationStatus: serviceProviderProfiles.verificationStatus,
    })
    .from(serviceOfferings)
    .innerJoin(
      serviceProviderProfiles,
      eq(serviceOfferings.providerProfileId, serviceProviderProfiles.id),
    )
    .innerJoin(users, eq(serviceProviderProfiles.userId, users.id))
    .where(
      and(
        eq(serviceOfferings.status, 'active'),
        eq(serviceOfferings.serviceType, category),
        eq(users.role, 'service_provider'),
        eq(users.accountStatus, 'active'),
      ),
    )
    .orderBy(serviceProviderProfiles.companyName)
  const ratings = await getRatingSummaries(rows.map((row) => row.userId))
  return c.json({
    data: rows.map((row) => ({
      ...row,
      rating: ratings.get(row.userId) ?? { average: null, count: 0 },
    })),
  })
})

/* Daftar RFQ milik buyer plus counter offer, layanan, dan quotation. */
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
      provinceCode: buyerRequests.regionProvinceCode,
      regencyCode: buyerRequests.regionRegencyCode,
      districtCode: buyerRequests.regionDistrictCode,
      provinceName: provinceRegion.name,
      regencyName: regencyRegion.name,
      districtName: districtRegion.name,
      poolId: panenPools.id,
      poolStatus: panenPools.status,
      intakeOpen: panenPools.intakeOpen,
    })
    .from(buyerRequests)
    .innerJoin(panenPools, eq(panenPools.buyerRequestId, buyerRequests.id))
    .leftJoin(provinceRegion, eq(buyerRequests.regionProvinceCode, provinceRegion.code))
    .leftJoin(regencyRegion, eq(buyerRequests.regionRegencyCode, regencyRegion.code))
    .leftJoin(districtRegion, eq(buyerRequests.regionDistrictCode, districtRegion.code))
    .where(eq(buyerRequests.buyerProfileId, profile[0].id))
    .orderBy(desc(buyerRequests.createdAt))

  /* Data turunan di-fetch batch per pool, bukan per row. */
  const poolIds = rows.map((row) => row.poolId)
  const requestIds = rows.map((row) => row.id)
  const [offerRows, assignmentRows, serviceRequestRows, quotationRows] = poolIds.length
    ? await Promise.all([
        db
          .select({
            poolId: supplierOffers.panenPoolId,
            status: supplierOffers.status,
            committedQuantity: supplierOffers.committedQuantity,
            offerId: supplierOffers.id,
            supplierName: supplierProfiles.supplierName,
            offeredQuantity: supplierOffers.offeredQuantity,
            initialQuantity: supplierOffers.initialQuantity,
            pendingQuantity: supplierOffers.pendingQuantity,
          })
          .from(supplierOffers)
          .innerJoin(supplierProfiles, eq(supplierOffers.supplierProfileId, supplierProfiles.id))
          .where(inArray(supplierOffers.panenPoolId, poolIds)),
        db
          .select({
            requestId: requestServiceAssignments.buyerRequestId,
            status: requestServiceAssignments.status,
          })
          .from(requestServiceAssignments)
          .where(inArray(requestServiceAssignments.buyerRequestId, requestIds)),
        db
          .select({ poolId: serviceRequests.panenPoolId, status: serviceRequests.status })
          .from(serviceRequests)
          .where(inArray(serviceRequests.panenPoolId, poolIds)),
        db
          .select({ poolId: serviceRequests.panenPoolId, status: serviceQuotations.status })
          .from(serviceQuotations)
          .innerJoin(serviceRequests, eq(serviceQuotations.serviceRequestId, serviceRequests.id))
          .where(inArray(serviceRequests.panenPoolId, poolIds)),
      ])
    : [[], [], [], []]

  const countsByPool = new Map<
    string,
    { offerCount: number; pendingOfferCount: number; serviceRequestCount: number; pendingQuotationCount: number }
  >()
  /* Lazy init bucket counter per pool. */
  const ensurePool = (poolId: string) => {
    const current = countsByPool.get(poolId)
    if (current) return current
    const next = {
      offerCount: 0,
      pendingOfferCount: 0,
      serviceRequestCount: 0,
      pendingQuotationCount: 0,
    }
    countsByPool.set(poolId, next)
    return next
  }
  for (const offer of offerRows) {
    const bucket = ensurePool(offer.poolId)
    bucket.offerCount += 1
    if (offer.status === 'submitted' || offer.status === 'pending_approval') {
      bucket.pendingOfferCount += 1
    }
  }
  /* Offer yang lagi ajukan revisi kuantitas dan nunggu persetujuan buyer. */
  const changesByPool = new Map<string, OfferChangeDto[]>()
  for (const offer of offerRows) {
    if (offer.pendingQuantity === null || !(EDITABLE_OFFER_STATUSES as readonly string[]).includes(offer.status)) continue
    const list = changesByPool.get(offer.poolId) ?? []
    list.push({
      offerId: offer.offerId,
      supplierName: offer.supplierName,
      initialQuantity: offer.initialQuantity ?? offer.offeredQuantity,
      currentQuantity: offer.offeredQuantity,
      pendingQuantity: offer.pendingQuantity,
    })
    changesByPool.set(offer.poolId, list)
  }
  /* Total committed cuma dari status yang dihitung komitmen. */
  const committedByPool = new Map<string, number>()
  for (const offer of offerRows) {
    if (!(COMMITTED_OFFER_STATUSES as readonly string[]).includes(offer.status)) continue
    committedByPool.set(offer.poolId, (committedByPool.get(offer.poolId) ?? 0) + offer.committedQuantity)
  }
  for (const row of serviceRequestRows) ensurePool(row.poolId).serviceRequestCount += 1
  for (const row of quotationRows) {
    if (row.status === 'submitted') ensurePool(row.poolId).pendingQuotationCount += 1
  }
  const assignmentsByRequest = new Map<string, number>()
  for (const row of assignmentRows) {
    if (!(ACTIVE_SERVICE_ASSIGNMENT_STATUSES as readonly string[]).includes(row.status)) continue
    assignmentsByRequest.set(row.requestId, (assignmentsByRequest.get(row.requestId) ?? 0) + 1)
  }

  return c.json({
    data: rows.map((row) => ({
      ...row,
      serviceAssignmentCount: assignmentsByRequest.get(row.id) ?? 0,
      ...ensurePool(row.poolId),
      committedQuantity: committedByPool.get(row.poolId) ?? 0,
      offerChanges: changesByPool.get(row.poolId) ?? [],
    })),
  })
})

/* Schema lokal RFQ versi lengkap (alamat, wilayah, assignment provider). */
const createRequestSchema = z.object({
  title: z.string().trim().min(3).max(160),
  targetQuantity: z.number().positive(),
  minRequestQuantity: z.number().positive(),
  unit: z.string().trim().min(1).max(16),
  targetPriceMin: z.number().positive().optional(),
  targetPriceMax: z.number().positive().optional(),
  qualitySpecification: z.record(z.string(), z.string()).default({ grade: 'A' }),
  deliveryAddress: deliveryAddressInputSchema,
  saveAddress: z.boolean().default(false),
  provinceCode: z.string().min(1).max(10),
  regencyCode: z.string().min(1).max(10),
  districtCode: z.string().min(1).max(10),
  useServiceProvider: z.boolean(),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  requiredServices: z.array(z.string()).default([]),
  notes: z.string().max(2000).optional(),
  assignments: z.array(z.object({ serviceType: z.string().min(1), providerProfileId: z.string().uuid(), requiredSchedule: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() })).default([]),
})

/* Bikin RFQ: validasi bisnis dulu, baru tulis DB. */
buyerRequestRoutes.post('/', zValidator('json', createRequestSchema, (result, c) => {
  if (!result.success) return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Data permintaan tidak valid.', fields: {} } }, 400)
}), async (c) => {
  const body = c.req.valid('json')
  if (body.minRequestQuantity > body.targetQuantity) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Minimum quantity tidak boleh melebihi target quantity.' } }, 400)
  }
  if (body.minRequestQuantity < minimumOfferFloor(body.targetQuantity)) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Minimum penawaran minimal 5% dari target.' } }, 400)
  }
  if (body.deadline < shiftDate(new Date().toISOString().slice(0, 10), MIN_DEADLINE_DAYS)) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: `tenggat minimal H-${MIN_DEADLINE_DAYS} dari hari ini.` } }, 400)
  }
  if (body.assignments.some((item) => item.requiredSchedule && item.requiredSchedule > body.deadline)) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Jadwal layanan tidak boleh melewati tenggat request.' } }, 400)
  }
  if (body.targetPriceMin && body.targetPriceMax && body.targetPriceMin > body.targetPriceMax) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Target harga minimum tidak boleh melebihi maksimum.' } }, 400)
  }

  /* Wilayah dan alamat divalidasi lewat API eksternal, kalau down balas 502. */
  let deliveryAddress
  let supplierRegion
  try {
    supplierRegion = await resolveSupplierRegion(body.provinceCode, body.regencyCode, body.districtCode)
    deliveryAddress = await resolveDeliveryAddress(body.deliveryAddress)
  } catch (error) {
    if (!(error instanceof WilayahUnavailableError)) throw error
    return c.json({ error: { code: 'WILAYAH_UNAVAILABLE', message: error.message } }, 502)
  }
  if (!supplierRegion) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Relasi provinsi, kabupaten, dan kecamatan tidak valid.' } }, 400)
  }
  const [province, regency, district] = supplierRegion
  if (!deliveryAddress) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Wilayah alamat pengiriman tidak valid.' } }, 400)
  }
  const destination = publicDestination(deliveryAddress)

  if (body.useServiceProvider && body.assignments.length === 0) {
    return c.json({ error: { code: 'VALIDATION_ERROR', message: 'Pilih minimal satu Service Provider.' } }, 400)
  }
  /* Satu kategori layanan maksimal satu provider. */
  const assignmentsToSave = body.useServiceProvider ? body.assignments : []
  const assignedServiceTypes = new Set<string>()
  for (const assignment of assignmentsToSave) {
    if (assignedServiceTypes.has(assignment.serviceType)) {
      return c.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Satu kategori layanan hanya boleh memilih satu perusahaan.' } },
        400,
      )
    }
    assignedServiceTypes.add(assignment.serviceType)
  }

  const user = c.get('user')!
  const profile = await db.select().from(buyerProfiles).where(eq(buyerProfiles.userId, user.id)).limit(1)
  if (!profile[0]) return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil buyer tidak ditemukan.' } }, 404)

  /* Cek provider yang dipilih masih aktif dan memang nawarin layanan itu. */
  const activeProviders = assignmentsToSave.length
    ? await db
        .selectDistinct({
          id: serviceProviderProfiles.id,
          type: serviceOfferings.serviceType,
          role: users.role,
          accountStatus: users.accountStatus,
        })
        .from(serviceProviderProfiles)
        .innerJoin(serviceOfferings, eq(serviceOfferings.providerProfileId, serviceProviderProfiles.id))
        .innerJoin(users, eq(serviceProviderProfiles.userId, users.id))
        .where(
          and(
            inArray(serviceProviderProfiles.id, assignmentsToSave.map((item) => item.providerProfileId)),
            eq(serviceOfferings.status, 'active'),
            eq(users.role, 'service_provider'),
            eq(users.accountStatus, 'active'),
          ),
        )
    : []
  for (const assignment of assignmentsToSave) {
    if (!activeProviders.some((provider) => provider.id === assignment.providerProfileId && provider.type === assignment.serviceType)) {
      return c.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Perusahaan atau kategori layanan tidak aktif atau bukan Service Provider.' } },
        400,
      )
    }
  }

  /* Request, pool, assignment, dan service request dibuat atomik. */
  const created = await db.transaction(async (tx) => {
    const requiredServices = [
      ...new Set([
        ...body.requiredServices.map((item) => item.trim()).filter(Boolean),
        ...assignmentsToSave.map((assignment) => assignment.serviceType),
      ]),
    ]
    const requestRows = await tx.insert(buyerRequests).values({
      buyerProfileId: profile[0].id,
      title: body.title,
      targetQuantity: body.targetQuantity,
      minRequestQuantity: body.minRequestQuantity,
      unit: body.unit,
      targetPriceMin: body.targetPriceMin,
      targetPriceMax: body.targetPriceMax,
      qualitySpecification: body.qualitySpecification,
      destination,
      deliveryAddress,
      regionProvinceCode: province.code,
      regionRegencyCode: regency.code,
      regionDistrictCode: district.code,
      useServiceProvider: body.useServiceProvider,
      deadline: body.deadline,
      requiredServices,
      notes: body.notes,
      status: 'open',
    }).$returningId()
    const requestId = requestRows[0].id
    const poolRows = await tx
      .insert(panenPools)
      .values({ buyerRequestId: requestId, status: 'open', intakeOpen: true })
      .$returningId()
    const poolId = poolRows[0].id
    for (const assignment of assignmentsToSave) {
      await tx.insert(requestServiceAssignments).values({
        buyerRequestId: requestId,
        serviceType: assignment.serviceType,
        providerProfileId: assignment.providerProfileId,
        status: 'assigned',
      })
      /**
       * Konsolidasi alur: layanan yang dipilih saat RFQ dibuat langsung menjadi
       * permintaan layanan yang bisa di-quote Provider, sehingga Buyer tidak
       * perlu membuat permintaan terpisah di modul lain.
       */
      const draft = buildAutoServiceRequestDraft({
        title: body.title,
        serviceType: assignment.serviceType,
        targetQuantity: body.targetQuantity,
        unit: body.unit,
        destination,
        regionNames: [district.name, regency.name, province.name],
        notes: body.notes,
        deadline: body.deadline,
        requiredSchedule:
          assignment.requiredSchedule ??
          defaultServiceSchedule(body.deadline, assignment.serviceType, new Date().toISOString().slice(0, 10)),
      })
      await tx.insert(serviceRequests).values({
        panenPoolId: poolId,
        buyerProfileId: profile[0].id,
        serviceType: draft.serviceType,
        location: draft.location,
        requiredSchedule: draft.requiredSchedule,
        scope: draft.scope,
        status: 'requested',
      })
    }
    /* Simpan alamat ke buku alamat, yang pertama otomatis jadi default. */
    if (body.saveAddress) {
      const [existing] = await tx
        .select({ id: buyerAddresses.id })
        .from(buyerAddresses)
        .where(eq(buyerAddresses.buyerProfileId, profile[0].id))
        .limit(1)
      await tx.insert(buyerAddresses).values({
        buyerProfileId: profile[0].id,
        label: defaultAddressLabel(deliveryAddress),
        address: deliveryAddress,
        isDefault: !existing,
      })
    }
    return { requestId, poolId }
  })

  return c.json({ data: created }, 201)
})

/* Buat group chat: buyer, supplier yang offer-nya aktif, dan provider yang di-assign. */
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
    .where(
      and(
        eq(supplierOffers.panenPoolId, poolRows[0].id),
        inArray(supplierOffers.status, [...CHAT_ELIGIBLE_OFFER_STATUSES]),
      ),
    )
  if (offerRows.length === 0) {
    return c.json(
      {
        error: {
          code: 'NO_ELIGIBLE_SUPPLIER_OFFERS',
          message: 'Chat membutuhkan minimal satu pengajuan Supplier yang masih aktif (pending atau accepted).',
        },
      },
      409,
    )
  }
  const supplierProfileIds = [...new Set(offerRows.map((row) => row.supplierProfileId))]
  const supplierUsers = await db
    .select({ userId: supplierProfiles.userId })
    .from(supplierProfiles)
    .where(inArray(supplierProfiles.id, supplierProfileIds))

  const providerUsers = await db
    .select({ userId: serviceProviderProfiles.userId })
    .from(requestServiceAssignments)
    .innerJoin(
      serviceProviderProfiles,
      eq(requestServiceAssignments.providerProfileId, serviceProviderProfiles.id),
    )
    .where(
      and(
        eq(requestServiceAssignments.buyerRequestId, requestId),
        inArray(requestServiceAssignments.status, [...ACTIVE_SERVICE_ASSIGNMENT_STATUSES]),
      ),
    )

  /* Boleh lebih dari satu grup per request, judulnya dikasih nomor urut. */
  const existingChats = await db
    .select({ id: groupChats.id })
    .from(groupChats)
    .where(eq(groupChats.buyerRequestId, requestId))
  const sequence = existingChats.length + 1
  const title =
    sequence === 1
      ? `${requestRows[0].title} - Group Chat`
      : `${requestRows[0].title} - Group Chat ${sequence}`

  const chatId = await db.transaction(async (tx) => {
    const chatRows = await tx
      .insert(groupChats)
      .values({
        buyerRequestId: requestId,
        panenPoolId: poolRows[0].id,
        title,
        createdByUserId: user.id,
      })
      .$returningId()
    const createdChatId = chatRows[0].id
    await tx.insert(groupChatMembers).values({
      chatId: createdChatId,
      userId: user.id,
      memberRole: 'buyer',
    })
    for (const supplier of supplierUsers) {
      await tx.insert(groupChatMembers).values({
        chatId: createdChatId,
        userId: supplier.userId,
        memberRole: 'supplier',
      })
    }
    const providerUserIds = [...new Set(providerUsers.map((row) => row.userId))]
    for (const providerUserId of providerUserIds) {
      if (providerUserId === user.id) continue
      await tx.insert(groupChatMembers).values({
        chatId: createdChatId,
        userId: providerUserId,
        memberRole: 'service_provider',
      })
    }
    return createdChatId
  })

  return c.json({ data: { id: chatId, title } }, 201)
})

/* Detail satu RFQ: pool, assignment, quotation, booking, dan chat. */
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
    .orderBy(requestServiceAssignments.serviceType)
  const quotationRows = pool[0]
    ? await db
        .select({
          id: serviceQuotations.id,
          serviceType: serviceRequests.serviceType,
          providerName: serviceProviderProfiles.companyName,
          providerProfileId: serviceQuotations.providerProfileId,
          providerUserId: serviceProviderProfiles.userId,
          serviceRequestId: serviceQuotations.serviceRequestId,
          price: serviceQuotations.price,
          currency: serviceQuotations.currency,
          costBreakdown: serviceQuotations.costBreakdown,
          scopeOfWork: serviceQuotations.scopeOfWork,
          proposedSchedule: serviceQuotations.proposedSchedule,
          validUntil: serviceQuotations.validUntil,
          notes: serviceQuotations.notes,
          status: serviceQuotations.status,
          createdAt: serviceQuotations.createdAt,
        })
        .from(serviceQuotations)
        .innerJoin(serviceRequests, eq(serviceQuotations.serviceRequestId, serviceRequests.id))
        .innerJoin(serviceProviderProfiles, eq(serviceQuotations.providerProfileId, serviceProviderProfiles.id))
        .where(eq(serviceRequests.panenPoolId, pool[0].id))
        .orderBy(desc(serviceQuotations.createdAt))
    : []
  const quotationPreviews = await getProfilePreviews(
    quotationRows.map((quotation) => quotation.providerUserId),
  )
  const quotations: QuotationSummaryDto[] = quotationRows.map((quotation) => ({
    id: quotation.id,
    serviceType: quotation.serviceType,
    providerName: quotation.providerName,
    providerProfileId: quotation.providerProfileId,
    providerUserId: quotation.providerUserId,
    providerProfile: quotationPreviews.get(quotation.providerUserId) ?? null,
    serviceRequestId: quotation.serviceRequestId,
    price: quotation.price,
    currency: quotation.currency,
    costBreakdown: quotation.costBreakdown ?? null,
    scopeOfWork: quotation.scopeOfWork ?? null,
    proposedSchedule: quotation.proposedSchedule ?? null,
    validUntil: quotation.validUntil ?? null,
    notes: quotation.notes ?? null,
    status: quotation.status,
    createdAt: quotation.createdAt ? new Date(quotation.createdAt).toISOString() : undefined,
    costPayer: 'buyer',
    separateFromHarvestPrice: true,
  }))
  const poolServiceRequests = pool[0]
    ? await listServiceRequests({ poolId: pool[0].id, buyerProfileId: profile[0]?.id ?? '' })
    : []
  const poolBookings = pool[0]
    ? await listBookingSummaries({ panenPoolId: pool[0].id, buyerProfileId: profile[0]?.id ?? '' })
    : []
  const chats = await db
    .select({
      id: groupChats.id,
      title: groupChats.title,
      status: groupChats.status,
      createdAt: groupChats.createdAt,
    })
    .from(groupChats)
    .where(eq(groupChats.buyerRequestId, id))
    .orderBy(desc(groupChats.createdAt))
  return c.json({
    data: {
      request: requestRows[0],
      summary,
      assignments,
      quotations,
      serviceRequests: poolServiceRequests,
      bookings: poolBookings,
      serviceCostPolicy: { payer: 'buyer', separateFromHarvestPrice: true },
      chats,
    },
  })
})

/* Belum diimplementasi, balikin stub. */
buyerRequestRoutes.patch('/:id', (c) =>
  notImplemented(c, 'Fase 4', 'Ubah RFQ sesuai status belum diaktifkan (P4.4).'),
)

/* Tutup RFQ: stop intake, row di-lock FOR UPDATE biar aman dari race. */
buyerRequestRoutes.post('/:id/close', async (c) => {
  const id = c.req.param('id')
  const user = c.get('user')!
  const profile = await db.select().from(buyerProfiles).where(eq(buyerProfiles.userId, user.id)).limit(1)
  if (!profile[0]) return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil buyer tidak ditemukan.' } }, 404)

  try {
    const result = await db.transaction(async (tx) => {
      const requestRows = await tx
        .select()
        .from(buyerRequests)
        .where(and(eq(buyerRequests.id, id), eq(buyerRequests.buyerProfileId, profile[0].id)))
        .limit(1)
        .for('update')
      const request = requestRows[0]
      if (!request) throw new BuyerHttpError(404, 'NOT_FOUND', 'Permintaan tidak ditemukan.')
      if (request.status !== 'open' && request.status !== 'partially_fulfilled') {
        throw new BuyerHttpError(409, 'INVALID_STATUS', 'Permintaan sudah ditutup atau selesai.')
      }

      const poolRows = await tx
        .select()
        .from(panenPools)
        .where(eq(panenPools.buyerRequestId, id))
        .limit(1)
        .for('update')
      const pool = poolRows[0]
      if (pool?.closedAt) {
        throw new BuyerHttpError(
          409,
          'CLOSED_TRANSACTION',
          'Transaksi sudah ditutup dan tidak dapat diubah.',
        )
      }

      await tx.update(buyerRequests).set({ status: 'closed' }).where(eq(buyerRequests.id, id))
      if (pool) {
        const poolStatus = ['completed', 'cancelled'].includes(pool.status) ? pool.status : 'intake_closed'
        await tx
          .update(panenPools)
          .set({ status: poolStatus, intakeOpen: false })
          .where(eq(panenPools.id, pool.id))
      }
      return { ok: true, status: 'closed' as const }
    })
    return c.json({ data: result })
  } catch (error) {
    return respondBuyerError(c, error)
  }
})
