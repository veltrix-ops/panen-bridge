/** Query PanenProof: detail batch pasokan + hasil inspeksi QC, plus rekap per PanenPool. */
import { desc, eq, inArray, type SQL } from 'drizzle-orm'
import {
  computePoolTotals,
  passRate,
  type BatchQuantityRow,
  type OfferQuantityRow,
} from '../../shared/quantities.js'
import type {
  InspectionDto,
  PanenProofDto,
  SupplyBatchDetailDto,
} from '../../shared/dto.js'
import { db } from '../db/client.js'
import {
  buyerRequests,
  panenPools,
  qualityInspections,
  serviceProviderProfiles,
  supplierOffers,
  supplierProfiles,
  supplyBatches,
  users,
} from '../db/schema.js'
import { getPoolSummary } from './poolSummary.js'
import { getProfilePreviews } from './profiles.js'

type BatchRow = Awaited<ReturnType<typeof selectBatchRows>>[number]

/** query dasar batch lengkap dengan supplier, offer, pool, dan request-nya */
function batchBaseQuery() {
  return db
    .select({
      id: supplyBatches.id,
      code: supplyBatches.batchCode,
      status: supplyBatches.status,
      expectedQuantity: supplyBatches.expectedQuantity,
      receivedQuantity: supplyBatches.receivedQuantity,
      receivedAt: supplyBatches.receivedAt,
      location: supplyBatches.location,
      packagingCondition: supplyBatches.packagingCondition,
      photos: supplyBatches.photos,
      supplierProfileId: supplyBatches.supplierProfileId,
      supplierUserId: supplierProfiles.userId,
      supplierName: supplierProfiles.supplierName,
      supplierLocation: supplierProfiles.location,
      supplierOfferId: supplyBatches.supplierOfferId,
      offerStatus: supplierOffers.status,
      offerCommittedQuantity: supplierOffers.committedQuantity,
      panenPoolId: supplyBatches.panenPoolId,
      requestId: buyerRequests.id,
      requestTitle: buyerRequests.title,
      unit: buyerRequests.unit,
    })
    .from(supplyBatches)
    .innerJoin(supplierProfiles, eq(supplyBatches.supplierProfileId, supplierProfiles.id))
    .innerJoin(supplierOffers, eq(supplyBatches.supplierOfferId, supplierOffers.id))
    .innerJoin(panenPools, eq(supplyBatches.panenPoolId, panenPools.id))
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
}

function selectBatchRows(condition: SQL) {
  return batchBaseQuery().where(condition).orderBy(supplyBatches.batchCode)
}

/** Ambil inspeksi banyak batch sekaligus (hindari N+1), urut dari yang terbaru. */
async function loadInspections(batchIds: string[]): Promise<Map<string, InspectionDto[]>> {
  const result = new Map<string, InspectionDto[]>()
  if (batchIds.length === 0) return result

  const rows = await db
    .select({
      id: qualityInspections.id,
      supplyBatchId: qualityInspections.supplyBatchId,
      serviceBookingId: qualityInspections.serviceBookingId,
      inspectorUserId: qualityInspections.inspectorUserId,
      inspectionDate: qualityInspections.inspectionDate,
      standardSnapshot: qualityInspections.standardSnapshot,
      passedQuantity: qualityInspections.passedQuantity,
      rejectedQuantity: qualityInspections.rejectedQuantity,
      result: qualityInspections.result,
      grade: qualityInspections.grade,
      photos: qualityInspections.photos,
      notes: qualityInspections.notes,
      status: qualityInspections.status,
      createdAt: qualityInspections.createdAt,
      inspectorName: users.name,
      inspectorCompany: serviceProviderProfiles.companyName,
    })
    .from(qualityInspections)
    .innerJoin(users, eq(qualityInspections.inspectorUserId, users.id))
    .leftJoin(serviceProviderProfiles, eq(serviceProviderProfiles.userId, users.id))
    .where(inArray(qualityInspections.supplyBatchId, batchIds))
    .orderBy(desc(qualityInspections.inspectionDate), desc(qualityInspections.createdAt))

  const inspectorPreviews = await getProfilePreviews(
    rows.map((row) => row.inspectorUserId),
  )

  for (const row of rows) {
    const list = result.get(row.supplyBatchId) ?? []
    list.push({
      id: row.id,
      inspectionDate: new Date(row.inspectionDate).toISOString(),
      inspectorUserId: row.inspectorUserId,
      inspectorName: row.inspectorName,
      inspectorCompany: row.inspectorCompany ?? null,
      inspectorProfile: inspectorPreviews.get(row.inspectorUserId) ?? null,
      passedQuantity: row.passedQuantity,
      rejectedQuantity: row.rejectedQuantity,
      result: row.result ?? null,
      grade: row.grade ?? null,
      photos: row.photos ?? [],
      notes: row.notes ?? null,
      status: row.status,
      standardSnapshot: row.standardSnapshot ?? null,
      serviceBookingId: row.serviceBookingId ?? null,
      createdAt: new Date(row.createdAt).toISOString(),
    })
    result.set(row.supplyBatchId, list)
  }
  return result
}

