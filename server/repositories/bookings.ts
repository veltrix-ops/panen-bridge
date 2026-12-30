// Query layer booking layanan: join banyak tabel lalu dibentuk jadi DTO.
import { and, desc, eq, inArray, type SQL } from 'drizzle-orm'
import type {
  ServiceBookingDetailDto,
  ServiceBookingSummaryDto,
  ServiceReportDto,
} from '../../shared/dto.js'
import { db } from '../db/client.js'
import { canViewContact } from './profiles.js'
import {
  buyerProfiles,
  buyerRequests,
  panenPools,
  serviceBookings,
  serviceProviderProfiles,
  serviceQuotations,
  serviceReports,
  serviceRequests,
  users,
} from '../db/schema.js'

// Semua timestamp keluar API dalam format ISO.
const iso = (value: Date | string) => new Date(value).toISOString()

// Base query dipakai ulang oleh list dan detail, tinggal tambah where.
function bookingSummaryQuery() {
  return db
    .select({
      id: serviceBookings.id,
      serviceRequestId: serviceBookings.serviceRequestId,
      serviceQuotationId: serviceBookings.serviceQuotationId,
      providerProfileId: serviceBookings.providerProfileId,
      providerUserId: serviceProviderProfiles.userId,
      providerName: serviceProviderProfiles.companyName,
      buyerProfileId: serviceBookings.buyerProfileId,
      buyerUserId: buyerProfiles.userId,
      buyerCompanyName: buyerProfiles.companyName,
      panenPoolId: serviceBookings.panenPoolId,
      serviceType: serviceRequests.serviceType,
      location: serviceRequests.location,
      schedule: serviceBookings.schedule,
      status: serviceBookings.status,
      paymentStatus: serviceBookings.paymentStatus,
      closedAt: serviceBookings.closedAt,
      createdAt: serviceBookings.createdAt,
      updatedAt: serviceBookings.updatedAt,
      quotationPrice: serviceQuotations.price,
      currency: serviceQuotations.currency,
      requestId: buyerRequests.id,
      requestTitle: buyerRequests.title,
      targetQuantity: buyerRequests.targetQuantity,
      unit: buyerRequests.unit,
      destination: buyerRequests.destination,
      poolStatus: panenPools.status,
      requestStatus: buyerRequests.status,
    })
    .from(serviceBookings)
    .innerJoin(serviceRequests, eq(serviceBookings.serviceRequestId, serviceRequests.id))
    .innerJoin(serviceQuotations, eq(serviceBookings.serviceQuotationId, serviceQuotations.id))
    .innerJoin(
      serviceProviderProfiles,
      eq(serviceBookings.providerProfileId, serviceProviderProfiles.id),
    )
    .innerJoin(buyerProfiles, eq(serviceBookings.buyerProfileId, buyerProfiles.id))
    .innerJoin(panenPools, eq(serviceBookings.panenPoolId, panenPools.id))
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
}

/** Row DB ke DTO ringkasan. */
function mapBookingSummary(row: Awaited<ReturnType<typeof bookingSummaryQuery>>[number]): ServiceBookingSummaryDto {
  return {
    id: row.id,
    serviceRequestId: row.serviceRequestId,
    serviceQuotationId: row.serviceQuotationId,
    providerProfileId: row.providerProfileId,
    providerUserId: row.providerUserId,
    providerName: row.providerName,
    buyerProfileId: row.buyerProfileId,
    buyerUserId: row.buyerUserId,
    buyerCompanyName: row.buyerCompanyName,
    panenPoolId: row.panenPoolId,
    serviceType: row.serviceType,
    location: row.location,
    schedule: row.schedule ?? null,
    status: row.status,
    paymentStatus: row.paymentStatus ?? null,
    closedAt: row.closedAt ? iso(row.closedAt) : null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
    quotationPrice: row.quotationPrice,
    currency: row.currency,
    requestId: row.requestId,
    requestTitle: row.requestTitle,
    targetQuantity: row.targetQuantity,
    unit: row.unit,
    destination: row.destination,
    poolStatus: row.poolStatus,
    requestStatus: row.requestStatus,
  }
}

/** List booking dengan filter opsional, terbaru di atas. */
export async function listBookingSummaries(
  filters: {
    buyerProfileId?: string
    providerProfileId?: string
    panenPoolId?: string
    serviceRequestId?: string
    status?: string
  } = {},
): Promise<ServiceBookingSummaryDto[]> {
  const conditions: SQL[] = []
  if (filters.buyerProfileId) conditions.push(eq(serviceBookings.buyerProfileId, filters.buyerProfileId))
  if (filters.providerProfileId) {
    conditions.push(eq(serviceBookings.providerProfileId, filters.providerProfileId))
  }
  if (filters.panenPoolId) conditions.push(eq(serviceBookings.panenPoolId, filters.panenPoolId))
  if (filters.serviceRequestId) {
    conditions.push(eq(serviceBookings.serviceRequestId, filters.serviceRequestId))
  }
  if (filters.status) conditions.push(eq(serviceBookings.status, filters.status as never))

  const rows = await bookingSummaryQuery()
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(serviceBookings.createdAt))
  return rows.map(mapBookingSummary)
}

