/** Sumber kebenaran angka PanenPool: request, offer, batch, inspeksi, dan totalnya. */
import { desc, eq, inArray } from 'drizzle-orm'
import { alias } from 'drizzle-orm/mysql-core'
import {
  computePoolTotals,
  type BatchQuantityRow,
  type OfferQuantityRow,
} from '../../shared/quantities.js'
import type {
  BatchBreakdownDto,
  OfferBreakdownDto,
  PoolSummaryDto,
  ServiceAssignmentDto,
} from '../../shared/dto.js'
import { db } from '../db/client.js'
import {
  buyerProfiles,
  buyerRequests,
  panenPools,
  qualityInspections,
  regions,
  requestServiceAssignments,
  serviceProviderProfiles,
  supplierOffers,
  supplierProfiles,
  supplyBatches,
} from '../db/schema.js'
import { getProfilePreviews } from './profiles.js'

// tabel regions di-join tiga kali, jadi butuh alias per level wilayah
const provinceRegion = alias(regions, 'province_region')
const regencyRegion = alias(regions, 'regency_region')
const districtRegion = alias(regions, 'district_region')

/**
 * Repository baca untuk satu PanenPool.
 * Semua angka turunan (committed/received/QC-passed) dihitung di sini dari
 * shared/quantities.ts sehingga KPI dan detail memakai sumber yang sama.
 */
