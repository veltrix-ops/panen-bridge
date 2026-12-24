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
  status: string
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
