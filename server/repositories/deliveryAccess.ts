/** Penjaga privasi alamat: alamat lengkap buyer cuma buat supplier yang sudah commit. */
import { and, eq, inArray } from 'drizzle-orm'
import { db } from '../db/client.js'
import { buyerRequests, panenPools, supplierOffers, supplierProfiles } from '../db/schema.js'
import { COMMITTED_OFFER_STATUSES } from '../../shared/status.js'

// Return null kalau supplier belum punya offer berstatus komitmen di pool ini.
export async function committedDeliveryAddress(supplierUserId: string, poolId: string) {
  const rows = await db
    .select({ deliveryAddress: buyerRequests.deliveryAddress })
    .from(supplierOffers)
    .innerJoin(supplierProfiles, eq(supplierOffers.supplierProfileId, supplierProfiles.id))
    .innerJoin(panenPools, eq(supplierOffers.panenPoolId, panenPools.id))
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .where(
      and(
        eq(supplierProfiles.userId, supplierUserId),
        eq(supplierOffers.panenPoolId, poolId),
        inArray(supplierOffers.status, [...COMMITTED_OFFER_STATUSES]),
      ),
    )
    .limit(1)
  return rows[0]?.deliveryAddress ?? null
}
