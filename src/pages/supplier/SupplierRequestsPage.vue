<!-- Marketplace pemasok: cari permintaan pembeli dengan search dan filter. -->
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { SlidersHorizontal } from '@lucide/vue'
import { apiFetch, ApiError } from '../../lib/http'
import { formatAge, formatDate, formatNumber } from '../../lib/format'
import { daysUntil } from '../../lib/deadline'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import PoolSkeleton from '../../components/skeleton/PoolSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'
import SearchInput from '../../components/ui/SearchInput.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

interface RequestItem {
  id: string
  title: string
  targetQuantity: number
  minRequestQuantity: number | null
  unit: string
  destination: string
  deadline: string
  createdAt: string
  provinceName: string | null
  regencyName: string | null
  districtName: string | null
}

interface RegionOption {
  code: string
  name: string
  level: string
  parentCode: string | null
}

const rows = ref<RequestItem[]>([])
const regions = ref<RegionOption[]>([])
/** Permintaan yang sudah diberi kontribusi aktif. */
const submitted = ref(new Set<string>())
const search = ref('')
const province = ref('')
const regency = ref('')
const district = ref('')
const range = ref({ minQuantity: '', maxQuantity: '', minOfferQuantity: '', maxOfferQuantity: '' })
const showFilters = ref(false)
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')
// Handle debounce pencarian.
let timer: number | undefined

// Dropdown wilayah bertingkat: provinsi, kabupaten, kecamatan.
const provinces = computed(() => regions.value.filter((row) => row.level === 'province'))
const regencies = computed(() =>
  regions.value.filter((row) => row.level === 'regency' && row.parentCode === province.value),
)
const districts = computed(() =>
  regions.value.filter((row) => row.level === 'district' && row.parentCode === regency.value),
)
// Jumlah filter aktif untuk label tombol.
const activeFilterCount = computed(
  () =>
    [province.value, regency.value, district.value, ...Object.values(range.value)].filter(
      (value) => String(value) !== '',
    ).length,
)

const regionLabel = (row: RequestItem) =>
  [row.districtName, row.regencyName, row.provinceName].filter(Boolean).join(', ') || 'Semua wilayah'

// Nomor urut request, respons lama yang telat datang diabaikan.
let latest = 0

async function load() {
  const request = ++latest
  loading.value = true
  error.value = ''
  try {
    const params = new URLSearchParams()
    const values = {
      search: search.value,
      province: province.value,
      regency: regency.value,
      district: district.value,
      ...range.value,
    }
    for (const [key, value] of Object.entries(values)) {
      if (String(value) !== '') params.set(key, String(value))
    }
    const result = await apiFetch<{ data: RequestItem[] }>(
      `/pools/requests${params.size ? `?${params}` : ''}`,
    )
    if (request !== latest) return
    rows.value = result.data
  } catch (caught) {
    if (request !== latest) return
    error.value = caught instanceof ApiError ? caught.message : 'Permintaan gagal dimuat.'
  } finally {
    if (request === latest) loading.value = false
  }
}

// Reset filter (kata kunci tidak ikut).
function reset() {
  province.value = ''
  regency.value = ''
  district.value = ''
  range.value = { minQuantity: '', maxQuantity: '', minOfferQuantity: '', maxOfferQuantity: '' }
}

// Debounce 250ms biar tidak spam API tiap ketikan.
watch(
  [search, province, regency, district, range],
  () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(load, 250)
  },
  { deep: true },
)
onUnmounted(() => window.clearTimeout(timer))

// Data pelengkap (wilayah + kontribusi saya) boleh gagal tanpa merusak list utama.
onMounted(async () => {
  await load()
  try {
    const [regionResult, offerResult] = await Promise.all([
      apiFetch<{ data: RegionOption[] }>('/pools/regions'),
      apiFetch<{ data: { requestId: string; status: string }[] }>('/offers/my'),
    ])
    regions.value = regionResult.data
    submitted.value = new Set(
      offerResult.data
        .filter((offer) => !['rejected', 'cancelled', 'failed'].includes(offer.status))
        .map((offer) => offer.requestId),
    )
  } catch {
    regions.value = []
  }
})
</script>

