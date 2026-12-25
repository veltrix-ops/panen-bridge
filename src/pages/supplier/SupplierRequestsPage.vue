<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Search } from '@lucide/vue'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatNumber } from '../../lib/format'
import AppAlert from '../../components/ui/AppAlert.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import SectionCard from '../../components/ui/SectionCard.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

interface RequestItem {
  id: string
  title: string
  commodity: string
  targetQuantity: number
  minRequestQuantity: number | null
  unit: string
  destination: string
  deadline: string
  status: string
  provinceCode: string | null
  regencyCode: string | null
  districtCode: string | null
  provinceName: string | null
  regencyName: string | null
  districtName: string | null
  useServiceProvider: boolean
  poolId: string
  poolStatus: string
  intakeOpen: boolean
}

interface RegionOption {
  code: string
  name: string
  level: string
  parentCode: string | null
}

const rows = ref<RequestItem[]>([])
const regions = ref<RegionOption[]>([])
const search = ref('')
const province = ref('')
const regency = ref('')
const district = ref('')
const minQuantity = ref<number | undefined>()
const maxQuantity = ref<number | undefined>()
const minOfferQuantity = ref<number | undefined>()
const maxOfferQuantity = ref<number | undefined>()
const loading = ref(true)
const error = ref('')
const showFilters = ref(true)

const provinces = computed(() => regions.value.filter((row) => row.level === 'province'))
const regencies = computed(
  () => regions.value.filter((row) => row.level === 'regency' && row.parentCode === province.value),
)
const districts = computed(
  () => regions.value.filter((row) => row.level === 'district' && row.parentCode === regency.value),
)
const activeFilterCount = computed(() => {
  let count = 0
  if (province.value) count += 1
  if (regency.value) count += 1
  if (district.value) count += 1
  if (minQuantity.value !== undefined) count += 1
  if (maxQuantity.value !== undefined) count += 1
  if (minOfferQuantity.value !== undefined) count += 1
  if (maxOfferQuantity.value !== undefined) count += 1
  return count
})

function regionLabel(row: RequestItem): string {
  return (
    [row.districtName, row.regencyName, row.provinceName].filter(Boolean).join(', ') ||
    'Wilayah belum diisi'
  )
}

function setQuantityParam(params: URLSearchParams, key: string, value: number | undefined) {
  if (value === undefined || value === null || String(value).trim() === '') return
  const parsed = Number(value)
  if (Number.isFinite(parsed) && parsed >= 0) params.set(key, String(parsed))
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const params = new URLSearchParams()
    if (search.value) params.set('search', search.value)
    if (province.value) params.set('province', province.value)
    if (regency.value) params.set('regency', regency.value)
    if (district.value) params.set('district', district.value)
    setQuantityParam(params, 'minQuantity', minQuantity.value)
    setQuantityParam(params, 'maxQuantity', maxQuantity.value)
    setQuantityParam(params, 'minOfferQuantity', minOfferQuantity.value)
    setQuantityParam(params, 'maxOfferQuantity', maxOfferQuantity.value)
    const result = await apiFetch<{ data: RequestItem[] }>(
      `/pools/requests${params.size ? `?${params}` : ''}`,
    )
    rows.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Permintaan gagal dimuat.'
  } finally {
    loading.value = false
  }
}

function reset() {
  search.value = ''
  province.value = ''
  regency.value = ''
  district.value = ''
  minQuantity.value = undefined
  maxQuantity.value = undefined
  minOfferQuantity.value = undefined
  maxOfferQuantity.value = undefined
  void load()
}

onMounted(async () => {
  await load()
  try {
    const result = await apiFetch<{ data: RegionOption[] }>('/pools/regions')
    regions.value = result.data
  } catch {
    regions.value = []
  }
})
</script>

