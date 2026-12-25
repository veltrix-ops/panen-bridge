<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import { statusMeta } from '../../../shared/status'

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

const rows = ref<RequestItem[]>([])
const regions = ref<{ code: string; name: string; level: string; parentCode: string | null }[]>([])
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

function regionLabel(row: RequestItem): string {
  return [row.districtName, row.regencyName, row.provinceName].filter(Boolean).join(', ') || 'Wilayah belum diisi'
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
    const result = await apiFetch<{ data: RequestItem[] }>(`/pools/requests${params.size ? `?${params}` : ''}`)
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
    const result = await apiFetch<{ data: typeof regions.value }>('/pools/regions')
    regions.value = result.data
  } catch {
    // Filter wilayah tetap menampilkan pilihan kosong jika referensi gagal dimuat.
  }
})
</script>

<template>
  <section class="space-y-5">
    <header class="flex items-start justify-between gap-4">
      <div><p class="text-sm font-semibold text-primary">Pasar permintaan</p><h1 class="mt-1 font-display text-2xl font-bold">Cari RFQ</h1></div>
      <DemoTag label="Demo data" />
    </header>
    <div class="grid gap-3 rounded-lg border border-border bg-surface p-4 md:grid-cols-2 lg:grid-cols-4">
      <label class="space-y-1 md:col-span-2 lg:col-span-4">
        <span class="text-xs font-semibold text-muted-strong">Cari judul atau komoditas</span>
        <input v-model="search" class="h-10 w-full rounded-md border border-border px-3 text-sm" placeholder="Cari RFQ atau komoditas" @keyup.enter="load" />
      </label>
      <label class="space-y-1">
        <span class="text-xs font-semibold text-muted-strong">Provinsi target</span>
        <select v-model="province" class="h-10 w-full rounded-md border border-border px-3 text-sm" @change="regency = ''; district = ''"><option value="">Semua provinsi</option><option v-for="item in regions.filter((row) => row.level === 'province')" :key="item.code" :value="item.code">{{ item.name }}</option></select>
      </label>
      <label class="space-y-1">
        <span class="text-xs font-semibold text-muted-strong">Kabupaten/Kota</span>
        <select v-model="regency" class="h-10 w-full rounded-md border border-border px-3 text-sm" @change="district = ''"><option value="">Semua kabupaten</option><option v-for="item in regions.filter((row) => row.level === 'regency' && row.parentCode === province)" :key="item.code" :value="item.code">{{ item.name }}</option></select>
      </label>
      <label class="space-y-1">
        <span class="text-xs font-semibold text-muted-strong">Kecamatan</span>
        <select v-model="district" class="h-10 w-full rounded-md border border-border px-3 text-sm"><option value="">Semua kecamatan</option><option v-for="item in regions.filter((row) => row.level === 'district' && row.parentCode === regency)" :key="item.code" :value="item.code">{{ item.name }}</option></select>
      </label>
      <p class="hidden lg:block" aria-hidden="true">&nbsp;</p>
      <label class="space-y-1">
        <span class="text-xs font-semibold text-muted-strong">Min total (target quantity)</span>
        <input v-model.number="minQuantity" type="number" min="0" class="h-10 w-full rounded-md border border-border px-3 text-sm" placeholder="mis. 1.000" />
      </label>
      <label class="space-y-1">
        <span class="text-xs font-semibold text-muted-strong">Max total (target quantity)</span>
        <input v-model.number="maxQuantity" type="number" min="0" class="h-10 w-full rounded-md border border-border px-3 text-sm" placeholder="mis. 2.500" />
      </label>
      <label class="space-y-1">
        <span class="text-xs font-semibold text-muted-strong">Min offer (minimum quantity)</span>
        <input v-model.number="minOfferQuantity" type="number" min="0" class="h-10 w-full rounded-md border border-border px-3 text-sm" placeholder="mis. 500" />
      </label>
      <label class="space-y-1">
        <span class="text-xs font-semibold text-muted-strong">Max offer (minimum quantity)</span>
        <input v-model.number="maxOfferQuantity" type="number" min="0" class="h-10 w-full rounded-md border border-border px-3 text-sm" placeholder="mis. 700" />
      </label>
      <div class="flex gap-2 md:col-span-2 lg:col-span-4">
        <button type="button" class="h-10 rounded-md bg-primary px-4 text-sm font-semibold text-on-primary" @click="load">Terapkan</button>
        <button type="button" class="h-10 rounded-md border border-border px-4 text-sm" @click="reset">Reset</button>
      </div>
    </div>
    <p v-if="loading" class="text-sm text-muted-strong">Memuat permintaan...</p>
    <p v-else-if="error" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
    <EmptyState v-else-if="rows.length === 0" title="Tidak ada request" description="Coba ubah kombinasi filter." />
    <div v-else class="grid gap-3">
      <RouterLink v-for="row in rows" :key="row.id" :to="`/app/supplier/requests/${row.id}`" class="rounded-lg border border-border bg-surface p-4 hover:border-primary">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 class="font-display font-bold">{{ row.title }}</h2>
            <p class="mt-1 text-sm text-muted-strong">{{ row.commodity }} · {{ row.targetQuantity }} {{ row.unit }}</p>
          </div>
          <div class="flex shrink-0 flex-col items-end gap-1">
            <StatusBadge v-bind="statusMeta('rfq', row.status)" />
            <StatusBadge v-bind="statusMeta('pool', row.poolStatus)" />
          </div>
        </div>
        <p class="mt-3 text-sm">Minimum offer {{ row.minRequestQuantity ?? '-' }} {{ row.unit }} · Deadline {{ row.deadline }}</p>
        <p class="mt-1 text-xs text-muted-strong">Wilayah target: {{ regionLabel(row) }}</p>
        <p v-if="row.useServiceProvider" class="mt-1 text-xs text-primary">Menggunakan Service Provider (opsional)</p>
      </RouterLink>
    </div>
  </section>
</template>
