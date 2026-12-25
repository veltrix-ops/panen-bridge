<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { ArrowRight, PlusCircle } from '@lucide/vue'
import type { BuyerRequestCountsDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatNumber } from '../../lib/format'
import AppAlert from '../../components/ui/AppAlert.vue'
import AppTabs from '../../components/ui/AppTabs.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

interface RequestItem extends BuyerRequestCountsDto {
  id: string
  title: string
  commodity: string
  targetQuantity: number
  minRequestQuantity: number | null
  unit: string
  destination: string
  deadline: string
  status: string
  provinceName: string | null
  regencyName: string | null
  districtName: string | null
  poolId: string
  poolStatus: string
  intakeOpen: boolean
}

type RequestFilterTab = 'all' | 'attention' | 'active' | 'done'
const FILTER_TABS: RequestFilterTab[] = ['all', 'attention', 'active', 'done']

const route = useRoute()
const router = useRouter()
const rows = ref<RequestItem[]>([])
const loading = ref(true)
const error = ref('')
const tab = ref<RequestFilterTab>('all')

function applyTab(next: RequestFilterTab) {
  tab.value = next
  const query = { ...route.query }
  if (next === 'all') delete query.tab
  else query.tab = next
  void router.replace({ query })
}

function onTabChange(value: string) {
  if ((FILTER_TABS as string[]).includes(value)) applyTab(value as RequestFilterTab)
}

const needsAttention = (row: RequestItem) =>
  row.pendingOfferCount > 0 || row.pendingQuotationCount > 0
const isActive = (row: RequestItem) =>
  row.status === 'open' || row.status === 'partially_fulfilled'

const tabs = computed(() => [
  { id: 'all', label: 'Semua', count: rows.value.length },
  {
    id: 'attention',
    label: 'Butuh tindakan',
    count: rows.value.filter(needsAttention).length,
    tone: 'warning' as const,
  },
  { id: 'active', label: 'Aktif', count: rows.value.filter(isActive).length },
  {
    id: 'done',
    label: 'Selesai',
    count: rows.value.filter((row) => !isActive(row)).length,
  },
])

const filteredRows = computed(() => {
  if (tab.value === 'attention') return rows.value.filter(needsAttention)
  if (tab.value === 'active') return rows.value.filter(isActive)
  if (tab.value === 'done') return rows.value.filter((row) => !isActive(row))
  return rows.value
})

function regionLabel(row: RequestItem): string {
  return (
    [row.districtName, row.regencyName, row.provinceName].filter(Boolean).join(', ') ||
    'Wilayah belum diisi'
  )
}

function nextStep(row: RequestItem): string {
  if (row.pendingOfferCount > 0) {
    return `${row.pendingOfferCount} penawaran supplier menunggu keputusan`
  }
  if (row.pendingQuotationCount > 0) {
    return `${row.pendingQuotationCount} quotation layanan menunggu persetujuan`
  }
  if (!isActive(row)) return 'Transaksi tidak menerima penawaran baru'
  if (row.offerCount === 0) return 'Menunggu penawaran supplier'
  if (row.serviceAssignmentCount > 0 && row.serviceRequestCount === 0) {
    return 'Siapkan kebutuhan layanan'
  }
  return `${row.offerCount} penawaran · ${row.serviceRequestCount} kebutuhan layanan`
}

onMounted(async () => {
  const queryValue = route.query.tab
  if (typeof queryValue === 'string' && (FILTER_TABS as string[]).includes(queryValue)) {
    tab.value = queryValue as RequestFilterTab
  }
  try {
    const result = await apiFetch<{ data: RequestItem[] }>('/buyer/requests')
    rows.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Permintaan gagal dimuat.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="space-y-5">
    <PageHeader
      eyebrow="PanenPool"
      title="Permintaan saya"
      description="Setiap permintaan menjadi pusat transaksi: penawaran supplier, mitra layanan, booking, dan chat tetap terhubung."
    >
      <template #meta>
        <DemoTag label="Demo data" />
      </template>
      <template #actions>
        <RouterLink
          to="/app/buyer/requests/create"
          class="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover"
        >
          <PlusCircle class="size-4" aria-hidden="true" />
          Buat permintaan
        </RouterLink>
      </template>
    </PageHeader>

    <AppTabs
      :model-value="tab"
      :tabs="tabs"
      label="Filter permintaan"
      id-base="buyer-requests"
      @update:model-value="onTabChange"
    />

    <AppAlert v-if="error" tone="danger" title="Gagal memuat permintaan">{{ error }}</AppAlert>
    <p v-if="loading" class="app-panel p-5 text-sm text-muted-strong">Memuat permintaan...</p>
    <EmptyState
      v-else-if="rows.length === 0"
      title="Belum ada RFQ"
      description="Buat permintaan pertama untuk membuka PanenPool dan mengundang supplier."
    >
      <RouterLink
        to="/app/buyer/requests/create"
        class="inline-flex rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
      >
        Buat permintaan
      </RouterLink>
    </EmptyState>
    <EmptyState
      v-else-if="filteredRows.length === 0"
      title="Tidak ada permintaan pada filter ini"
      description="Pilih tab lain untuk melihat seluruh permintaan."
    />

    <div v-else class="grid gap-3">
      <RouterLink
        v-for="row in filteredRows"
        :key="row.id"
        :to="`/app/buyer/requests/${row.id}`"
        class="group rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 class="font-display text-lg font-bold text-text">{{ row.title }}</h2>
            <p class="mt-1 text-sm text-muted-strong">
              {{ row.commodity }} · {{ formatNumber(row.targetQuantity) }} {{ row.unit }} ·
              {{ row.destination }}
            </p>
            <p class="mt-1 text-xs text-muted-strong">Wilayah target: {{ regionLabel(row) }}</p>
          </div>
          <div class="flex shrink-0 flex-col items-end gap-1.5">
            <div class="flex flex-wrap justify-end gap-1.5">
              <StatusBadge v-bind="statusMeta('rfq', row.status)" />
              <StatusBadge v-bind="statusMeta('pool', row.poolStatus)" />
            </div>
            <span
              v-if="row.pendingOfferCount > 0 || row.pendingQuotationCount > 0"
              class="rounded-full bg-harvest-soft px-2.5 py-0.5 text-xs font-semibold text-harvest"
            >
              Butuh keputusan
            </span>
          </div>
        </div>

        <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <div class="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-strong">
            <span>Minimum offer {{ row.minRequestQuantity ?? '-' }} {{ row.unit }}</span>
            <span>Deadline {{ formatDate(row.deadline) }}</span>
            <span class="font-medium text-text">{{ nextStep(row) }}</span>
          </div>
          <span class="inline-flex items-center gap-1 text-sm font-semibold text-primary">
            Buka transaksi
            <ArrowRight class="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </div>
      </RouterLink>
    </div>
  </section>
</template>
