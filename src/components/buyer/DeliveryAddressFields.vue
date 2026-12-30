<script setup lang="ts">
/** Field alamat pengiriman: kode pos mengisi wilayah otomatis, dropdown wilayah buat Indonesia, input bebas buat luar negeri. */
import { computed, onMounted, ref } from 'vue'
import { COUNTRY_OPTIONS, emptyDeliveryAddress, type DeliveryAddressInput } from '../../../shared/address'
import { useIndonesiaRegions, type RegionLevel } from '../../composables/useIndonesiaRegions'
import SearchableSelect from '../ui/SearchableSelect.vue'
import { formatPhone } from '../../../shared/phone'
import { confirmDiscard } from '../../lib/unsaved'
import { apiFetch, ApiError } from '../../lib/http'
import type { PostalMatch } from '../../../server/services/kodepos'

// v-model dari parent; errors juga dikelola parent.
const address = defineModel<Required<DeliveryAddressInput>>({ required: true })
defineProps<{ errors: Record<string, string> }>()

const { levels, load, reset } = useIndonesiaRegions()

/** Hasil pencarian kode pos; selama ada, kecamatan dan desa dipersempit ke sini. */
const matches = ref<PostalMatch[]>([])
const lookupStatus = ref('Ketik 5 angka, wilayah terisi otomatis.')
let lookup = 0

function clearLookup() {
  lookup += 1
  matches.value = []
  lookupStatus.value = 'Ketik 5 angka, wilayah terisi otomatis.'
}

/** Kode kalau cuma satu kemungkinan; lebih dari satu dibiarkan dipilih pengguna. */
const only = (codes: (string | null)[]) => (new Set(codes).size === 1 ? (codes[0] ?? '') : '')

function narrowed(level: 'districts' | 'villages') {
  const options = levels[level].options
  const codes = new Set(matches.value.map((m) => (level === 'districts' ? m.districtCode : m.villageCode)))
  const subset = options.filter((option) => codes.has(option.value))
  return subset.length ? subset : options
}
const districtOptions = computed(() => narrowed('districts'))
const villageOptions = computed(() => narrowed('villages'))

async function onPostalCode(event: Event) {
  const code = (event.target as HTMLInputElement).value
  address.value = { ...address.value, postalCode: code }
  clearLookup()
  if (address.value.countryCode !== 'ID' || !/^\d{5}$/.test(code)) return
  const current = lookup
  lookupStatus.value = 'Mencari wilayah...'
  try {
    const { data } = await apiFetch<{ data: PostalMatch[] }>(`/wilayah/postal/${code}`)
    if (current !== lookup) return
    if (!data.length) {
      lookupStatus.value = 'Kode pos tidak ditemukan, pilih wilayah manual.'
      return
    }
    matches.value = data
    const provinceCode = only(data.map((m) => m.provinceCode))
    const regencyCode = only(data.map((m) => m.regencyCode))
    const districtCode = only(data.map((m) => m.districtCode))
    const villageCode = only(data.map((m) => m.villageCode))
    address.value = { ...address.value, provinceCode, regencyCode, districtCode, villageCode }
    lookupStatus.value = districtCode && villageCode ? 'Wilayah terisi otomatis.' : 'Lengkapi pilihan wilayah di bawah.'
    // Berurutan: memuat tingkat atas mengosongkan tingkat di bawahnya.
    await load('regencies', provinceCode)
    if (current === lookup) await load('districts', regencyCode)
    if (current === lookup) await load('villages', districtCode)
  } catch (caught) {
    if (current !== lookup) return
    const reason = caught instanceof ApiError ? caught.message : 'Pencarian kode pos gagal.'
    lookupStatus.value = `${reason} Pilih wilayah manual.`
  }
}