<template>
  <section class="space-y-4">
    <PageHeader title="Cari permintaan" />

    <form role="search" class="flex flex-wrap gap-2" @submit.prevent>
      <SearchInput v-model="search" label="Cari judul" placeholder="Cari judul" class="min-w-52 flex-1" />
      <button
        type="button"
        class="btn h-11"
        :class="showFilters || activeFilterCount ? 'btn-soft' : 'btn-secondary'"
        :aria-expanded="showFilters"
        aria-controls="request-filters"
        @click="showFilters = !showFilters"
      >
        <SlidersHorizontal class="size-4" aria-hidden="true" />
        Filter{{ activeFilterCount ? ` (${activeFilterCount})` : '' }}
      </button>
    </form>

        <!-- Panel filter: wilayah dan rentang kuantitas -->
    <div v-if="showFilters" id="request-filters" class="card space-y-4 p-4">
      <div class="grid gap-3 sm:grid-cols-3">
        <label>
          <span class="field-label">Provinsi</span>
          <select v-model="province" class="field-select" @change="regency = ''; district = ''">
            <option value="">Semua provinsi</option>
            <option v-for="item in provinces" :key="item.code" :value="item.code">{{ item.name }}</option>
          </select>
        </label>
        <label>
          <span class="field-label">Kabupaten/Kota</span>
          <select v-model="regency" class="field-select" :disabled="!province" @change="district = ''">
            <option value="">Semua kabupaten/kota</option>
            <option v-for="item in regencies" :key="item.code" :value="item.code">{{ item.name }}</option>
          </select>
        </label>
        <label>
          <span class="field-label">Kecamatan</span>
          <select v-model="district" class="field-select" :disabled="!regency">
            <option value="">Semua kecamatan</option>
            <option v-for="item in districts" :key="item.code" :value="item.code">{{ item.name }}</option>
          </select>
        </label>
      </div>
      <div class="grid gap-4 md:grid-cols-2">
        <fieldset
          v-for="group in [
            { label: 'Target permintaan (kg)', min: 'minQuantity', max: 'maxQuantity' },
            { label: 'Minimum kontribusi (kg)', min: 'minOfferQuantity', max: 'maxOfferQuantity' },
          ] as const"
          :key="group.min"
        >
          <legend class="field-label">{{ group.label }}</legend>
          <div class="flex items-center gap-2">
            <input
              v-model="range[group.min]"
              type="number"
              min="0"
              class="field-input"
              placeholder="Dari"
              :aria-label="`${group.label} dari`"
            />
            <span class="text-muted" aria-hidden="true">-</span>
            <input
              v-model="range[group.max]"
              type="number"
              min="0"
              class="field-input"
              placeholder="Sampai"
              :aria-label="`${group.label} sampai`"
            />
          </div>
        </fieldset>
      </div>
      <div v-if="activeFilterCount" class="flex justify-end">
        <button type="button" class="btn btn-ghost" @click="reset">Hapus filter</button>
      </div>
    </div>

    <PoolSkeleton v-if="skeleton" variant="search" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <EmptyState
      v-else-if="rows.length === 0"
      title="Tidak ada permintaan"
      description="Ubah kata kunci atau filter."
    />

        <!-- Grid kartu permintaan -->
    <ul v-else class="grid gap-3 lg:grid-cols-2">
      <li v-for="row in rows" :key="row.id">
        <RouterLink
          :to="`/app/supplier/requests/${row.id}`"
          class="card block h-full p-4 transition-colors hover:border-primary active:bg-surface-muted"
        >
          <div class="flex items-start justify-between gap-3">
            <h2 class="min-w-0 font-display text-base font-bold">{{ row.title }}</h2>
            <StatusBadge v-if="submitted.has(row.id)" tone="success" label="Sudah diajukan" />
            <StatusBadge v-else-if="daysUntil(row.deadline) <= 7" tone="danger" label="Segera ditutup" />
          </div>
          <p class="text-xs text-muted">Dipublikasikan {{ formatAge(row.createdAt) }}</p>
          <p class="mt-2 font-display text-xl font-bold text-primary tabular-nums">
            {{ formatNumber(row.targetQuantity) }} {{ row.unit }}
          </p>
          <dl class="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <div>
              <dt class="text-muted">Minimum kontribusi</dt>
              <dd class="font-semibold">{{ formatNumber(row.minRequestQuantity ?? 0) }} {{ row.unit }}</dd>
            </div>
            <div>
              <dt class="text-muted">tenggat</dt>
              <dd class="font-semibold">{{ formatDate(row.deadline) }}</dd>
            </div>
            <div class="col-span-2">
              <dt class="text-muted">Wilayah pemasok</dt>
              <dd class="font-semibold">{{ regionLabel(row) }}</dd>
            </div>
          </dl>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>