/** Rakit DTO batch: angka QC diambil dari inspeksi terbaru yang tidak di-void. */
async function buildBatchDetails(rows: BatchRow[]): Promise<SupplyBatchDetailDto[]> {
  const inspectionsByBatch = await loadInspections(rows.map((row) => row.id))
  const previews = await getProfilePreviews(rows.map((row) => row.supplierUserId))

  return rows.map((row) => {
    const inspections = inspectionsByBatch.get(row.id) ?? []
    const latest = inspections.find((inspection) => inspection.status !== 'voided')
    const passedQuantity = latest?.passedQuantity ?? 0
    const rejectedQuantity = latest?.rejectedQuantity ?? 0
    return {
      id: row.id,
      code: row.code,
      status: row.status,
      expectedQuantity: row.expectedQuantity ?? null,
      receivedQuantity: row.receivedQuantity,
      receivedAt: row.receivedAt ? new Date(row.receivedAt).toISOString() : null,
      location: row.location ?? null,
      packagingCondition: row.packagingCondition ?? null,
      photos: row.photos ?? [],
      supplierProfileId: row.supplierProfileId,
      supplierUserId: row.supplierUserId,
      supplierName: row.supplierName,
      supplierProfile: previews.get(row.supplierUserId) ?? null,
      supplierLocation: row.supplierLocation ?? null,
      supplierOfferId: row.supplierOfferId,
      offerStatus: row.offerStatus,
      offerCommittedQuantity: row.offerCommittedQuantity,
      panenPoolId: row.panenPoolId,
      requestId: row.requestId,
      requestTitle: row.requestTitle,
      unit: row.unit,
      passedQuantity,
      rejectedQuantity,
      passRate: passRate(passedQuantity, row.receivedQuantity),
      result: latest?.result ?? null,
      grade: latest?.grade ?? null,
      notes: latest?.notes ?? null,
      inspectionDate: latest?.inspectionDate ?? null,
      inspectorUserId: latest?.inspectorUserId ?? null,
      inspectorName: latest?.inspectorName ?? null,
      inspectorCompany: latest?.inspectorCompany ?? null,
      inspectorProfile: latest?.inspectorProfile ?? null,
      inspectionPhotos: latest?.photos ?? [],
      inspectionStatus: latest?.status ?? null,
      standardSnapshot: latest?.standardSnapshot ?? null,
      inspections,
    }
  })
}

/** detail satu batch, null kalau gak ada */
export async function getSupplyBatchDetail(batchId: string): Promise<SupplyBatchDetailDto | null> {
  const rows = await selectBatchRows(eq(supplyBatches.id, batchId))
  if (!rows[0]) return null
  const details = await buildBatchDetails(rows)
  return details[0] ?? null
}

/** semua batch milik satu supplier */
export async function listSupplierBatches(
  supplierProfileId: string,
): Promise<SupplyBatchDetailDto[]> {
  const rows = await selectBatchRows(eq(supplyBatches.supplierProfileId, supplierProfileId))
  return buildBatchDetails(rows)
}

/** riwayat inspeksi satu batch, termasuk yang voided */
export async function getBatchInspections(batchId: string): Promise<InspectionDto[]> {
  const map = await loadInspections([batchId])
  return map.get(batchId) ?? []
}

/** Paket bukti mutu satu pool: info request, total kuantitas, semua batch, dan mitra layanan. */
export async function getPanenProof(poolId: string): Promise<PanenProofDto | null> {
  const summary = await getPoolSummary(poolId)
  if (!summary) return null

  const requestRows = await db
    .select({
      qualitySpecification: buyerRequests.qualitySpecification,
      qualitySpecificationSnapshot: buyerRequests.qualitySpecificationSnapshot,
      notes: buyerRequests.notes,
    })
    .from(panenPools)
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .where(eq(panenPools.id, poolId))
    .limit(1)
  const requestExtra = requestRows[0]
  if (!requestExtra) return null

  const batchRows = await selectBatchRows(eq(supplyBatches.panenPoolId, poolId))
  const batches = await buildBatchDetails(batchRows)

  const offerQuantities: OfferQuantityRow[] = summary.offers.map((offer) => ({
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
  const totals = computePoolTotals({
    targetQuantity: summary.request.targetQuantity,
    offers: offerQuantities,
    batches: batchQuantities,
  })

  return {
    pool: summary.pool,
    request: {
      ...summary.request,
      qualitySpecification: requestExtra.qualitySpecification ?? {},
      qualitySpecificationSnapshot: requestExtra.qualitySpecificationSnapshot ?? null,
      notes: requestExtra.notes ?? null,
    },
    totals,
    batches,
    serviceAssignments: summary.serviceAssignments,
  }
}
