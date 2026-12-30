/** Unit test aturan transisi status di workflow.ts. */
import { describe, expect, it } from 'vitest'
import {
  canClosePool,
  canProviderUpdateBookingStatus,
  canSubmitQuotationForStatus,
  canSubmitReportForStatus,
  isBookingStatus,
  isTerminalBookingStatus,
  isTerminalPoolStatus,
  providerBookingTargets,
} from './workflow.js'

// mitra cuma boleh pindah status sesuai jalur.
describe('booking workflow', () => {
  it('validates known booking statuses', () => {
    expect(isBookingStatus('scheduled')).toBe(true)
    expect(isBookingStatus('report_submitted')).toBe(true)
    expect(isBookingStatus('unknown')).toBe(false)
  })

  it('allows only provider-owned transitions', () => {
    expect(providerBookingTargets('scheduled')).toEqual(['in_progress', 'cancelled'])
    expect(providerBookingTargets('in_progress')).toEqual(['report_submitted', 'cancelled'])
    expect(providerBookingTargets('report_submitted')).toEqual(['completed'])
    expect(providerBookingTargets('accepted_by_client')).toEqual(['completed'])
    expect(providerBookingTargets('completed')).toEqual([])
    expect(providerBookingTargets('disputed')).toEqual([])
    expect(providerBookingTargets('unknown')).toEqual([])
  })

  it('checks provider status transitions including invalid inputs', () => {
    expect(canProviderUpdateBookingStatus('scheduled', 'in_progress')).toBe(true)
    expect(canProviderUpdateBookingStatus('scheduled', 'completed')).toBe(false)
    expect(canProviderUpdateBookingStatus('in_progress', 'report_submitted')).toBe(true)
    expect(canProviderUpdateBookingStatus('report_submitted', 'in_progress')).toBe(false)
    expect(canProviderUpdateBookingStatus('completed', 'cancelled')).toBe(false)
    expect(canProviderUpdateBookingStatus('unknown', 'completed')).toBe(false)
  })
})

// kapan penawaran masih bisa dikirim.
describe('quotation workflow', () => {
  it('allows quotations only while request is requested or quoted', () => {
    expect(canSubmitQuotationForStatus('requested')).toBe(true)
    expect(canSubmitQuotationForStatus('quoted')).toBe(true)
    expect(canSubmitQuotationForStatus('accepted')).toBe(false)
    expect(canSubmitQuotationForStatus('declined')).toBe(false)
    expect(canSubmitQuotationForStatus('cancelled')).toBe(false)
  })
})

// status final dan kapan pool boleh ditutup.
describe('closed transaction workflow', () => {
  it('recognizes terminal pool and booking statuses', () => {
    expect(isTerminalPoolStatus('completed')).toBe(true)
    expect(isTerminalPoolStatus('cancelled')).toBe(true)
    expect(isTerminalPoolStatus('quality_check')).toBe(false)
    expect(isTerminalBookingStatus('completed')).toBe(true)
    expect(isTerminalBookingStatus('cancelled')).toBe(true)
    expect(isTerminalBookingStatus('disputed')).toBe(false)
  })

  it('allows pool closing only from non-terminal statuses', () => {
    expect(canClosePool('open')).toBe(true)
    expect(canClosePool('target_reached')).toBe(true)
    expect(canClosePool('intake_closed')).toBe(true)
    expect(canClosePool('in_collection')).toBe(true)
    expect(canClosePool('quality_check')).toBe(true)
    expect(canClosePool('completed')).toBe(false)
    expect(canClosePool('cancelled')).toBe(false)
    expect(canClosePool('reopened')).toBe(false)
  })
})

// laporan cuma buat booking yang masih aktif.
describe('service report workflow', () => {
  it('allows reports on active bookings', () => {
    expect(canSubmitReportForStatus('scheduled')).toBe(true)
    expect(canSubmitReportForStatus('in_progress')).toBe(true)
    expect(canSubmitReportForStatus('report_submitted')).toBe(true)
    expect(canSubmitReportForStatus('completed')).toBe(false)
    expect(canSubmitReportForStatus('cancelled')).toBe(false)
  })
})