<template>
  <section class="space-y-5">
    <PageHeader
      eyebrow="Pasar permintaan"
      title="Cari RFQ"
      description="Temukan permintaan buyer yang sesuai wilayah, kapasitas, dan minimum offer Anda."
    >
      <template #meta>
        <DemoTag label="Demo data" />
      </template>
    </PageHeader>

    <SectionCard>
      <form class="grid gap-3 md:grid-cols-2 lg:grid-cols-4" @submit.prevent="load">
        <div class="space-y-1 md:col-span-2 lg:col-span-4">
          <label class="block space-y-1">
            <span class="field-label">Cari judul atau komoditas</span>
            <input
              v-model="search"
              autocomplete="off"
              class="field-input"
              placeholder="Cari RFQ atau komoditas"
              @keyup.enter="load"
            />
          </label>
          <div class="flex gap-2">
            <button
              type="submit"
              class="inline-flex h-11 shrink-0 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover"
            >
              <Search class="size-4" aria-hidden="true" />
              Terapkan
            </button>
            <button
              type="button"
              class="inline-flex h-11 shrink-0 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
              @click="reset"
            >
              Reset
            </button>
          </div>
        </div>
        <label class="space-y-1">
          <span class="field-label">Provinsi target</span>
          <select
            v-model="province"
            class="field-select"
            @change="regency = ''; district = ''"
          >
            <option value="">Semua provinsi</option>
            <option v-for="item in provinces" :key="item.code" :value="item.code">
              {{ item.name }}
            </option>
          </select>
        </label>
        <label class="space-y-1">
          <span class="field-label">Kabupaten/Kota</span>
          <select v-model="regency" class="field-select" @change="district = ''">
            <option value="">Semua kabupaten</option>
            <option v-for="item in regencies" :key="item.code" :value="item.code">
              {{ item.name }}
            </option>
          </select>
        </label>
        <label class="space-y-1">
          <span class="field-label">Kecamatan</span>
          <select v-model="district" class="field-select">
            <option value="">Semua kecamatan</option>
            <option v-for="item in districts" :key="item.code" :value="item.code">
              {{ item.name }}
            </option>
          </select>
        </label>
        <div class="flex items-end">
          <button
            type="button"
            class="h-11 w-full rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
            :aria-expanded="showFilters"
            aria-controls="supplier-request-quantity-filters"
            @click="showFilters = !showFilters"
          >
            {{
              showFilters
                ? 'Sembunyikan filter kuantitas'
                : `Filter kuantitas${activeFilterCount ? ` (${activeFilterCount})` : ''}`
            }}
          </button>
        </div>
        <div
          v-show="showFilters"
          id="supplier-request-quantity-filters"
          class="grid gap-3 md:col-span-2 md:grid-cols-2 lg:col-span-4 lg:grid-cols-4"
        >
          <label class="space-y-1">
            <span class="field-label">Min total (target quantity)</span>
            <input
              v-model.number="minQuantity"
              type="number"
              min="0"
              autocomplete="off" class="field-input"
              placeholder="mis. 1.000"
            />
          </label>
          <label class="space-y-1">
            <span class="field-label">Max total (target quantity)</span>
            <input
              v-model.number="maxQuantity"
              type="number"
              min="0"
              autocomplete="off" class="field-input"
              placeholder="mis. 2.500"
            />
          </label>
          <label class="space-y-1">
            <span class="field-label">Min offer (minimum quantity)</span>
            <input
              v-model.number="minOfferQuantity"
              type="number"
              min="0"
              autocomplete="off" class="field-input"
              placeholder="mis. 500"
            />
          </label>
          <label class="space-y-1">
            <span class="field-label">Max offer (minimum quantity)</span>
            <input
              v-model.number="maxOfferQuantity"
              type="number"
              min="0"
              autocomplete="off" class="field-input"
              placeholder="mis. 700"
            />
          </label>
        </div>
      </form>
    </SectionCard>

    <AppAlert v-if="error" tone="danger" title="Permintaan tidak dapat dimuat">{{ error }}</AppAlert>
    <p v-if="loading" class="text-sm text-muted-strong">Memuat permintaan...</p>
    <EmptyState
      v-else-if="rows.length === 0"
      title="Tidak ada request"
      description="Coba ubah kombinasi filter atau reset pencarian."
    />

    <div v-else class="grid gap-3">
      <RouterLink
        v-for="row in rows"
        :key="row.id"
        :to="`/app/supplier/requests/${row.id}`"
        class="group rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 class="font-display text-lg font-bold">{{ row.title }}</h2>
            <p class="mt-1 text-sm text-muted-strong">
              {{ row.commodity }} · {{ formatNumber(row.targetQuantity) }} {{ row.unit }} ·
              {{ row.destination }}
            </p>
          </div>
          <div class="flex shrink-0 flex-col items-end gap-1.5">
            <div class="flex flex-wrap justify-end gap-1.5">
              <StatusBadge v-bind="statusMeta('rfq', row.status)" />
              <StatusBadge v-bind="statusMeta('pool', row.poolStatus)" />
            </div>
            <span class="text-xs text-muted-strong">Deadline {{ formatDate(row.deadline) }}</span>
          </div>
        </div>
        <div class="mt-3 grid gap-1 border-t border-border pt-3 text-sm text-muted-strong sm:grid-cols-2">
          <p>
            Minimum offer
            <span class="font-semibold text-text">
              {{ formatNumber(row.minRequestQuantity ?? 0) }} {{ row.unit }}
            </span>
          </p>
          <p>Wilayah target: {{ regionLabel(row) }}</p>
        </div>
        <p v-if="row.useServiceProvider" class="mt-1 text-xs text-primary">
          Menggunakan Service Provider (opsional)
        </p>
      </RouterLink>
    </div>
  </section>
</template>
