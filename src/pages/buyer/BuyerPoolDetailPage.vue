<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import { formatNumber, formatOfferPrice } from '../../lib/format'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import { statusMeta } from '../../../shared/status'

interface Summary {
  request: {
    id: string
    title: string
    targetQuantity: number
    unit: string
    status: string
    provinceName: string | null
    regencyName: string | null
    districtName: string | null
  }
  pool: { status: string; intakeOpen: boolean }
  totals: { committedQuantity: number; receivedQuantity: number; passedQuantity: number; rejectedQuantity: number; passRate: number; commitmentProgress: number; receivedProgress: number; passedProgress: number }
  offers: { id: string; supplierName: string; status: string; offeredQuantity: number; committedQuantity: number; proposedPrice: number | null }[]
  batches: { id: string; code: string; supplierName: string; receivedQuantity: number; passedQuantity: number; rejectedQuantity: number }[]
}
const route = useRoute()
const data = ref<Summary | null>(null)
const loading = ref(true)
const error = ref('')
onMounted(async () => {
  try {
    const result = await apiFetch<{ data: Summary }>(`/pools/${String(route.params.id)}`)
    data.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'PanenPool gagal dimuat.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div><p class="text-sm font-semibold text-primary">PanenPool</p><h1 class="mt-1 font-display text-2xl font-bold">{{ data?.request.title || 'Detail pool' }}</h1></div>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <StatusBadge v-if="data" v-bind="statusMeta('rfq', data.request.status)" />
        <StatusBadge v-if="data" v-bind="statusMeta('pool', data.pool.status)" />
        <DemoTag label="Demo data" />
      </div>
    </header>
    <p v-if="loading" class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong">Memuat PanenPool...</p>
    <p v-else-if="error" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
    <EmptyState v-else-if="!data" title="PanenPool tidak ditemukan" description="Pool yang Anda cari tidak tersedia pada data demo ini." />
    <template v-else-if="data">
      <p class="text-sm text-muted-strong">Wilayah target: {{ [data.request.districtName, data.request.regencyName, data.request.provinceName].filter(Boolean).join(', ') || '-' }}</p>
      <div class="grid gap-3 sm:grid-cols-3">
        <article class="rounded-lg border border-border bg-surface p-4"><p class="text-sm text-muted-strong">Committed</p><p class="mt-2 font-display text-2xl font-bold">{{ data.totals.committedQuantity }} kg</p><p class="mt-1 text-xs">{{ data.totals.commitmentProgress }}%</p></article>
        <article class="rounded-lg border border-border bg-surface p-4"><p class="text-sm text-muted-strong">Received</p><p class="mt-2 font-display text-2xl font-bold">{{ data.totals.receivedQuantity }} kg</p><p class="mt-1 text-xs">{{ data.totals.receivedProgress }}%</p></article>
        <article class="rounded-lg border border-border bg-surface p-4"><p class="text-sm text-muted-strong">QC-Passed</p><p class="mt-2 font-display text-2xl font-bold">{{ data.totals.passedQuantity }} kg</p><p class="mt-1 text-xs">{{ data.totals.passRate }}% pass rate</p></article>
      </div>
      <div class="rounded-lg border border-border bg-surface p-4">
        <h2 class="font-display font-bold">Kontribusi supplier</h2>
        <div v-for="offer in data.offers" :key="offer.id" class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-sm">
          <span>
            {{ offer.supplierName }}
            <span class="text-xs text-muted-strong">
              · harga {{ formatOfferPrice(offer.proposedPrice, data.request.unit) }}
            </span>
          </span>
          <span class="flex items-center gap-2">{{ formatNumber(offer.committedQuantity) }} kg <StatusBadge v-bind="statusMeta('offer', offer.status)" /></span>
        </div>
      </div>
      <div class="flex flex-wrap gap-3">
        <RouterLink :to="`/app/buyer/proof/${String(route.params.id)}`" class="rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary">Lihat PanenProof</RouterLink>
        <RouterLink :to="`/app/buyer/requests/${data.request.id}`" class="rounded-md border border-border px-4 py-2.5 text-sm font-semibold hover:border-primary">Lihat permintaan (RFQ)</RouterLink>
      </div>
    </template>
  </section>
</template>
