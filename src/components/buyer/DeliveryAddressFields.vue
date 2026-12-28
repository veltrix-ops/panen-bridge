<script setup lang="ts">
import { onMounted } from 'vue'
import { COUNTRY_OPTIONS, emptyDeliveryAddress, type DeliveryAddressInput } from '../../../shared/address'
import { useIndonesiaRegions, type RegionLevel } from '../../composables/useIndonesiaRegions'
import SearchableSelect from '../ui/SearchableSelect.vue'
import { formatPhone } from '../../../shared/phone'
import { confirmDiscard } from '../../lib/unsaved'

const address = defineModel<Required<DeliveryAddressInput>>({ required: true })
defineProps<{ errors: Record<string, string> }>()

const { levels, load, reset } = useIndonesiaRegions()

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
  reset('regencies')
}

function choose(level: RegionLevel, code: string) {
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
        :options="levels.districts.options"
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
        :options="levels.villages.options"
        :loading="levels.villages.loading"
        :load-error="levels.villages.error"
        :model-value="address.villageCode ?? ''"
        @update:model-value="choose('villages', $event)"
        @retry="load('villages', address.districtCode)"
      />
    </template>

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
      <span class="field-label">
        Kode pos <span v-if="address.countryCode !== 'ID'" class="font-normal text-muted">opsional</span>
      </span>
      <input
        v-model="address.postalCode" :placeholder="address.countryCode === 'ID' ? 'Contoh: 40623' : 'Contoh: 117438'"
        maxlength="12"
        class="field-input"
        autocomplete="postal-code"
        :inputmode="address.countryCode === 'ID' ? 'numeric' : 'text'"
        :aria-invalid="Boolean(errors.postalCode)"
      />
      <span v-if="errors.postalCode" class="field-hint block !text-danger">{{ errors.postalCode }}</span>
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
