/* DTO: kontrak bentuk data response API, dipakai bareng server dan frontend. */
import type { DeliveryAddress } from './address.js'
import type { PoolTotals } from './quantities.js'
import type { Role } from './roles.js'

/* rating dan preview profil */
export interface RatingSummaryDto {
  average: number | null
  count: number
}

export interface RatingDto {
  id: string
  reviewerUserId: string
  reviewerName: string
  reviewerRole: Role
  reviewType: 'supplier' | 'buyer' | 'service_provider'
  score: number
  message: string | null
  createdAt: string
}

export interface ProfilePreviewDto {
  userId: string
  name: string
  role: Role
  verificationStatus: string
  rating: RatingSummaryDto
  subtitle: string | null
}

/* RFQ sebagaimana dilihat pemasok/pool */
export interface PoolRequestDto {
  id: string
  createdAt: string
  title: string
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
  buyerUserId: string
  buyerProfile: ProfilePreviewDto | null
}

/* penugasan dan quotation layanan */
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
  providerUserId?: string
  providerProfile?: ProfilePreviewDto | null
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

/* ringkasan pool: offer, batch, dan total */
export interface PoolInfoDto {
  id: string
  status: string
  intakeOpen: boolean
  closedAt: string | null
}

export interface OfferBreakdownDto {
  id: string
  supplierProfileId: string
  supplierUserId: string
  supplierName: string
  supplierProfile: ProfilePreviewDto | null
  status: string
  offeredQuantity: number
  acceptedQuantity: number | null
  committedQuantity: number
  receivedQuantity: number
  passedQuantity: number
  rejectedQuantity: number
  proposedPrice: number | null
  rejectionReason: string | null
  initialQuantity: number | null
  pendingQuantity: number | null
  pendingPrice: number | null
}

