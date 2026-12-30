/** Unit test aturan alamat pengiriman (privasi ringkasan publik & validasi per negara). */
import { describe, expect, it } from 'vitest'
import {
  deliveryAddressInputSchema,
  emptyDeliveryAddress,
  fullAddressLines,
  publicDestination,
  type DeliveryAddress,
} from './address.js'

const address: DeliveryAddress = {
  countryCode: 'ID',
  countryName: 'Indonesia',
  provinceCode: '32',
  provinceName: 'Jawa Barat',
  regencyCode: '32.04',
  regencyName: 'Kabupaten Bandung',
  districtCode: '32.04.05',
  districtName: 'Cileunyi',
  villageCode: '32.04.05.2001',
  villageName: 'Cileunyi Kulon',
  streetAddress: 'Jl. Gudang Raya 12',
  postalCode: '40621',
  recipientName: 'Dewi',
  recipientPhone: '+62 811 000 111',
}

// helper: ambil nama field yang gagal validasi.
const paths = (input: object) =>
  deliveryAddressInputSchema
    .safeParse({ ...emptyDeliveryAddress(), ...input })
    .error?.issues.map((issue) => String(issue.path[0])) ?? []

describe('delivery address', () => {
  it('keeps street, village and contact out of the public summary', () => {
    expect(publicDestination(address)).toBe('Kecamatan Cileunyi, Kabupaten Bandung, Jawa Barat, Indonesia')
    expect(fullAddressLines(address).join('\n')).toContain('Jl. Gudang Raya 12')
  })

  it('requires regions and a 5 digit postal code for Indonesia', () => {
    expect(paths({ streetAddress: 'Jl. Gudang 1' })).toEqual([
      'provinceCode',
      'regencyCode',
      'districtCode',
      'postalCode',
    ])
  })

  it('does not ask international addresses for Indonesian regions', () => {
    expect(paths({ countryCode: 'SG', cityName: 'Singapore', streetAddress: '10 Pasir Panjang Rd' })).toEqual([])
    expect(paths({ countryCode: 'SG', streetAddress: '10 Pasir Panjang Rd' })).toEqual(['cityName'])
  })
})
