/** Query agregat buat dashboard admin: counter, antrian perlu perhatian, request terbaru, dan daftar user. */
import { count, desc, eq, inArray } from 'drizzle-orm'
import type {
  AdminAttentionDto,
  AdminOverviewDto,
  AdminRequestItemDto,
} from '../../shared/dto.js'
import { db } from '../db/client.js'
import {
  buyerProfiles,
  buyerRequests,
  panenPools,
  serviceBookings,
  serviceProviderProfiles,
  serviceQuotations,
  supplierOffers,
  supplierProfiles,
  users,
} from '../db/schema.js'
import { getDemoOverview } from './demoOverview.js'
import { listBookingSummaries } from './bookings.js'

/* Unwrap hasil count() jadi angka biasa. */
async function countRows(query: Promise<{ value: number }[]>): Promise<number> {
  const rows = await query
  return rows[0]?.value ?? 0
}

/* Angka hal yang nunggu aksi, di-query paralel. */
async function getAttention(): Promise<AdminAttentionDto> {
  const [pendingOffers, waitingQuotations, activeBookings, disputedBookings, pendingProviders] =
    await Promise.all([
      countRows(
        db
          .select({ value: count() })
          .from(supplierOffers)
          .where(inArray(supplierOffers.status, ['submitted', 'pending_approval'])),
      ),
      countRows(
        db
          .select({ value: count() })
          .from(serviceQuotations)
          .where(eq(serviceQuotations.status, 'submitted')),
      ),
      countRows(
        db
          .select({ value: count() })
          .from(serviceBookings)
          .where(inArray(serviceBookings.status, ['scheduled', 'in_progress', 'report_submitted'])),
      ),
      countRows(
        db
          .select({ value: count() })
          .from(serviceBookings)
          .where(eq(serviceBookings.status, 'disputed')),
      ),
      countRows(
        db
          .select({ value: count() })
          .from(serviceProviderProfiles)
          .where(inArray(serviceProviderProfiles.verificationStatus, ['unverified', 'pending'])),
      ),
    ])
  return { pendingOffers, waitingQuotations, activeBookings, disputedBookings, pendingProviders }
}

async function getRecentRequests(): Promise<AdminRequestItemDto[]> {
  const rows = await db
    .select({
      id: buyerRequests.id,
      title: buyerRequests.title,
      buyerCompanyName: buyerProfiles.companyName,
      status: buyerRequests.status,
      poolId: panenPools.id,
      poolStatus: panenPools.status,
      deadline: buyerRequests.deadline,
      createdAt: buyerRequests.createdAt,
    })
    .from(buyerRequests)
    .innerJoin(buyerProfiles, eq(buyerRequests.buyerProfileId, buyerProfiles.id))
    .leftJoin(panenPools, eq(panenPools.buyerRequestId, buyerRequests.id))
    .orderBy(desc(buyerRequests.createdAt))
    .limit(10)

  /* Offer diambil sekali buat semua pool lalu dihitung di memory, biar nggak N+1. */
  const poolIds = rows.map((row) => row.poolId).filter((id): id is string => Boolean(id))
  const offerRows = poolIds.length
    ? await db
        .select({ poolId: supplierOffers.panenPoolId, status: supplierOffers.status })
        .from(supplierOffers)
        .where(inArray(supplierOffers.panenPoolId, poolIds))
    : []
  const offerCounts = new Map<string, { total: number; pending: number }>()
  for (const offer of offerRows) {
    const bucket = offerCounts.get(offer.poolId) ?? { total: 0, pending: 0 }
    bucket.total += 1
    if (offer.status === 'submitted' || offer.status === 'pending_approval') bucket.pending += 1
    offerCounts.set(offer.poolId, bucket)
  }

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    buyerCompanyName: row.buyerCompanyName,
    status: row.status,
    poolStatus: row.poolStatus ?? null,
    deadline: row.deadline,
    createdAt: new Date(row.createdAt).toISOString(),
    offerCount: offerCounts.get(row.poolId ?? '')?.total ?? 0,
    pendingOfferCount: offerCounts.get(row.poolId ?? '')?.pending ?? 0,
  }))
}

/* Gabungin user dengan profil sesuai role-nya (buyer/supplier/provider). */
async function getUsers(): Promise<AdminOverviewDto['users']> {
  const [userRows, buyerRows, supplierRows, providerRows] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        accountStatus: users.accountStatus,
      })
      .from(users)
      .orderBy(users.name),
    db
      .select({
        userId: buyerProfiles.userId,
        companyName: buyerProfiles.companyName,
        verificationStatus: buyerProfiles.verificationStatus,
      })
      .from(buyerProfiles),
    db
      .select({
        userId: supplierProfiles.userId,
        companyName: supplierProfiles.supplierName,
        verificationStatus: supplierProfiles.verificationStatus,
      })
      .from(supplierProfiles),
    db
      .select({
        userId: serviceProviderProfiles.userId,
        companyName: serviceProviderProfiles.companyName,
        verificationStatus: serviceProviderProfiles.verificationStatus,
      })
      .from(serviceProviderProfiles),
  ])

  const profileByUser = new Map<
    string,
    { companyName: string; verificationStatus: string }
  >()
  for (const row of [...buyerRows, ...supplierRows, ...providerRows]) {
    profileByUser.set(row.userId, {
      companyName: row.companyName,
      verificationStatus: row.verificationStatus,
    })
  }

  return userRows.map((row) => ({
    ...row,
    companyName: profileByUser.get(row.id)?.companyName ?? null,
    verificationStatus: profileByUser.get(row.id)?.verificationStatus ?? null,
  }))
}

/* Entry point dashboard admin. */
export async function getAdminOverview(): Promise<AdminOverviewDto> {
  const [demo, attention, recentRequests, bookingRows, userRows] = await Promise.all([
    getDemoOverview(),
    getAttention(),
    getRecentRequests(),
    listBookingSummaries(),
    getUsers(),
  ])

  return {
    counts: demo.counts,
    attention,
    recentRequests,
    recentBookings: bookingRows.slice(0, 8).map((row) => ({
      id: row.id,
      requestTitle: row.requestTitle,
      serviceType: row.serviceType,
      buyerCompanyName: row.buyerCompanyName,
      providerName: row.providerName,
      status: row.status,
      schedule: row.schedule,
    })),
    users: userRows,
  }
}
