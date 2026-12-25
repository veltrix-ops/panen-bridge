import { and, desc, eq, inArray, type SQL } from 'drizzle-orm'
import { alias } from 'drizzle-orm/mysql-core'
import type {
  QuotationSummaryDto,
  ServiceRequestAssignmentDto,
  ServiceRequestDetailDto,
  ServiceRequestSummaryDto,
} from '../../shared/dto'
import { db } from '../db/client'
import { ACTIVE_SERVICE_ASSIGNMENT_STATUSES } from '../../shared/status'
import {
  buyerProfiles,
  buyerRequests,
  commodities,
  panenPools,
  regions,
  requestServiceAssignments,
  serviceProviderProfiles,
  serviceQuotations,
  serviceRequests,
} from '../db/schema'
import { loadBookingSummariesByRequestIds } from './bookings'

const provinceRegion = alias(regions, 'province_region')
const regencyRegion = alias(regions, 'regency_region')
const districtRegion = alias(regions, 'district_region')

const iso = (value: Date | string) => new Date(value).toISOString()

function serviceRequestBaseQuery() {
  return db
    .select({
      id: serviceRequests.id,
      panenPoolId: serviceRequests.panenPoolId,
      buyerProfileId: serviceRequests.buyerProfileId,
      buyerCompanyName: buyerProfiles.companyName,
      serviceType: serviceRequests.serviceType,
      location: serviceRequests.location,
      requiredSchedule: serviceRequests.requiredSchedule,
      scope: serviceRequests.scope,
      status: serviceRequests.status,
      createdAt: serviceRequests.createdAt,
      poolStatus: panenPools.status,
      requestId: buyerRequests.id,
      requestTitle: buyerRequests.title,
      commodity: commodities.name,
      targetQuantity: buyerRequests.targetQuantity,
      unit: buyerRequests.unit,
      destination: buyerRequests.destination,
      deadline: buyerRequests.deadline,
      requestStatus: buyerRequests.status,
      provinceName: provinceRegion.name,
      regencyName: regencyRegion.name,
      districtName: districtRegion.name,
      assignmentId: requestServiceAssignments.id,
      assignmentServiceType: requestServiceAssignments.serviceType,
      assignmentProviderProfileId: requestServiceAssignments.providerProfileId,
      assignmentStatus: requestServiceAssignments.status,
      assignedProviderName: serviceProviderProfiles.companyName,
    })
    .from(serviceRequests)
    .innerJoin(panenPools, eq(serviceRequests.panenPoolId, panenPools.id))
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .innerJoin(buyerProfiles, eq(serviceRequests.buyerProfileId, buyerProfiles.id))
    .innerJoin(commodities, eq(buyerRequests.commodityId, commodities.id))
    .leftJoin(provinceRegion, eq(buyerRequests.regionProvinceCode, provinceRegion.code))
    .leftJoin(regencyRegion, eq(buyerRequests.regionRegencyCode, regencyRegion.code))
    .leftJoin(districtRegion, eq(buyerRequests.regionDistrictCode, districtRegion.code))
    .leftJoin(
      requestServiceAssignments,
      and(
        eq(requestServiceAssignments.buyerRequestId, buyerRequests.id),
        eq(requestServiceAssignments.serviceType, serviceRequests.serviceType),
      ),
    )
    .leftJoin(
      serviceProviderProfiles,
      eq(requestServiceAssignments.providerProfileId, serviceProviderProfiles.id),
    )
}

type ServiceRequestRow = Awaited<ReturnType<typeof serviceRequestBaseQuery>>[number]

function assignmentFromRow(row: ServiceRequestRow): ServiceRequestAssignmentDto | null {
  if (!row.assignmentId || !row.assignmentProviderProfileId) return null
  return {
    id: row.assignmentId,
    serviceType: row.assignmentServiceType ?? row.serviceType,
    providerProfileId: row.assignmentProviderProfileId,
    providerName: row.assignedProviderName ?? '',
    status: row.assignmentStatus ?? 'assigned',
  }
}

