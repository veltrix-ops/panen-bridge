/** Rekap jumlah data lintas tabel buat cek kesehatan data demo. */
import { count, isNotNull } from 'drizzle-orm'
import type { DemoCountsDto, DemoSummaryDto } from '../../shared/dto.js'
import { db } from '../db/client.js'
import {
  buyerRequests,
  groupChatMembers,
  groupChatMessages,
  groupChats,
  panenPools,
  qualityInspections,
  ratings,
  regions,
  requestServiceAssignments,
  serviceBookings,
  serviceOfferings,
  serviceProviderProfiles,
  serviceQuotations,
  serviceRequests,
  supplierOffers,
  supplyBatches,
  users,
} from '../db/schema.js'
import { getPoolSummary } from './poolSummary.js'

// unwrap query count() jadi satu angka, default 0
async function countRows(query: Promise<{ value: number }[]>): Promise<number> {
  const rows = await query
  return rows[0]?.value ?? 0
}

/**
 * Repository ringkasan data demo lintas entitas.
 * Dipakai endpoint /api/demo/summary dan skrip verifikasi konsistensi.
 */
export async function getDemoOverview(): Promise<DemoSummaryDto> {
  // data demo cukup ambil satu pool sebagai sampel ringkasan
  const poolRows = await db.select({ id: panenPools.id }).from(panenPools).limit(1)
  const poolId = poolRows[0]?.id ?? null
  const summary = poolId ? await getPoolSummary(poolId) : null

  const roleRows = await db
    .select({ role: users.role, total: count() })
    .from(users)
    .groupBy(users.role)

  const usersByRole: Record<string, number> = {}
  for (const row of roleRows) usersByRole[row.role] = row.total

  const counts: DemoCountsDto = {
    usersByRole,
    regions: await countRows(db.select({ value: count() }).from(regions)),
    requests: await countRows(db.select({ value: count() }).from(buyerRequests)),
    pools: await countRows(db.select({ value: count() }).from(panenPools)),
    offers: await countRows(db.select({ value: count() }).from(supplierOffers)),
    batches: await countRows(db.select({ value: count() }).from(supplyBatches)),
    inspections: await countRows(db.select({ value: count() }).from(qualityInspections)),
    providers: await countRows(db.select({ value: count() }).from(serviceProviderProfiles)),
    offerings: await countRows(db.select({ value: count() }).from(serviceOfferings)),
    requestServiceAssignments: await countRows(
      db.select({ value: count() }).from(requestServiceAssignments),
    ),
    serviceRequests: await countRows(db.select({ value: count() }).from(serviceRequests)),
    quotations: await countRows(db.select({ value: count() }).from(serviceQuotations)),
    bookings: await countRows(db.select({ value: count() }).from(serviceBookings)),
    groupChats: await countRows(db.select({ value: count() }).from(groupChats)),
    groupChatMembers: await countRows(db.select({ value: count() }).from(groupChatMembers)),
    groupChatMessages: await countRows(db.select({ value: count() }).from(groupChatMessages)),
    ratings: await countRows(db.select({ value: count() }).from(ratings)),
    closedPools: await countRows(
      db.select({ value: count() }).from(panenPools).where(isNotNull(panenPools.closedAt)),
    ),
    closedBookings: await countRows(
      db.select({ value: count() }).from(serviceBookings).where(isNotNull(serviceBookings.closedAt)),
    ),
  }

  return { counts, poolId, summary }
}
