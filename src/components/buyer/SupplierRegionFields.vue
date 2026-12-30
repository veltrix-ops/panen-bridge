<script setup lang="ts">
/** Filter wilayah target pemasok: provinsi, kabupaten/kota, kecamatan. */
import { onMounted } from 'vue'
import { useIndonesiaRegions, type RegionLevel } from '../../composables/useIndonesiaRegions'
import SearchableSelect from '../ui/SearchableSelect.vue'

export interface SupplierRegion {
  provinceCode: string
  regencyCode: string
  districtCode: string
}

const region = defineModel<SupplierRegion>({ required: true })
defineProps<{ errors: Partial<SupplierRegion> }>()

const { levels, load } = useIndonesiaRegions()

// Ganti level atas otomatis reset level di bawahnya.
function choose(level: RegionLevel, code: string) {
  if (level === 'provinces') {
    region.value = { provinceCode: code, regencyCode: '', districtCode: '' }
    void load('regencies', code)
  } else if (level === 'regencies') {
    region.value = { ...region.value, regencyCode: code, districtCode: '' }
    void load('districts', code)
  } else region.value = { ...region.value, districtCode: code }
}

onMounted(() => load('provinces'))
</script>

<template>
  <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
    <!-- cascading: dropdown bawah disabled sampai atasnya dipilih. -->
    <SearchableSelect
      id="supplier-province"
      label="Provinsi"
      placeholder="Cari provinsi"
      :options="levels.provinces.options"
      :loading="levels.provinces.loading"
      :load-error="levels.provinces.error"
      :error="errors.provinceCode"
      :model-value="region.provinceCode"
      @update:model-value="choose('provinces', $event)"
      @retry="load('provinces')"
    />
    <SearchableSelect
      id="supplier-regency"
      label="Kabupaten/Kota"
      placeholder="Cari kabupaten/kota"
      :disabled="!region.provinceCode"
      :options="levels.regencies.options"
      :loading="levels.regencies.loading"
      :load-error="levels.regencies.error"
      :error="errors.regencyCode"
      :model-value="region.regencyCode"
      @update:model-value="choose('regencies', $event)"
      @retry="load('regencies', region.provinceCode)"
    />
    <SearchableSelect
      id="supplier-district"
      label="Kecamatan"
      placeholder="Cari kecamatan"
      :disabled="!region.regencyCode"
      :options="levels.districts.options"
      :loading="levels.districts.loading"
      :load-error="levels.districts.error"
      :error="errors.districtCode"
      :model-value="region.districtCode"
      @update:model-value="choose('districts', $event)"
      @retry="load('districts', region.regencyCode)"
    />
  </div>
</template>
