import type { PoolTotals } from './quantities'

export interface PoolRequestDto {
  id: string
  title: string
  commodity: string
  targetQuantity: number
  unit: string
  destination: string
  deadline: string
  requiredServices: string[]
  minRequestQuantity: number | null
  useServiceProvider: boolean
  provinceCode: string | null
  regencyCode: string | null
  districtCode: string | null
  provinceName: string | null
  regencyName: string | null
  districtName: string | null
  serviceCostPayer: 'buyer'
  status: string
}

export interface ServiceAssignmentDto {
  serviceType: string
  providerProfileId: string
  companyName: string
  status: string
}

export interface QuotationSummaryDto {
  id: string
  serviceType: string
  providerName: string
  price: number
  currency: string
  costBreakdown: Record<string, number> | null
  scopeOfWork: string | null
  proposedSchedule: string | null
  validUntil: string | null
  notes: string | null
  status: string
  costPayer: 'buyer'
  separateFromHarvestPrice: boolean
}

export interface ProviderAssignmentDto {
  id: string
  serviceType: string
  status: string
  requestId: string
  title: string
  commodity: string
  targetQuantity: number
  unit: string
  destination: string
  deadline: string
  requestStatus: string
  poolId: string | null
  poolStatus: string | null
  provinceCode: string | null
  regencyCode: string | null
  districtCode: string | null
  provinceName: string | null
  regencyName: string | null
  districtName: string | null
  createdAt: string
}

export interface PoolInfoDto {
  id: string
  status: string
  intakeOpen: boolean
}

export interface OfferBreakdownDto {
  id: string
  supplierName: string
  status: string
  offeredQuantity: number
  acceptedQuantity: number | null
  committedQuantity: number
  receivedQuantity: number
  passedQuantity: number
  rejectedQuantity: number
}

export interface BatchBreakdownDto {
  id: string
  code: string
  supplierName: string
  status: string
  receivedQuantity: number
  passedQuantity: number
  rejectedQuantity: number
  result: string | null
}

export interface PoolSummaryDto {
  request: PoolRequestDto
  pool: PoolInfoDto
  totals: PoolTotals
  offers: OfferBreakdownDto[]
  batches: BatchBreakdownDto[]
  serviceAssignments: ServiceAssignmentDto[]
}

export interface DemoCountsDto {
  usersByRole: Record<string, number>
  regions: number
  commodities: number
  requests: number
  pools: number
  offers: number
  batches: number
  inspections: number
  providers: number
  offerings: number
  requestServiceAssignments: number
  serviceRequests: number
  quotations: number
  bookings: number
  groupChats: number
  groupChatMembers: number
  groupChatMessages: number
}

export interface DemoSummaryDto {
  counts: DemoCountsDto
  poolId: string | null
  summary: PoolSummaryDto | null
}
