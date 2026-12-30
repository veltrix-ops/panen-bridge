import { afterEach, describe, expect, it, vi } from 'vitest'
import { findByPostalCode } from './kodepos'

const DATA: Record<string, { code: string; name: string }[]> = {
  provinces: [{ code: '32', name: 'Jawa Barat' }],
  'regencies/32': [
    { code: '32.04', name: 'Kabupaten Bandung' },
    { code: '32.73', name: 'Kota Bandung' },
  ],
  'districts/32.04': [{ code: '32.04.05', name: 'Cileunyi' }],
  'districts/32.73': [{ code: '32.73.19', name: 'Sumur Bandung' }],
  'villages/32.73.19': [{ code: '32.73.19.1001', name: 'Braga' }],
}

afterEach(() => vi.unstubAllGlobals())

describe('findByPostalCode', () => {
  it('memilih Kota atau Kabupaten lewat kecamatannya', async () => {
    vi.stubGlobal('fetch', async (url: string) => {
      const data = url.includes('kodepos')
        ? [{ code: 40111, village: 'Braga', district: 'Sumur Bandung', regency: 'Bandung', province: 'Jawa Barat' }]
        : DATA[url.replace('https://wilayah.id/api/', '').replace('.json', '')]
      return new Response(JSON.stringify({ data }))
    })
    expect(await findByPostalCode('40111')).toEqual([
      { provinceCode: '32', regencyCode: '32.73', districtCode: '32.73.19', villageCode: '32.73.19.1001' },
    ])
  })
})
