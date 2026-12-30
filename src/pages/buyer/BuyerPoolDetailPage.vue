<script setup lang="ts">
/* Detail kontribusi pemasok dalam satu PanenPool. */
import { onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import { formatNumber, formatOfferPrice } from '../../lib/format'
import ErrorState from '../../components/ui/ErrorState.vue'
import PoolSkeleton from '../../components/skeleton/PoolSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'
import TargetBar from '../../components/ui/TargetBar.vue'
import { TONE_CARD } from '../../lib/tone'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import { statusMeta } from '../../../shared/status'

/* cukup field yang dipakai halaman ini */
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
const skeleton = useSkeleton(loading)
const error = ref('')
async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: Summary }>(`/pools/${String(route.params.id)}`)
    data.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'PanenPool gagal dimuat.'
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>

<template>
  <section class="space-y-4">
    <PoolSkeleton v-if="skeleton" variant="detail" />
    <ErrorState v-else-if="error || !data" :message="error" @retry="load" />

    <template v-else>
      <PageHeader title="Kontribusi pemasok" :description="data.request.title">
        <template #actions>
          <RouterLink :to="`/app/buyer/proof/${String(route.params.id)}`" class="btn btn-primary">Bukti mutu</RouterLink>
        </template>
      </PageHeader>

      <!-- progres terkumpul, diterima, dan lolos mutu terhadap target -->
      <div class="card grid gap-4 p-5 sm:grid-cols-3">
        <TargetBar :value="data.totals.committedQuantity" :target="data.request.targetQuantity" label="terkumpul" />
        <TargetBar :value="data.totals.receivedQuantity" :target="data.request.targetQuantity" label="diterima" />
        <TargetBar :value="data.totals.passedQuantity" :target="data.request.targetQuantity" label="lolos mutu" />
      </div>

      <!-- daftar offer per pemasok -->
      <EmptyState v-if="data.offers.length === 0" title="Belum ada kontribusi" />
      <div v-else class="grid gap-3 md:grid-cols-2">
        <article
          v-for="offer in data.offers"
          :key="offer.id"
          class="rounded-xl border p-4"
          :class="TONE_CARD[statusMeta('offer', offer.status).tone]"
        >
          <div class="flex items-start justify-between gap-3">
            <h2 class="font-semibold">{{ offer.supplierName }}</h2>
            <StatusBadge v-bind="statusMeta('offer', offer.status)" />
          </div>
          <p class="mt-2 font-display text-xl font-bold tabular-nums">{{ formatNumber(offer.offeredQuantity) }} kg</p>
          <p class="text-sm text-muted-strong">{{ formatOfferPrice(offer.proposedPrice, 'kg', 'Harga belum diisi') }}</p>
        </article>
      </div>
    </template>
  </section>
</template>