// Ganti negara = reset isian lokasi, konfirmasi dulu kalau sudah terisi.
async function changeCountry(countryCode: string) {
  const value = address.value
  const filled = [
    value.provinceCode,
    value.stateName,
    value.cityName,
    value.areaName,
    value.streetAddress,
    value.postalCode,
  ].some(Boolean)
  if (filled && !(await confirmDiscard())) return
  // Isian wilayah dan alamat bergantung pada negara; kontak penerima tetap.
  const { recipientName, recipientPhone } = address.value
  address.value = { ...emptyDeliveryAddress(), countryCode, recipientName, recipientPhone }
  clearLookup()
  reset('regencies')
}

// Pilih wilayah: kosongkan turunannya, lalu load level berikutnya.
function choose(level: RegionLevel, code: string) {
  // Pilih provinsi/kabupaten sendiri = tidak lagi mengikuti hasil kode pos.
  if (level === 'provinces' || level === 'regencies') clearLookup()
  const next = { ...address.value }
  if (level === 'provinces') Object.assign(next, { provinceCode: code, regencyCode: '', districtCode: '', villageCode: '' })
  if (level === 'regencies') Object.assign(next, { regencyCode: code, districtCode: '', villageCode: '' })
  if (level === 'districts') Object.assign(next, { districtCode: code, villageCode: '' })
  if (level === 'villages') next.villageCode = code
  address.value = next
  if (level === 'provinces') void load('regencies', code)
  if (level === 'regencies') void load('districts', code)
  if (level === 'districts') void load('villages', code)
}

/** Format saat mengetik, dengan kursor tetap di belakang angka yang sama. */
function onPhone(event: Event) {
  const input = event.target as HTMLInputElement
  const before = input.value.slice(0, input.selectionStart ?? 0).replace(/[^\d+]/g, '').length
  const next = formatPhone(input.value)
  let caret = 0
  for (let seen = 0; caret < next.length && seen < before; caret += 1) {
    if (/[\d+]/.test(next[caret]!)) seen += 1
  }
  input.value = next
  input.setSelectionRange(caret, caret)
  address.value.recipientPhone = next
}

// Mode edit: isi ulang opsi dropdown sesuai alamat tersimpan.
onMounted(() => {
  void load('provinces').then(() => {
    const { provinceCode, regencyCode, districtCode } = address.value
    // Berurutan: memuat tingkat atas mengosongkan tingkat di bawahnya.
    if (!provinceCode) return
    return load('regencies', provinceCode)
      .then(() => load('districts', regencyCode))
      .then(() => load('villages', districtCode))
  })
})
</script>

