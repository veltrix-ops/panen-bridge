<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'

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
  provinceCode: string
  regencyCode: string
  districtCode: string
  useServiceProvider: boolean
}

const rows = ref<RequestItem[]>([])
const regions = ref<{ code: string; name: string; level: string; parentCode: string | null }[]>([])
const search = ref('')
const province = ref('')
const regency = ref('')
const district = ref('')
const minQuantity = ref<number | undefined>()
const maxQuantity = ref<number | undefined>()
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  try {
    const params = new URLSearchParams()
    if (search.value) params.set('search', search.value)
    if (province.value) params.set('province', province.value)
    if (regency.value) params.set('regency', regency.value)
    if (district.value) params.set('district', district.value)
    if (minQuantity.value) params.set('minQuantity', String(minQuantity.value))
    if (maxQuantity.value) params.set('maxQuantity', String(maxQuantity.value))
    const result = await apiFetch<{ data: RequestItem[] }>(`/pools/requests${params.size ? `?${params}` : ''}`)
    rows.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Permintaan gagal dimuat.'
  } finally {
    loading.value = false
  }
}

function reset() {
  search.value = ''; province.value = ''; regency.value = ''; district.value = ''
  minQuantity.value = undefined; maxQuantity.value = undefined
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
    <div class="grid gap-3 rounded-lg border border-border bg-surface p-4 md:grid-cols-3 lg:grid-cols-6">
      <input v-model="search" class="h-10 rounded-md border border-border px-3 text-sm" placeholder="Cari RFQ atau komoditas" @keyup.enter="load" />
      <select v-model="province" class="h-10 rounded-md border border-border px-3 text-sm" @change="regency = ''; district = ''"><option value="">Semua provinsi</option><option v-for="item in regions.filter((row) => row.level === 'province')" :key="item.code" :value="item.code">{{ item.name }}</option></select>
      <select v-model="regency" class="h-10 rounded-md border border-border px-3 text-sm" @change="district = ''"><option value="">Semua kabupaten</option><option v-for="item in regions.filter((row) => row.level === 'regency' && row.parentCode === province)" :key="item.code" :value="item.code">{{ item.name }}</option></select>
      <select v-model="district" class="h-10 rounded-md border border-border px-3 text-sm"><option value="">Semua kecamatan</option><option v-for="item in regions.filter((row) => row.level === 'district' && row.parentCode === regency)" :key="item.code" :value="item.code">{{ item.name }}</option></select>
      <input v-model.number="minQuantity" type="number" min="0" class="h-10 rounded-md border border-border px-3 text-sm" placeholder="Min total" />
      <input v-model.number="maxQuantity" type="number" min="0" class="h-10 rounded-md border border-border px-3 text-sm" placeholder="Max total" />
      <div class="flex gap-2 md:col-span-3 lg:col-span-6">
        <button type="button" class="h-10 rounded-md bg-primary px-4 text-sm font-semibold text-on-primary" @click="load">Terapkan</button>
        <button type="button" class="h-10 rounded-md border border-border px-4 text-sm" @click="reset">Reset</button>
      </div>
    </div>
    <p v-if="loading" class="text-sm text-muted-strong">Memuat permintaan...</p>
    <p v-else-if="error" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
    <EmptyState v-else-if="rows.length === 0" title="Tidak ada request" description="Coba ubah kombinasi filter." />
    <div v-else class="grid gap-3">
      <RouterLink v-for="row in rows" :key="row.id" :to="`/app/supplier/requests/${row.id}`" class="rounded-lg border border-border bg-surface p-4 hover:border-primary">
        <div class="flex items-start justify-between gap-3"><div><h2 class="font-display font-bold">{{ row.title }}</h2><p class="mt-1 text-sm text-muted-strong">{{ row.commodity }} · {{ row.targetQuantity }} {{ row.unit }}</p></div><span class="text-xs text-muted-strong">{{ row.status }}</span></div>
        <p class="mt-3 text-sm">Minimum offer {{ row.minRequestQuantity ?? '-' }} {{ row.unit }} · Deadline {{ row.deadline }}</p>
        <p v-if="row.useServiceProvider" class="mt-1 text-xs text-primary">Menggunakan Service Provider (opsional)</p>
      </RouterLink>
    </div>
  </section>
</template>
