/** Validasi dan lengkapi alamat pengiriman sebelum disimpan. */
import type { z } from 'zod'
import { countryName, type DeliveryAddress, type deliveryAddressInputSchema } from '../../shared/address.js'
import { listWilayah, PARENT_PATTERN, type WilayahLevel } from './wilayah.js'

type Input = z.output<typeof deliveryAddressInputSchema>

/** cari satu wilayah berdasarkan kode di bawah parent-nya */
async function find(level: WilayahLevel, code: string, parent = '') {
  if (level !== 'provinces' && !PARENT_PATTERN[level].test(parent)) return null
  return (await listWilayah(level, parent)).find((row) => row.code === code) ?? null
}

/**
 * Nama wilayah selalu diambil dari sumber resmi berdasarkan kode, bukan dari klien.
 * Mengembalikan null bila hierarki kode tidak cocok.
 */
export async function resolveDeliveryAddress(input: Input): Promise<DeliveryAddress | null> {
  const base = {
    countryCode: input.countryCode,
    countryName: countryName(input.countryCode),
    streetAddress: input.streetAddress,
    postalCode: input.postalCode || null,
    recipientName: input.recipientName || null,
    recipientPhone: input.recipientPhone || null,
  }

  /* luar negeri gak punya kode wilayah, cukup teks bebas */
  if (input.countryCode !== 'ID') {
    return {
      ...base,
      provinceCode: null,
      provinceName: input.stateName || null,
      regencyCode: null,
      regencyName: input.cityName,
      districtCode: null,
      districtName: input.areaName || null,
      villageCode: null,
      villageName: null,
    }
  }

  /** Indonesia: cek berjenjang provinsi > kabupaten > kecamatan > desa */
  const province = await find('provinces', input.provinceCode)
  const regency = province && (await find('regencies', input.regencyCode, province.code))
  const district = regency && (await find('districts', input.districtCode, regency.code))
  if (!province || !regency || !district) return null
  const village = input.villageCode ? await find('villages', input.villageCode, district.code) : null
  if (input.villageCode && !village) return null

  return {
    ...base,
    provinceCode: province.code,
    provinceName: province.name,
    regencyCode: regency.code,
    regencyName: regency.name,
    districtCode: district.code,
    districtName: district.name,
    villageCode: village?.code ?? null,
    villageName: village?.name ?? null,
  }
}
