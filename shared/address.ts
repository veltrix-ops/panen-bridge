/* Schema, tipe, dan helper alamat pengiriman; dipakai client maupun server. */
import { z } from 'zod'

/** Kode negara ISO 3166-1 alpha-2; nama diambil dari Intl sehingga tidak perlu dependency. */
const COUNTRY_CODES =
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ')

/* nama negara bahasa Indonesia */
const countryNames = new Intl.DisplayNames(['id'], { type: 'region' })

export const countryName = (code: string) => countryNames.of(code) ?? code

/* opsi dropdown negara, urut sesuai label */
export const COUNTRY_OPTIONS = COUNTRY_CODES.map((code) => ({ value: code, label: countryName(code) })).sort(
  (a, b) => a.label.localeCompare(b.label, 'id'),
)

/* field opsional: di-trim, dibatasi panjang, default string kosong */
const optionalText = (max: number) => z.string().trim().max(max).default('')

/* field wajibnya beda antara Indonesia dan luar negeri */
export const deliveryAddressInputSchema = z
  .object({
    countryCode: z.string().refine((code) => COUNTRY_CODES.includes(code), 'Pilih negara tujuan.'),
    provinceCode: optionalText(13),
    regencyCode: optionalText(13),
    districtCode: optionalText(13),
    villageCode: optionalText(13),
    stateName: optionalText(80),
    cityName: optionalText(80),
    areaName: optionalText(80),
    streetAddress: z.string().trim().min(5, 'Tulis alamat lengkap (minimal 5 karakter).').max(300),
    postalCode: optionalText(12),
    recipientName: optionalText(120),
    recipientPhone: optionalText(30).refine(
      (value) => value === '' || (/^\+?[0-9 -]+$/.test(value) && /^\d{8,15}$/.test(value.replace(/\D/g, ''))),
      'Nomor kontak harus 8 sampai 15 angka.',
    ),
  })
  /* validasi kondisional lintas field */
  .superRefine((value, context) => {
    const require = (path: string, message: string) =>
      context.addIssue({ code: 'custom', path: [path], message })
    if (value.countryCode === 'ID') {
      if (!value.provinceCode) require('provinceCode', 'Pilih provinsi.')
      if (!value.regencyCode) require('regencyCode', 'Pilih kabupaten/kota.')
      if (!value.districtCode) require('districtCode', 'Pilih kecamatan.')
      if (!/^\d{5}$/.test(value.postalCode)) require('postalCode', 'Kode pos Indonesia 5 digit.')
    } else {
      if (!value.cityName) require('cityName', 'Isi kota.')
      if (value.postalCode && !/^[A-Za-z0-9 -]{3,}$/.test(value.postalCode)) {
        require('postalCode', 'Kode pos tidak valid.')
      }
    }
  })

export type DeliveryAddressInput = z.input<typeof deliveryAddressInputSchema>

/** Bentuk tersimpan: kode dan nama sebagai snapshot riwayat transaksi. */
export interface DeliveryAddress {
  countryCode: string
  countryName: string
  provinceCode: string | null
  provinceName: string | null
  regencyCode: string | null
  regencyName: string | null
  districtCode: string | null
  districtName: string | null
  villageCode: string | null
  villageName: string | null
  streetAddress: string
  postalCode: string | null
  recipientName: string | null
  recipientPhone: string | null
}

/* state awal form, default negara ID */
export const emptyDeliveryAddress = (): Required<DeliveryAddressInput> => ({
  countryCode: 'ID',
  provinceCode: '',
  regencyCode: '',
  districtCode: '',
  villageCode: '',
  stateName: '',
  cityName: '',
  areaName: '',
  streetAddress: '',
  postalCode: '',
  recipientName: '',
  recipientPhone: '',
})

/* alamat yang disimpan buyer di address book */
export interface SavedAddress {
  id: string
  label: string
  isDefault: boolean
  address: DeliveryAddress
}

/** Bentuk tersimpan kembali menjadi isian form. */
export function toAddressInput(address: DeliveryAddress): Required<DeliveryAddressInput> {
  const isIndonesia = address.countryCode === 'ID'
  return {
    countryCode: address.countryCode,
    provinceCode: address.provinceCode ?? '',
    regencyCode: address.regencyCode ?? '',
    districtCode: address.districtCode ?? '',
    villageCode: address.villageCode ?? '',
    stateName: isIndonesia ? '' : (address.provinceName ?? ''),
    cityName: isIndonesia ? '' : (address.regencyName ?? ''),
    areaName: isIndonesia ? '' : (address.districtName ?? ''),
    streetAddress: address.streetAddress,
    postalCode: address.postalCode ?? '',
    recipientName: address.recipientName ?? '',
    recipientPhone: address.recipientPhone ?? '',
  }
}

/* label otomatis kalau user tidak isi */
export const defaultAddressLabel = (address: DeliveryAddress) =>
  (address.recipientName || address.regencyName || address.countryName).slice(0, 60)

/* gabung bagian yang terisi saja */
const join = (parts: (string | null)[]) => parts.filter(Boolean).join(', ')

/** Ringkasan yang boleh tampil di listing: tanpa jalan, desa, kode pos, atau kontak. */
export function publicDestination(address: DeliveryAddress): string {
  return join([
    address.districtCode ? `Kecamatan ${address.districtName}` : null,
    address.regencyName,
    address.provinceName,
    address.countryName,
  ]).slice(0, 160)
}

/** Alamat penuh, hanya untuk pihak yang terlibat dalam transaksi. */
export function fullAddressLines(address: DeliveryAddress): string[] {
  const isIndonesia = address.countryCode === 'ID'
  return [
    join([address.recipientName, address.recipientPhone]),
    address.streetAddress,
    join([
      isIndonesia && address.villageName ? address.villageName : null,
      address.districtName && isIndonesia ? `Kecamatan ${address.districtName}` : address.districtName,
      address.regencyName,
      address.provinceName,
    ]),
    [address.countryName, address.postalCode].filter(Boolean).join(' '),
  ].filter(Boolean)
}
