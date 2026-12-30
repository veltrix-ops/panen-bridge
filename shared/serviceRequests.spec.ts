/** Unit test draft layanan otomatis, jadwal default, dan batas minimum offer. */
import { describe, expect, it } from 'vitest'
import { buildAutoServiceRequestDraft, deriveServiceLocation } from './serviceRequests.js'
import { defaultServiceSchedule } from './serviceRequests.js'
import { minimumOfferFloor } from './quantities.js'

describe('auto service request draft', () => {
  it('uses the target region as the service location', () => {
    expect(
      deriveServiceLocation(['Kecamatan Depok', 'Kabupaten Sleman', 'DI Yogyakarta'], 'Singapura'),
    ).toBe('Kecamatan Depok, Kabupaten Sleman, DI Yogyakarta')
  })

  it('falls back to destination when region is empty', () => {
    expect(deriveServiceLocation([null, '', undefined], 'Singapura')).toBe('Singapura')
  })

  it('builds a readable scope and reuses RFQ tenggat', () => {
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

describe('jadwal default layanan', () => {
  it('mundur sesuai urutan kerja dan tidak melewati batas awal', () => {
    expect(defaultServiceSchedule('2027-01-24', 'Collection Hub')).toBe('2027-01-19')
    expect(defaultServiceSchedule('2027-01-24', 'Packing House')).toBe('2027-01-21')
    expect(defaultServiceSchedule('2027-01-02', 'Drying Service', '2026-12-30')).toBe('2026-12-30')
  })

  it('membulatkan minimum 5% ke atas', () => {
    expect(minimumOfferFloor(2000)).toBe(100)
    expect(minimumOfferFloor(1001)).toBe(50.05)
    expect(minimumOfferFloor(0.3)).toBe(0.02)
  })
})