<template>
  <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
    <SearchableSelect
      id="address-country"
      label="Negara tujuan"
      class="sm:col-span-2"
      :options="COUNTRY_OPTIONS"
      :model-value="address.countryCode"
      :error="errors.countryCode"
      @update:model-value="changeCountry"
    />

    <label class="block sm:col-span-2">
      <span class="field-label">
        Kode pos <span v-if="address.countryCode !== 'ID'" class="font-normal text-muted">opsional</span>
      </span>
      <input
        :value="address.postalCode"
        @input="onPostalCode"
        :placeholder="address.countryCode === 'ID' ? 'Contoh: 40623' : 'Contoh: 117438'"
        maxlength="12"
        class="field-input"
        autocomplete="postal-code"
        :inputmode="address.countryCode === 'ID' ? 'numeric' : 'text'"
        :aria-invalid="Boolean(errors.postalCode)"
      />
      <span v-if="errors.postalCode" class="field-hint block !text-danger">{{ errors.postalCode }}</span>
      <span v-if="address.countryCode === 'ID'" class="field-hint block" role="status">{{ lookupStatus }}</span>
    </label>

    <!-- Indonesia: cascading select provinsi sampai desa. -->
    <template v-if="address.countryCode === 'ID'">
      <SearchableSelect
        id="address-province"
        label="Provinsi"
        placeholder="Cari provinsi"
        :options="levels.provinces.options"
        :loading="levels.provinces.loading"
        :load-error="levels.provinces.error"
        :error="errors.provinceCode"
        :model-value="address.provinceCode ?? ''"
        @update:model-value="choose('provinces', $event)"
        @retry="load('provinces')"
      />
      <SearchableSelect
        id="address-regency"
        label="Kabupaten/Kota"
        placeholder="Cari kabupaten/kota"
        :disabled="!address.provinceCode"
        :options="levels.regencies.options"
        :loading="levels.regencies.loading"
        :load-error="levels.regencies.error"
        :error="errors.regencyCode"
        :model-value="address.regencyCode ?? ''"
        @update:model-value="choose('regencies', $event)"
        @retry="load('regencies', address.provinceCode)"
      />
      <SearchableSelect
        id="address-district"
        label="Kecamatan"
        placeholder="Cari kecamatan"
        :disabled="!address.regencyCode"
        :options="districtOptions"
        :loading="levels.districts.loading"
        :load-error="levels.districts.error"
        :error="errors.districtCode"
        :model-value="address.districtCode ?? ''"
        @update:model-value="choose('districts', $event)"
        @retry="load('districts', address.regencyCode)"
      />
      <SearchableSelect
        id="address-village"
        label="Desa/Kelurahan"
        optional
        placeholder="Cari desa/kelurahan"
        :disabled="!address.districtCode"
        :options="villageOptions"
        :loading="levels.villages.loading"
        :load-error="levels.villages.error"
        :model-value="address.villageCode ?? ''"
        @update:model-value="choose('villages', $event)"
        @retry="load('villages', address.districtCode)"
      />
    </template>

    <!-- Luar negeri: teks bebas. -->
    <template v-else>
      <label class="block">
        <span class="field-label">State/Provinsi <span class="font-normal text-muted">opsional</span></span>
        <input v-model="address.stateName" placeholder="Contoh: Selangor" maxlength="80" class="field-input" autocomplete="address-level1" />
      </label>
      <label class="block">
        <span class="field-label">Kota</span>
        <input
          v-model="address.cityName" placeholder="Contoh: Kuala Lumpur"
          maxlength="80"
          class="field-input"
          autocomplete="address-level2"
          :aria-invalid="Boolean(errors.cityName)"
        />
        <span v-if="errors.cityName" class="field-hint block !text-danger">{{ errors.cityName }}</span>
      </label>
      <label class="block sm:col-span-2">
        <span class="field-label">Distrik/Area <span class="font-normal text-muted">opsional</span></span>
        <input v-model="address.areaName" placeholder="Contoh: Bukit Bintang" maxlength="80" class="field-input" autocomplete="address-level3" />
      </label>
    </template>

    <label class="block sm:col-span-2">
      <!-- detail jalan & kontak penerima, berlaku semua negara. -->
      <span class="field-label">Alamat lengkap</span>
      <textarea
        v-model="address.streetAddress"
        rows="3"
        maxlength="300"
        class="field-textarea"
        autocomplete="street-address"
        placeholder="Nama jalan, nomor bangunan, gudang, atau titik penerimaan"
        :aria-invalid="Boolean(errors.streetAddress)"
      />
      <span v-if="errors.streetAddress" class="field-hint block !text-danger">{{ errors.streetAddress }}</span>
    </label>
    <label class="block">
      <span class="field-label">Nama gudang/penerima <span class="font-normal text-muted">opsional</span></span>
      <input v-model="address.recipientName" placeholder="Contoh: Gudang Cibitung / Budi" maxlength="120" class="field-input" autocomplete="off" />
    </label>
    <label class="block">
      <span class="field-label">Nomor kontak penerima <span class="font-normal text-muted">opsional</span></span>
      <input
        :value="address.recipientPhone"
        type="tel"
        inputmode="tel"
        placeholder="Contoh: 0812-3456-7890"
        @input="onPhone"
        maxlength="30"
        class="field-input"
        autocomplete="off"
        :aria-invalid="Boolean(errors.recipientPhone)"
      />
      <span v-if="errors.recipientPhone" class="field-hint block !text-danger">{{ errors.recipientPhone }}</span>
    </label>
  </div>
</template>