export interface BatchBreakdownDto {
  id: string
  code: string
  supplierProfileId: string
  supplierUserId: string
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

/* statistik data demo */
export interface DemoCountsDto {
  usersByRole: Record<string, number>
  regions: number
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
  ratings: number
  closedPools: number
  closedBookings: number
}

export interface DemoSummaryDto {
  counts: DemoCountsDto
  poolId: string | null
  summary: PoolSummaryDto | null
}

/* inspeksi mutu dan bukti panen */
export interface InspectionDto {
  id: string
  inspectionDate: string
  inspectorUserId: string
  inspectorName: string
  inspectorCompany: string | null
  inspectorProfile: ProfilePreviewDto | null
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
  supplierUserId: string
  supplierName: string
  supplierProfile: ProfilePreviewDto | null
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
  inspectorUserId: string | null
  inspectorName: string | null
  inspectorCompany: string | null
  inspectorProfile: ProfilePreviewDto | null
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

/* katalog dan direktori mitra layanan */
export interface ProviderOfferingDto {
  id: string
  providerProfileId: string
  serviceType: string
  name: string
  description: string | null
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
  address: string | null
  city: string
  province: string
  country: string
  capacity: number | null
  operatingHours: string | null
}

export interface ProviderDirectoryItemDto {
  id: string
  userId: string
  companyName: string
  description: string | null
  verificationStatus: string
  rating: RatingSummaryDto
  serviceTypes: string[]
  coverageAreas: string[]
  offerings: ProviderOfferingDto[]
  locations: ProviderLocationDto[]
  indicativePriceMin: number | null
  indicativePriceMax: number | null
}

export interface ProviderDetailDto extends ProviderDirectoryItemDto {
  contactPerson: string | null
  phone: string | null
  contactVisible: boolean
}

export interface ProviderDirectoryMetaDto {
  serviceTypes: string[]
  areas: string[]
}

/* booking, laporan, dan permintaan layanan */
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
  providerUserId: string
  providerName: string
  buyerProfileId: string
  buyerUserId: string
  buyerCompanyName: string
  panenPoolId: string
  serviceType: string
  location: string
  schedule: string | null
  status: string
  paymentStatus: string | null
  closedAt: string | null
  createdAt: string
  updatedAt: string
  quotationPrice: number
  currency: string
  requestId: string
  requestTitle: string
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
  deliveryAddress: DeliveryAddress | null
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

/* halaman riwayat, isinya beda per role */
export interface HistoryCounterpartyDto {
  userId: string
  name: string
  role: Role
  rating: RatingSummaryDto
  myRating: RatingDto | null
}

export interface HistoryRatingProgressDto {
  counterpartyCount: number
  ratedCount: number
  pendingCount: number
}

export interface HistoryPoolItemDto {
  id: string
  requestId: string
  title: string
  status: string
  closedAt: string
  unit: string
  targetQuantity: number
  totals: PoolTotals
  counterparties: HistoryCounterpartyDto[]
  ratingProgress: HistoryRatingProgressDto
}

export interface HistoryBookingItemDto {
  id: string
  serviceType: string
  requestId: string
  requestTitle: string
  providerUserId: string
  providerName: string
  providerRating: RatingSummaryDto
  buyerUserId: string
  buyerName: string
  buyerRating: RatingSummaryDto
  schedule: string | null
  quotationPrice: number
  currency: string
  status: string
  closedAt: string
  myRating: RatingDto | null
  receivedRating: RatingDto | null
  reportStatus: string | null
  reportSubmittedAt: string | null
}

export interface HistoryContributionBatchDto {
  id: string
  code: string
  status: string
  receivedQuantity: number
  passedQuantity: number
  rejectedQuantity: number
}

export interface HistoryContributionItemDto {
  id: string
  poolId: string
  requestId: string
  title: string
  poolStatus: string
  closedAt: string
  unit: string
  buyer: {
    userId: string
    name: string
    rating: RatingSummaryDto
  }
  offerStatus: string
  committedQuantity: number
  receivedQuantity: number
  passedQuantity: number
  rejectedQuantity: number
  passRate: number
  batches: HistoryContributionBatchDto[]
  myRating: RatingDto | null
  receivedRating: RatingDto | null
}

export interface HistoryResponseDto {
  role: Role
  pools?: HistoryPoolItemDto[]
  contributions?: HistoryContributionItemDto[]
  bookings?: HistoryBookingItemDto[]
}

/* antrean ulasan yang belum diisi */
export interface PendingReviewDto {
  key: string
  activityType: 'offer' | 'booking'
  activityId: string
  reviewType: 'supplier' | 'buyer' | 'service_provider'
  title: string
  counterparty: {
    userId: string
    name: string
    role: Role
  }
  closedAt: string
}

/* perubahan offer dan badge hitungan di daftar request buyer */
export interface OfferChangeDto {
  offerId: string
  supplierName: string
  initialQuantity: number
  currentQuantity: number
  pendingQuantity: number
}

export interface BuyerRequestCountsDto {
  /** Perubahan jumlah/harga dari pemasok yang menunggu keputusan. */
  offerChanges: OfferChangeDto[]
  offerCount: number
  pendingOfferCount: number
  serviceAssignmentCount: number
  serviceRequestCount: number
  pendingQuotationCount: number
}

/* monitoring admin */
export interface AdminAttentionDto {
  pendingOffers: number
  waitingQuotations: number
  activeBookings: number
  disputedBookings: number
  pendingProviders: number
}

export interface AdminRequestItemDto {
  id: string
  title: string
  buyerCompanyName: string
  status: string
  poolStatus: string | null
  offerCount: number
  pendingOfferCount: number
  deadline: string
  createdAt: string
}

export interface AdminBookingItemDto {
  id: string
  requestTitle: string
  serviceType: string
  buyerCompanyName: string
  providerName: string
  status: string
  schedule: string | null
}

export interface AdminUserItemDto {
  id: string
  name: string
  email: string
  role: Role
  companyName: string | null
  accountStatus: string
  verificationStatus: string | null
}

export interface AdminOverviewDto {
  counts: DemoCountsDto
  attention: AdminAttentionDto
  recentRequests: AdminRequestItemDto[]
  recentBookings: AdminBookingItemDto[]
  users: AdminUserItemDto[]
}

/* halaman profil; contact null kalau viewer belum berhak lihat */
export interface UserProfileDto {
  user: {
    id: string
    name: string
    role: Role
    memberSince: string
  }
  verificationStatus: string
  rating: RatingSummaryDto
  isSelf: boolean
  summary: string | null
  profile: {
    companyName?: string | null
    supplierName?: string | null
    supplierType?: string | null
    location?: string | null
    country?: string | null
    businessType?: string | null
    estimatedCapacity?: number | null
    capacityUnit?: string | null
    description?: string | null
  }
  stats: {
    requests?: number
    closedTransactions?: number
    contributions?: number
    receivedQuantity?: number
    passRate?: number
    bookingsCompleted?: number
  }
  contact: {
    contactPerson: string | null
    phone: string | null
    address: string | null
  } | null
}
