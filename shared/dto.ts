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
  providerProfileId?: string
  serviceRequestId?: string
  price: number
  currency: string
  costBreakdown: Record<string, number> | null
  scopeOfWork: string | null
  proposedSchedule: string | null
  validUntil: string | null
  notes: string | null
  status: string
  createdAt?: string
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

export interface InspectionDto {
  id: string
  inspectionDate: string
  inspectorUserId: string
  inspectorName: string
  inspectorCompany: string | null
  passedQuantity: number
  rejectedQuantity: number
  result: string | null
  grade: string | null
  photos: string[]
  notes: string | null
  status: string
  standardSnapshot: Record<string, string> | null
  serviceBookingId: string | null
  createdAt: string
}

export interface SupplyBatchDetailDto {
  id: string
  code: string
  status: string
  expectedQuantity: number | null
  receivedQuantity: number
  receivedAt: string | null
  location: string | null
  packagingCondition: string | null
  photos: string[]
  supplierProfileId: string
  supplierName: string
  supplierLocation: string | null
  supplierOfferId: string
  offerStatus: string
  offerCommittedQuantity: number
  panenPoolId: string
  requestId: string
  requestTitle: string
  unit: string
  passedQuantity: number
  rejectedQuantity: number
  passRate: number
  result: string | null
  grade: string | null
  notes: string | null
  inspectionDate: string | null
  inspectorName: string | null
  inspectorCompany: string | null
  inspectionPhotos: string[]
  inspectionStatus: string | null
  standardSnapshot: Record<string, string> | null
  inspections: InspectionDto[]
}

export interface PanenProofDto {
  pool: PoolInfoDto
  request: PoolRequestDto & {
    qualitySpecification: Record<string, string>
    qualitySpecificationSnapshot: Record<string, string> | null
    notes: string | null
  }
  totals: PoolTotals
  batches: SupplyBatchDetailDto[]
  serviceAssignments: ServiceAssignmentDto[]
}

export interface ProviderOfferingDto {
  id: string
  providerProfileId: string
  serviceType: string
  name: string
  description: string | null
  supportedCommodities: string[]
  capacity: number | null
  capacityUnit: string | null
  coverageAreas: string | null
  indicativePrice: number | null
  availability: string | null
  qualificationDetails: string | null
  status: string
}

export interface ProviderLocationDto {
  id: string
  name: string
  address: string
  city: string
  province: string
  country: string
  capacity: number | null
  operatingHours: string | null
}

export interface ProviderDirectoryItemDto {
  id: string
  companyName: string
  description: string | null
  verificationStatus: string
  serviceTypes: string[]
  coverageAreas: string[]
  supportedCommodities: string[]
  offerings: ProviderOfferingDto[]
  locations: ProviderLocationDto[]
  indicativePriceMin: number | null
  indicativePriceMax: number | null
}

export interface ProviderDetailDto extends ProviderDirectoryItemDto {
  contactPerson: string
  phone: string
}

export interface ProviderDirectoryMetaDto {
  serviceTypes: string[]
  areas: string[]
  commodities: string[]
}

export interface ServiceRequestAssignmentDto {
  id: string
  serviceType: string
  providerProfileId: string
  providerName: string
  status: string
}

export interface ServiceBookingSummaryDto {
  id: string
  serviceRequestId: string
  serviceQuotationId: string
  providerProfileId: string
  providerName: string
  buyerProfileId: string
  buyerCompanyName: string
  panenPoolId: string
  serviceType: string
  location: string
  schedule: string | null
  status: string
  paymentStatus: string | null
  createdAt: string
  updatedAt: string
  quotationPrice: number
  currency: string
  requestId: string
  requestTitle: string
  commodity: string
  targetQuantity: number
  unit: string
  destination: string
  poolStatus: string
  requestStatus: string
}

export interface ServiceReportDto {
  id: string
  serviceBookingId: string
  submittedBy: string
  submittedByName: string
  reportData: Record<string, unknown>
  attachments: string[]
  status: string
  submittedAt: string | null
  createdAt: string
}

export interface ServiceBookingDetailDto extends ServiceBookingSummaryDto {
  requiredSchedule: string | null
  requestScope: string | null
  scopeOfWork: string | null
  quotationNotes: string | null
  costBreakdown: Record<string, number> | null
  validUntil: string | null
  providerContact: {
    contactPerson: string
    phone: string
    description: string | null
    verificationStatus: string
  } | null
  buyerContact: {
    companyName: string
    contactPerson: string
    phone: string
  } | null
  reports: ServiceReportDto[]
}

export interface ServiceRequestSummaryDto {
  id: string
  panenPoolId: string
  buyerProfileId: string
  buyerCompanyName: string
  serviceType: string
  location: string
  requiredSchedule: string | null
  scope: string | null
  status: string
  createdAt: string
  poolStatus: string
  requestId: string
  requestTitle: string
  commodity: string
  targetQuantity: number
  unit: string
  destination: string
  deadline: string
  requestStatus: string
  provinceName: string | null
  regencyName: string | null
  districtName: string | null
  assignedProviderName: string | null
  assignmentStatus: string | null
  myQuotation: QuotationSummaryDto | null
  quotationCount: number
  booking: ServiceBookingSummaryDto | null
}

export interface ServiceRequestDetailDto {
  request: ServiceRequestSummaryDto
  assignment: ServiceRequestAssignmentDto | null
  quotations: QuotationSummaryDto[]
  booking: ServiceBookingSummaryDto | null
}

export interface ProviderAssignmentDetailDto extends ProviderAssignmentDto {
  providerCompanyName: string
  serviceRequests: ServiceRequestSummaryDto[]
  bookings: ServiceBookingSummaryDto[]
}