async function loadQuotationsByRequestIds(
  requestIds: string[],
): Promise<Map<string, QuotationSummaryDto[]>> {
  const result = new Map<string, QuotationSummaryDto[]>()
  if (requestIds.length === 0) return result

  const rows = await db
    .select({
      id: serviceQuotations.id,
      serviceRequestId: serviceQuotations.serviceRequestId,
      providerProfileId: serviceQuotations.providerProfileId,
      providerName: serviceProviderProfiles.companyName,
      serviceType: serviceRequests.serviceType,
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
    .innerJoin(
      serviceProviderProfiles,
      eq(serviceQuotations.providerProfileId, serviceProviderProfiles.id),
    )
    .where(inArray(serviceQuotations.serviceRequestId, requestIds))
    .orderBy(desc(serviceQuotations.createdAt))

  for (const row of rows) {
    const list = result.get(row.serviceRequestId) ?? []
    list.push({
      id: row.id,
      serviceType: row.serviceType,
      providerName: row.providerName,
      providerProfileId: row.providerProfileId,
      serviceRequestId: row.serviceRequestId,
      price: row.price,
      currency: row.currency,
      costBreakdown: row.costBreakdown ?? null,
      scopeOfWork: row.scopeOfWork ?? null,
      proposedSchedule: row.proposedSchedule ?? null,
      validUntil: row.validUntil ?? null,
      notes: row.notes ?? null,
      status: row.status,
      createdAt: iso(row.createdAt),
      costPayer: 'buyer',
      separateFromHarvestPrice: true,
    })
    result.set(row.serviceRequestId, list)
  }
  return result
}

async function buildSummaries(
  rows: ServiceRequestRow[],
  providerProfileId?: string,
): Promise<ServiceRequestSummaryDto[]> {
  const ids = rows.map((row) => row.id)
  const [quotationsMap, bookingsMap] = await Promise.all([
    loadQuotationsByRequestIds(ids),
    loadBookingSummariesByRequestIds(ids),
  ])

  return rows.map((row) => {
    const quotations = quotationsMap.get(row.id) ?? []
    const assignment = assignmentFromRow(row)
    const myQuotation =
      providerProfileId !== undefined
        ? (quotations.find((quotation) => quotation.providerProfileId === providerProfileId) ?? null)
        : null
    return {
      id: row.id,
      panenPoolId: row.panenPoolId,
      buyerProfileId: row.buyerProfileId,
      buyerCompanyName: row.buyerCompanyName,
      serviceType: row.serviceType,
      location: row.location,
      requiredSchedule: row.requiredSchedule,
      scope: row.scope ?? null,
      status: row.status,
      createdAt: iso(row.createdAt),
      poolStatus: row.poolStatus,
      requestId: row.requestId,
      requestTitle: row.requestTitle,
      commodity: row.commodity,
      targetQuantity: row.targetQuantity,
      unit: row.unit,
      destination: row.destination,
      deadline: row.deadline,
      requestStatus: row.requestStatus,
      provinceName: row.provinceName ?? null,
      regencyName: row.regencyName ?? null,
      districtName: row.districtName ?? null,
      assignedProviderName: assignment?.providerName ?? null,
      assignmentStatus: assignment?.status ?? null,
      myQuotation,
      quotationCount: quotations.length,
      booking: bookingsMap.get(row.id) ?? null,
    }
  })
}

async function visibleServiceRequestIdsForProvider(
  providerProfileId: string,
): Promise<Set<string>> {
  const assignmentRows = await db
    .select({ requestId: serviceRequests.id })
    .from(serviceRequests)
    .innerJoin(panenPools, eq(serviceRequests.panenPoolId, panenPools.id))
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .innerJoin(
      requestServiceAssignments,
      and(
        eq(requestServiceAssignments.buyerRequestId, buyerRequests.id),
        eq(requestServiceAssignments.serviceType, serviceRequests.serviceType),
        eq(requestServiceAssignments.providerProfileId, providerProfileId),
        inArray(requestServiceAssignments.status, [...ACTIVE_SERVICE_ASSIGNMENT_STATUSES]),
      ),
    )

  const quotationRows = await db
    .selectDistinct({ requestId: serviceQuotations.serviceRequestId })
    .from(serviceQuotations)
    .where(eq(serviceQuotations.providerProfileId, providerProfileId))

  const visible = new Set<string>()
  for (const row of assignmentRows) visible.add(row.requestId)
  for (const row of quotationRows) visible.add(row.requestId)
  return visible
}

export async function isServiceRequestVisibleToProvider(
  requestId: string,
  providerProfileId: string,
): Promise<boolean> {
  const visible = await visibleServiceRequestIdsForProvider(providerProfileId)
  return visible.has(requestId)
}

export interface ServiceRequestListFilters {
  buyerProfileId?: string
  providerProfileId?: string
  poolId?: string
  status?: string
  serviceType?: string
}

export async function listServiceRequests(
  filters: ServiceRequestListFilters = {},
): Promise<ServiceRequestSummaryDto[]> {
  const conditions: SQL[] = []
  if (filters.buyerProfileId) {
    conditions.push(eq(serviceRequests.buyerProfileId, filters.buyerProfileId))
  }
  if (filters.poolId) conditions.push(eq(serviceRequests.panenPoolId, filters.poolId))
  if (filters.status) conditions.push(eq(serviceRequests.status, filters.status as never))
  if (filters.serviceType) conditions.push(eq(serviceRequests.serviceType, filters.serviceType))

  let rows = await serviceRequestBaseQuery()
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(serviceRequests.createdAt))

  if (filters.providerProfileId) {
    const visible = await visibleServiceRequestIdsForProvider(filters.providerProfileId)
    rows = rows.filter((row) => visible.has(row.id))
  }

  return buildSummaries(rows, filters.providerProfileId)
}

export async function getServiceRequestDetail(
  id: string,
  options: { providerProfileId?: string } = {},
): Promise<ServiceRequestDetailDto | null> {
  const rows = await serviceRequestBaseQuery().where(eq(serviceRequests.id, id)).limit(1)
  const row = rows[0]
  if (!row) return null

  const [summary] = await buildSummaries([row], options.providerProfileId)
  if (!summary) return null

  const quotationRows = await loadQuotationsByRequestIds([id])
  let quotations = quotationRows.get(id) ?? []
  if (options.providerProfileId) {
    quotations = quotations.filter(
      (quotation) => quotation.providerProfileId === options.providerProfileId,
    )
  }
  const bookingsMap = await loadBookingSummariesByRequestIds([id])

  return {
    request: summary,
    assignment: assignmentFromRow(row),
    quotations,
    booking: bookingsMap.get(id) ?? null,
  }
}

export interface ServiceRequestContext {
  id: string
  buyerProfileId: string
  panenPoolId: string
  serviceType: string
  status: string
  requiredSchedule: string | null
  scope: string | null
  location: string
  buyerRequestId: string
  requestTitle: string
}

export async function getServiceRequestContext(
  id: string,
): Promise<ServiceRequestContext | null> {
  const rows = await db
    .select({
      id: serviceRequests.id,
      buyerProfileId: serviceRequests.buyerProfileId,
      panenPoolId: serviceRequests.panenPoolId,
      serviceType: serviceRequests.serviceType,
      status: serviceRequests.status,
      requiredSchedule: serviceRequests.requiredSchedule,
      scope: serviceRequests.scope,
      location: serviceRequests.location,
      buyerRequestId: buyerRequests.id,
      requestTitle: buyerRequests.title,
    })
    .from(serviceRequests)
    .innerJoin(panenPools, eq(serviceRequests.panenPoolId, panenPools.id))
    .innerJoin(buyerRequests, eq(panenPools.buyerRequestId, buyerRequests.id))
    .where(eq(serviceRequests.id, id))
    .limit(1)
  return rows[0] ?? null
}
