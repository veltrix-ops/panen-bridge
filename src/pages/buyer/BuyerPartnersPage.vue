<!-- Halaman direktori mitra layanan: cari, filter jenis dan area. -->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import type { ProviderDirectoryItemDto, ProviderDirectoryMetaDto } from '../../../shared/dto'
import { apiFetch, ApiError } from '../../lib/http'
import { formatMoney } from '../../lib/format'
import RatingSummary from '../../components/rating/RatingSummary.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import PartnerSkeleton from '../../components/skeleton/PartnerSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'
import SearchInput from '../../components/ui/SearchInput.vue'
import VerifiedIcon from '../../components/ui/VerifiedIcon.vue'

const items = ref<ProviderDirectoryItemDto[]>([])
const meta = ref<ProviderDirectoryMetaDto>({ serviceTypes: [], areas: [] })
const serviceType = ref('')
const area = ref('')
const q = ref('')
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')
const hasFilter = computed(() => Boolean(serviceType.value || area.value || q.value.trim()))

/** label harga: rentang, "Mulai ...", atau belum tersedia */
function priceLabel(item: ProviderDirectoryItemDto): string {
  if (item.indicativePriceMin === null && item.indicativePriceMax === null) {
    return 'Harga indikatif belum tersedia'
  }
  if (
    item.indicativePriceMin !== null &&
    item.indicativePriceMax !== null &&
    item.indicativePriceMin !== item.indicativePriceMax
  ) {
    return `${formatMoney(item.indicativePriceMin)} - ${formatMoney(item.indicativePriceMax)}`
  }
  const price = item.indicativePriceMin ?? item.indicativePriceMax
  return `Mulai ${formatMoney(price, 'IDR')}`
}

/** penanda request terakhir, biar respons lama gak menimpa hasil baru */
let latest = 0

async function load() {
  const request = ++latest
  error.value = ''
  const params = new URLSearchParams()
  if (serviceType.value) params.set('serviceType', serviceType.value)
  if (area.value) params.set('area', area.value)
  if (q.value.trim()) params.set('q', q.value.trim())
  try {
    const query = params.toString()
    const result = await apiFetch<{ data: ProviderDirectoryItemDto[]; meta: ProviderDirectoryMetaDto }>(
      `/providers${query ? `?${query}` : ''}`,
    )
    if (request !== latest) return
    items.value = result.data
    meta.value = result.meta
  } catch (caught) {
    if (request !== latest) return
    error.value = caught instanceof ApiError ? caught.message : 'Direktori mitra gagal dimuat.'
  } finally {
    if (request === latest) loading.value = false
  }
}

/** kosongkan semua filter */
function resetFilters() {
  serviceType.value = ''
  area.value = ''
  q.value = ''
}

watch([serviceType, area, q], load)
onMounted(load)
</script>

<template>
  <section class="space-y-4">
    <PageHeader title="Mitra layanan" />

    <!-- bar pencarian dan filter -->
    <form role="search" class="flex flex-wrap gap-2" @submit.prevent>
      <SearchInput v-model="q" label="Cari perusahaan" placeholder="Cari perusahaan" class="min-w-52 flex-1" />
      <select v-model="serviceType" aria-label="Jenis layanan" class="field-select !w-auto">
        <option value="">Semua layanan</option>
        <option v-for="value in meta.serviceTypes" :key="value" :value="value">{{ value }}</option>
      </select>
      <select v-model="area" aria-label="Area layanan" class="field-select !w-auto">
        <option value="">Semua area</option>
        <option v-for="value in meta.areas" :key="value" :value="value">{{ value }}</option>
      </select>
    </form>

    <PartnerSkeleton v-if="skeleton" variant="directory" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <EmptyState v-else-if="items.length === 0" title="Mitra tidak ditemukan">
      <button v-if="hasFilter" type="button" class="btn btn-secondary" @click="resetFilters">
        Hapus filter
      </button>
    </EmptyState>
    <!-- grid kartu mitra -->
    <div v-else class="grid gap-3 md:grid-cols-2">
      <RouterLink
        v-for="item in items"
        :key="item.id"
        :to="`/app/buyer/partners/${item.id}`"
        class="card flex flex-col p-4 transition-colors hover:border-primary"
      >
        <div class="flex items-start justify-between gap-3">
          <h2 class="flex items-center gap-1.5 font-display text-base font-bold">
            {{ item.companyName }}
            <VerifiedIcon v-if="item.verificationStatus === 'verified'" />
          </h2>
        </div>
        <RatingSummary class="mt-1 self-start" :rating="item.rating" />
        <p class="mt-3 text-sm font-medium">{{ item.serviceTypes.join(', ') }}</p>
        <p class="text-sm text-muted">{{ item.coverageAreas.join(', ') }}</p>
        <p class="mt-3 font-semibold tabular-nums">{{ priceLabel(item) }}</p>
      </RouterLink>
    </div>
  </section>
</template>
