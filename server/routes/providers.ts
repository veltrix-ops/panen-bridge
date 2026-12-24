import { Hono } from 'hono'
import { desc, eq } from 'drizzle-orm'
import { alias } from 'drizzle-orm/mysql-core'
import { requireAuth, requireRole } from '../middleware/auth'
import type { AppEnv } from '../types'
import { db } from '../db/client'
import {
  buyerRequests,
  commodities,
  panenPools,
  regions,
  requestServiceAssignments,
  serviceProviderProfiles,
} from '../db/schema'
import type { ProviderAssignmentDto } from '../../shared/dto'
import { notImplemented } from './helpers'

const provinceRegion = alias(regions, 'province_region')
const regencyRegion = alias(regions, 'regency_region')
const districtRegion = alias(regions, 'district_region')

/**
 * Fase 4 - tampilan penugasan layanan untuk dashboard Provider.
 * Detail penugasan/quotation penuh tetap mengikuti Fase 6.
 */
export const providerRoutes = new Hono<AppEnv>()

providerRoutes.use('*', requireAuth)

providerRoutes.get('/assignments', requireRole('service_provider'), async (c) => {
  const profileRows = await db
    .select()
    .from(serviceProviderProfiles)
    .where(eq(serviceProviderProfiles.userId, c.get('user')!.id))
    .limit(1)
  if (!profileRows[0]) {
    return c.json({ error: { code: 'PROFILE_NOT_FOUND', message: 'Profil provider tidak ditemukan.' } }, 404)
  }

  const rows = await db
    .select({
      id: requestServiceAssignments.id,
      serviceType: requestServiceAssignments.serviceType,
      status: requestServiceAssignments.status,
      createdAt: requestServiceAssignments.createdAt,
      requestId: buyerRequests.id,
      title: buyerRequests.title,
      commodity: commodities.name,
      targetQuantity: buyerRequests.targetQuantity,
      unit: buyerRequests.unit,
      destination: buyerRequests.destination,
      deadline: buyerRequests.deadline,
      requestStatus: buyerRequests.status,
      poolId: panenPools.id,
      poolStatus: panenPools.status,
      provinceCode: buyerRequests.regionProvinceCode,
      regencyCode: buyerRequests.regionRegencyCode,
      districtCode: buyerRequests.regionDistrictCode,
      provinceName: provinceRegion.name,
      regencyName: regencyRegion.name,
      districtName: districtRegion.name,
    })
    .from(requestServiceAssignments)
    .innerJoin(buyerRequests, eq(requestServiceAssignments.buyerRequestId, buyerRequests.id))
    .innerJoin(commodities, eq(buyerRequests.commodityId, commodities.id))
    .innerJoin(
      serviceProviderProfiles,
      eq(requestServiceAssignments.providerProfileId, serviceProviderProfiles.id),
    )
    .leftJoin(panenPools, eq(panenPools.buyerRequestId, buyerRequests.id))
    .leftJoin(provinceRegion, eq(buyerRequests.regionProvinceCode, provinceRegion.code))
    .leftJoin(regencyRegion, eq(buyerRequests.regionRegencyCode, regencyRegion.code))
    .leftJoin(districtRegion, eq(buyerRequests.regionDistrictCode, districtRegion.code))
    .where(eq(requestServiceAssignments.providerProfileId, profileRows[0].id))
    .orderBy(desc(requestServiceAssignments.createdAt))

  const data: ProviderAssignmentDto[] = rows.map((row) => ({
    ...row,
    createdAt: new Date(row.createdAt).toISOString(),
  }))
  return c.json({ data })
})

providerRoutes.get('/', (c) =>
  notImplemented(c, 'Fase 6', 'Direktori provider belum diambil dari database (P6.1–P6.3).'),
)

providerRoutes.get('/:id', (c) =>
  notImplemented(c, 'Fase 6', 'Detail provider dan layanan belum diambil dari database (P6.4).'),
)

providerRoutes.get('/:id/offerings', (c) =>
  notImplemented(c, 'Fase 6', 'Daftar layanan provider belum diambil dari database (P6.4).'),
)
