import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().trim().email('Format email belum benar').max(190),
  password: z.string().min(1, 'Password wajib diisi').max(200),
})

export type LoginInput = z.infer<typeof loginSchema>

export const createRequestSchema = z.object({
  title: z.string().trim().min(3).max(160),
  commodityId: z.string().trim().min(1),
  targetQuantity: z.number().positive('Target kuantitas harus lebih dari 0'),
  unit: z.string().trim().min(1).max(16).default('kg'),
  qualitySpecification: z.record(z.string(), z.string()),
  destination: z.string().trim().min(2).max(160),
  deadline: z.string().trim().min(8).max(10),
  requiredServices: z.array(z.string().trim().min(1)).default([]),
  notes: z.string().trim().max(2000).optional().default(''),
})

export type CreateRequestInput = z.infer<typeof createRequestSchema>

export const createOfferSchema = z.object({
  offeredQuantity: z.number().positive('Jumlah penawaran harus lebih dari 0'),
  availabilityDate: z.string().trim().min(8).max(10),
  proposedPrice: z.number().nonnegative().nullable().optional(),
  notes: z.string().trim().max(2000).optional().default(''),
})

export type CreateOfferInput = z.infer<typeof createOfferSchema>

export const createInspectionSchema = z.object({
  passedQuantity: z.number().nonnegative(),
  rejectedQuantity: z.number().nonnegative(),
  grade: z.string().trim().min(1).max(40),
  notes: z.string().trim().max(2000).optional().default(''),
})

export type CreateInspectionInput = z.infer<typeof createInspectionSchema>

export const createServiceRequestSchema = z.object({
  panenPoolId: z.string().trim().min(1),
  serviceType: z.string().trim().min(1).max(80),
  location: z.string().trim().min(2).max(190),
  requiredSchedule: z.string().trim().min(8).max(10),
  scope: z.string().trim().min(3).max(2000),
})

export const createQuotationSchema = z.object({
  price: z.number().nonnegative(),
  currency: z.string().trim().length(3).default('IDR'),
  scopeOfWork: z.string().trim().min(3).max(2000),
  proposedSchedule: z.string().trim().min(8).max(10),
  validUntil: z.string().trim().min(8).max(10),
  notes: z.string().trim().max(2000).optional().default(''),
})
