/** Schema Zod buat payload API, plus tipe input hasil infer biar satu sumber kebenaran. */
import { z } from 'zod'

/* Login. */
export const loginSchema = z.object({
  email: z.string().trim().email('Format email belum benar').max(190),
  password: z.string().min(1, 'Password wajib diisi').max(200),
})

export type LoginInput = z.infer<typeof loginSchema>

/* RFQ baru dari buyer. */
export const createRequestSchema = z.object({
  title: z.string().trim().min(3).max(160),
  targetQuantity: z.number().positive('Target kuantitas harus lebih dari 0'),
  unit: z.string().trim().min(1).max(16).default('kg'),
  qualitySpecification: z.record(z.string(), z.string()),
  destination: z.string().trim().min(2).max(160),
  deadline: z.string().trim().min(8).max(10),
  requiredServices: z.array(z.string().trim().min(1)).default([]),
  notes: z.string().trim().max(2000).optional().default(''),
})

export type CreateRequestInput = z.infer<typeof createRequestSchema>

/* Penawaran supply dari supplier. */
export const createOfferSchema = z.object({
  offeredQuantity: z.number().positive('Jumlah penawaran harus lebih dari 0'),
  availabilityDate: z.string().trim().min(8).max(10),
  proposedPrice: z.number().nonnegative().nullable().optional(),
  notes: z.string().trim().max(2000).optional().default(''),
})

export type CreateOfferInput = z.infer<typeof createOfferSchema>

/* Hasil inspeksi mutu. */
export const createInspectionSchema = z.object({
  passedQuantity: z.number().nonnegative(),
  rejectedQuantity: z.number().nonnegative(),
  grade: z.string().trim().min(1).max(40),
  notes: z.string().trim().max(2000).optional().default(''),
  photos: z.array(z.string().trim().min(1).max(500)).max(8).optional().default([]),
  standardSnapshot: z.record(z.string(), z.string()).optional(),
  inspectionDate: z.string().trim().min(8).optional(),
})

export type CreateInspectionInput = z.infer<typeof createInspectionSchema>

/* Bikin batch dari offer supplier. */
export const createBatchSchema = z.object({
  supplierOfferId: z.string().trim().uuid(),
  batchCode: z.string().trim().min(1).max(40).optional(),
  expectedQuantity: z.number().positive().optional(),
})

/* Catat penerimaan batch di lokasi. */
export const updateBatchReceiptSchema = z.object({
  receivedQuantity: z.number().nonnegative(),
  receivedAt: z.string().trim().min(8).optional(),
  location: z.string().trim().min(2).max(190).optional(),
  packagingCondition: z.string().trim().max(160).optional(),
  photos: z.array(z.string().trim().min(1).max(500)).max(8).optional(),
})

/* Request jasa (QC, hub, logistik, dll) untuk satu pool. */
export const createServiceRequestSchema = z.object({
  panenPoolId: z.string().trim().min(1),
  serviceType: z.string().trim().min(1).max(80),
  location: z.string().trim().min(2).max(190),
  requiredSchedule: z.string().trim().min(8).max(10),
  scope: z.string().trim().min(3).max(2000),
  providerProfileId: z.string().trim().uuid().optional(),
})

/* Quotation dari provider. */
export const createQuotationSchema = z.object({
  price: z.number().nonnegative(),
  currency: z.string().trim().length(3).default('IDR'),
  costBreakdown: z.record(z.string(), z.number().nonnegative()).optional(),
  scopeOfWork: z.string().trim().min(3).max(2000),
  proposedSchedule: z.string().trim().min(8).max(10),
  validUntil: z.string().trim().min(8).max(10),
  notes: z.string().trim().max(2000).optional().default(''),
})

/* Transisi status booking, aturan urutannya dicek di server. */
export const updateBookingStatusSchema = z.object({
  status: z.enum([
    'scheduled',
    'in_progress',
    'report_submitted',
    'accepted_by_client',
    'completed',
    'disputed',
    'cancelled',
  ]),
})

/* Nutup pool: sukses atau batal. */
export const closePoolSchema = z.object({
  outcome: z.enum(['completed', 'cancelled']),
})

export type ClosePoolInput = z.infer<typeof closePoolSchema>

/* Rating harus nempel ke tepat satu aktivitas, offer atau booking (XOR). */
export const createRatingSchema = z
  .object({
    score: z.number().int().min(1).max(5),
    message: z.string().trim().max(500).optional().default(''),
    relatedOfferId: z.string().trim().uuid().optional(),
    relatedBookingId: z.string().trim().uuid().optional(),
  })
  .refine(
    (value) => Boolean(value.relatedOfferId) !== Boolean(value.relatedBookingId),
    { message: 'Pilih tepat satu aktivitas untuk dinilai.' },
  )

export type CreateRatingInput = z.infer<typeof createRatingSchema>

/* Laporan kerja provider. */
export const createServiceReportSchema = z.object({
  workPerformed: z.string().trim().min(3).max(2000),
  quantityHandled: z.number().nonnegative().nullable().optional(),
  findings: z.string().trim().max(2000).optional().default(''),
  notes: z.string().trim().max(2000).optional().default(''),
  attachments: z.array(z.string().trim().min(1).max(500)).max(8).optional().default([]),
})