/** Ambil booking untuk banyak service request sekaligus (hindari N+1). */
export async function loadBookingSummariesByRequestIds(
  requestIds: string[],
): Promise<Map<string, ServiceBookingSummaryDto>> {
  const result = new Map<string, ServiceBookingSummaryDto>()
  if (requestIds.length === 0) return result
  const rows = await bookingSummaryQuery()
    .where(inArray(serviceBookings.serviceRequestId, requestIds))
    .orderBy(desc(serviceBookings.createdAt))
    // Sudah urut terbaru, jadi yang pertama ketemu per request yang dipakai.
  for (const row of rows) {
    if (!result.has(row.serviceRequestId)) result.set(row.serviceRequestId, mapBookingSummary(row))
  }
  return result
}

export async function getBookingSummary(id: string): Promise<ServiceBookingSummaryDto | null> {
  const rows = await bookingSummaryQuery().where(eq(serviceBookings.id, id)).limit(1)
  return rows[0] ? mapBookingSummary(rows[0]) : null
}

/** Laporan kerja satu booking plus nama pengirimnya. */
export async function getBookingReports(bookingId: string): Promise<ServiceReportDto[]> {
  const rows = await db
    .select({
      id: serviceReports.id,
      serviceBookingId: serviceReports.serviceBookingId,
      submittedBy: serviceReports.submittedBy,
      submittedByName: users.name,
      reportData: serviceReports.reportData,
      attachments: serviceReports.attachments,
      status: serviceReports.status,
      submittedAt: serviceReports.submittedAt,
      createdAt: serviceReports.createdAt,
    })
    .from(serviceReports)
    .innerJoin(users, eq(serviceReports.submittedBy, users.id))
    .where(eq(serviceReports.serviceBookingId, bookingId))
    .orderBy(desc(serviceReports.createdAt))

  return rows.map((row) => ({
    id: row.id,
    serviceBookingId: row.serviceBookingId,
    submittedBy: row.submittedBy,
    submittedByName: row.submittedByName,
    reportData: row.reportData ?? {},
    attachments: row.attachments ?? [],
    status: row.status,
    submittedAt: row.submittedAt ? iso(row.submittedAt) : null,
    createdAt: iso(row.createdAt),
  }))
}

/** Detail lengkap booking. Kontak disembunyikan kalau viewer belum berhak lihat. */
export async function getBookingDetail(
  id: string,
  viewer?: { id: string; role: 'buyer' | 'supplier' | 'service_provider' | 'admin' },
): Promise<ServiceBookingDetailDto | null> {
  const summary = await getBookingSummary(id)
  if (!summary) return null

  const extraRows = await db
    .select({
      providerUserId: serviceProviderProfiles.userId,
      buyerUserId: buyerProfiles.userId,
      requiredSchedule: serviceRequests.requiredSchedule,
      requestScope: serviceRequests.scope,
      scopeOfWork: serviceQuotations.scopeOfWork,
      quotationNotes: serviceQuotations.notes,
      costBreakdown: serviceQuotations.costBreakdown,
      validUntil: serviceQuotations.validUntil,
      providerContactPerson: serviceProviderProfiles.contactPerson,
      providerPhone: serviceProviderProfiles.phone,
      providerDescription: serviceProviderProfiles.description,
      providerVerificationStatus: serviceProviderProfiles.verificationStatus,
      buyerCompanyName: buyerProfiles.companyName,
      buyerContactPerson: buyerProfiles.contactPerson,
      buyerPhone: buyerProfiles.phone,
      deliveryAddress: buyerRequests.deliveryAddress,
    })
    .from(serviceBookings)
    .innerJoin(serviceRequests, eq(serviceBookings.serviceRequestId, serviceRequests.id))
    .innerJoin(panenPools, eq(serviceBookings.panenPoolId, panenPools.id))
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .innerJoin(serviceQuotations, eq(serviceBookings.serviceQuotationId, serviceQuotations.id))
    .innerJoin(
      serviceProviderProfiles,
      eq(serviceBookings.providerProfileId, serviceProviderProfiles.id),
    )
    .innerJoin(buyerProfiles, eq(serviceBookings.buyerProfileId, buyerProfiles.id))
    .where(eq(serviceBookings.id, id))
    .limit(1)
  const extra = extraRows[0]
  if (!extra) return null

  const reports = await getBookingReports(id)

    // Tanpa viewer = pemanggil internal, kontak dibuka semua.
  const [canSeeProvider, canSeeBuyer] = viewer
    ? await Promise.all([
        canViewContact(viewer.id, extra.providerUserId, viewer.role, 'service_provider'),
        canViewContact(viewer.id, extra.buyerUserId, viewer.role, 'buyer'),
      ])
    : [true, true]

  return {
    ...summary,
    deliveryAddress: extra?.deliveryAddress ?? null,
    requiredSchedule: extra.requiredSchedule ?? null,
    requestScope: extra.requestScope ?? null,
    scopeOfWork: extra.scopeOfWork ?? null,
    quotationNotes: extra.quotationNotes ?? null,
    costBreakdown: extra.costBreakdown ?? null,
    validUntil: extra.validUntil ?? null,
    providerContact: canSeeProvider
      ? {
          contactPerson: extra.providerContactPerson,
          phone: extra.providerPhone,
          description: extra.providerDescription ?? null,
          verificationStatus: extra.providerVerificationStatus,
        }
      : null,
    buyerContact: canSeeBuyer
      ? {
          companyName: extra.buyerCompanyName,
          contactPerson: extra.buyerContactPerson,
          phone: extra.buyerPhone,
        }
      : null,
    reports,
  }
}