export async function getPoolSummary(poolId: string): Promise<PoolSummaryDto | null> {
  const poolRows = await db
    .select({
      poolId: panenPools.id,
      poolStatus: panenPools.status,
      intakeOpen: panenPools.intakeOpen,
      closedAt: panenPools.closedAt,
      buyerUserId: buyerProfiles.userId,
      requestId: buyerRequests.id,
      title: buyerRequests.title,
      targetQuantity: buyerRequests.targetQuantity,
      unit: buyerRequests.unit,
      destination: buyerRequests.destination,
      deadline: buyerRequests.deadline,
      createdAt: buyerRequests.createdAt,
      requiredServices: buyerRequests.requiredServices,
      requestStatus: buyerRequests.status,
      minRequestQuantity: buyerRequests.minRequestQuantity,
      useServiceProvider: buyerRequests.useServiceProvider,
      provinceCode: buyerRequests.regionProvinceCode,
      regencyCode: buyerRequests.regionRegencyCode,
      districtCode: buyerRequests.regionDistrictCode,
      provinceName: provinceRegion.name,
      regencyName: regencyRegion.name,
      districtName: districtRegion.name,
    })
    .from(panenPools)
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .innerJoin(buyerProfiles, eq(buyerRequests.buyerProfileId, buyerProfiles.id))
    .leftJoin(provinceRegion, eq(buyerRequests.regionProvinceCode, provinceRegion.code))
    .leftJoin(regencyRegion, eq(buyerRequests.regionRegencyCode, regencyRegion.code))
    .leftJoin(districtRegion, eq(buyerRequests.regionDistrictCode, districtRegion.code))
    .where(eq(panenPools.id, poolId))
    .limit(1)

  const row = poolRows[0]
  if (!row) return null

  // provider yang ditugaskan untuk request ini
  const assignmentRows = await db
    .select({
      serviceType: requestServiceAssignments.serviceType,
      providerProfileId: requestServiceAssignments.providerProfileId,
      companyName: serviceProviderProfiles.companyName,
      status: requestServiceAssignments.status,
    })
    .from(requestServiceAssignments)
    .innerJoin(
      serviceProviderProfiles,
      eq(requestServiceAssignments.providerProfileId, serviceProviderProfiles.id),
    )
    .where(eq(requestServiceAssignments.buyerRequestId, row.requestId))
    .orderBy(requestServiceAssignments.serviceType)

  const serviceAssignments: ServiceAssignmentDto[] = assignmentRows

  const offerRows = await db
    .select({
      id: supplierOffers.id,
      supplierProfileId: supplierOffers.supplierProfileId,
      supplierUserId: supplierProfiles.userId,
      supplierName: supplierProfiles.supplierName,
      status: supplierOffers.status,
      offeredQuantity: supplierOffers.offeredQuantity,
      acceptedQuantity: supplierOffers.acceptedQuantity,
      committedQuantity: supplierOffers.committedQuantity,
      proposedPrice: supplierOffers.proposedPrice,
      rejectionReason: supplierOffers.rejectionReason,
      initialQuantity: supplierOffers.initialQuantity,
      pendingQuantity: supplierOffers.pendingQuantity,
      pendingPrice: supplierOffers.pendingPrice,
    })
    .from(supplierOffers)
    .innerJoin(supplierProfiles, eq(supplierOffers.supplierProfileId, supplierProfiles.id))
    .where(eq(supplierOffers.panenPoolId, poolId))
    .orderBy(supplierProfiles.supplierName)

  const batchRows = await db
    .select({
      id: supplyBatches.id,
      offerId: supplyBatches.supplierOfferId,
      code: supplyBatches.batchCode,
      supplierProfileId: supplyBatches.supplierProfileId,
      supplierUserId: supplierProfiles.userId,
      supplierName: supplierProfiles.supplierName,
      status: supplyBatches.status,
      receivedQuantity: supplyBatches.receivedQuantity,
    })
    .from(supplyBatches)
    .innerJoin(supplierProfiles, eq(supplyBatches.supplierProfileId, supplierProfiles.id))
    .where(eq(supplyBatches.panenPoolId, poolId))
    .orderBy(supplyBatches.batchCode)

  // preview profil diambil sekaligus biar nggak N+1 query
  const previews = await getProfilePreviews([
    row.buyerUserId,
    ...offerRows.map((offer) => offer.supplierUserId),
  ])

  // inArray dengan list kosong dihindari, jadi skip query kalau belum ada batch
  const batchIds = batchRows.map((batch) => batch.id)
  const inspectionRows = batchIds.length
    ? await db
        .select({
          batchId: qualityInspections.supplyBatchId,
          passedQuantity: qualityInspections.passedQuantity,
          rejectedQuantity: qualityInspections.rejectedQuantity,
          result: qualityInspections.result,
          status: qualityInspections.status,
          inspectionDate: qualityInspections.inspectionDate,
        })
        .from(qualityInspections)
        .where(inArray(qualityInspections.supplyBatchId, batchIds))
        .orderBy(desc(qualityInspections.inspectionDate))
    : []

  // sudah diurutkan terbaru dulu: yang pertama ketemu per batch = inspeksi terakhir, yang voided diabaikan
  const latestInspection = new Map<string, (typeof inspectionRows)[number]>()
  for (const inspection of inspectionRows) {
    if (inspection.status === 'voided') continue
    if (!latestInspection.has(inspection.batchId)) latestInspection.set(inspection.batchId, inspection)
  }

  // offerId disimpan di samping DTO buat grouping, tapi nggak ikut dikirim ke client
  const batchesWithOffer = batchRows.map((batch) => {
    const inspection = latestInspection.get(batch.id)
    const dto: BatchBreakdownDto = {
      id: batch.id,
      code: batch.code,
      supplierProfileId: batch.supplierProfileId,
      supplierUserId: batch.supplierUserId,
      supplierName: batch.supplierName,
      status: batch.status,
      receivedQuantity: batch.receivedQuantity,
      passedQuantity: inspection?.passedQuantity ?? 0,
      rejectedQuantity: inspection?.rejectedQuantity ?? 0,
      result: inspection?.result ?? null,
    }
    return { offerId: batch.offerId, dto }
  })
  const batches: BatchBreakdownDto[] = batchesWithOffer.map((entry) => entry.dto)

  // angka per offer = jumlah dari semua batch miliknya
  const offers: OfferBreakdownDto[] = offerRows.map((offer) => {
    const ownBatches = batchesWithOffer
      .filter((entry) => entry.offerId === offer.id)
      .map((entry) => entry.dto)
    return {
      id: offer.id,
      supplierProfileId: offer.supplierProfileId,
      supplierUserId: offer.supplierUserId,
      supplierName: offer.supplierName,
      supplierProfile: previews.get(offer.supplierUserId) ?? null,
      status: offer.status,
      offeredQuantity: offer.offeredQuantity,
      acceptedQuantity: offer.acceptedQuantity,
      committedQuantity: offer.committedQuantity,
      proposedPrice: offer.proposedPrice,
      rejectionReason: offer.rejectionReason,
      initialQuantity: offer.initialQuantity,
      pendingQuantity: offer.pendingQuantity,
      pendingPrice: offer.pendingPrice,
      receivedQuantity: ownBatches.reduce((total, batch) => total + batch.receivedQuantity, 0),
      passedQuantity: ownBatches.reduce((total, batch) => total + batch.passedQuantity, 0),
      rejectedQuantity: ownBatches.reduce((total, batch) => total + batch.rejectedQuantity, 0),
    }
  })

  const offerQuantities: OfferQuantityRow[] = offers.map((offer) => ({
    offeredQuantity: offer.offeredQuantity,
    acceptedQuantity: offer.acceptedQuantity,
    committedQuantity: offer.committedQuantity,
    status: offer.status,
  }))

  const batchQuantities: BatchQuantityRow[] = batches.map((batch) => ({
    receivedQuantity: batch.receivedQuantity,
    passedQuantity: batch.passedQuantity,
    rejectedQuantity: batch.rejectedQuantity,
  }))

  // total pool dihitung pakai fungsi shared biar sama persis dengan logic di tempat lain
  const totals = computePoolTotals({
    targetQuantity: row.targetQuantity,
    offers: offerQuantities,
    batches: batchQuantities,
  })

  return {
    request: {
      id: row.requestId,
      title: row.title,
      targetQuantity: row.targetQuantity,
      unit: row.unit,
      destination: row.destination,
      deadline: row.deadline,
      createdAt: row.createdAt.toISOString(),
      requiredServices: row.requiredServices,
      status: row.requestStatus,
      minRequestQuantity: row.minRequestQuantity,
      useServiceProvider: row.useServiceProvider,
      provinceCode: row.provinceCode,
      regencyCode: row.regencyCode,
      districtCode: row.districtCode,
      provinceName: row.provinceName,
      regencyName: row.regencyName,
      districtName: row.districtName,
      serviceCostPayer: 'buyer',
      buyerUserId: row.buyerUserId,
      buyerProfile: previews.get(row.buyerUserId) ?? null,
    },
    pool: {
      id: row.poolId,
      status: row.poolStatus,
      intakeOpen: row.intakeOpen,
      closedAt: row.closedAt ? row.closedAt.toISOString() : null,
    },
    totals,
    offers,
    batches,
    serviceAssignments,
  }
}
