import { describe, expect, it } from 'vitest'
import { buildAutoServiceRequestDraft, deriveServiceLocation } from './serviceRequests'

describe('auto service request draft', () => {
  it('uses the target region as the service location', () => {
    expect(
      deriveServiceLocation(['Kecamatan Depok', 'Kabupaten Sleman', 'DI Yogyakarta'], 'Singapura'),
    ).toBe('Kecamatan Depok, Kabupaten Sleman, DI Yogyakarta')
  })

  it('falls back to destination when region is empty', () => {
    expect(deriveServiceLocation([null, '', undefined], 'Singapura')).toBe('Singapura')
  })

  it('builds a readable scope and reuses RFQ deadline', () => {
    const draft = buildAutoServiceRequestDraft({
      title: 'Cabai merah 2.000 kg untuk Singapura',
      serviceType: 'Quality Inspection',
      targetQuantity: 2000,
      unit: 'kg',
      destination: 'Singapura',
      regionNames: ['Kecamatan Depok', 'Kabupaten Sleman', 'DI Yogyakarta'],
      notes: 'Kirim pagi hari.',
      deadline: '2026-12-30',
    })

    expect(draft).toEqual({
      serviceType: 'Quality Inspection',
      location: 'Kecamatan Depok, Kabupaten Sleman, DI Yogyakarta',
      requiredSchedule: '2026-12-30',
      scope:
        'Layanan Quality Inspection untuk RFQ "Cabai merah 2.000 kg untuk Singapura" (2.000 kg). Catatan Buyer: Kirim pagi hari.',
    })
  })

  it('omits notes clause when buyer notes are empty', () => {
    const draft = buildAutoServiceRequestDraft({
      title: 'RFQ uji',
      serviceType: 'Transportasi & Logistik',
      targetQuantity: 500.5,
      unit: 'kg',
      destination: 'Batam',
      regionNames: [],
      notes: '   ',
      deadline: '2026-12-31',
    })
    expect(draft.location).toBe('Batam')
    expect(draft.scope).toBe('Layanan Transportasi & Logistik untuk RFQ "RFQ uji" (500,5 kg).')
  })
})
