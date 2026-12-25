<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import { statusMeta } from '../../../shared/status'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

interface Contribution {
  id: string
  title: string
  status: string
  offeredQuantity: number
  acceptedQuantity: number | null
  committedQuantity: number
  unit: string
  poolStatus?: string
  requestStatus?: string
}

const route = useRoute()
const offer = ref<Contribution | null>(null)
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    const result = await apiFetch<{ data: Contribution[] }>('/offers/my')
    offer.value = result.data.find((row) => row?.id === String(route.params.id)) ?? null
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Kontribusi gagal dimuat.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-primary">Kontribusi</p>
        <h1 class="mt-1 font-display text-2xl font-bold">{{ offer?.title || 'Detail kontribusi' }}</h1>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <StatusBadge v-if="offer" v-bind="statusMeta('offer', offer.status)" />
        <DemoTag label="Demo data" />
      </div>
    </header>

    <p v-if="loading" class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong">
      Memuat kontribusi...
    </p>
    <p v-else-if="error" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">
      {{ error }}
    </p>
    <EmptyState
      v-else-if="!offer"
      title="Kontribusi tidak ditemukan"
      description="Kontribusi hanya dapat dilihat oleh supplier pemilik penawaran."
    />
    <article v-else class="rounded-lg border border-border bg-surface p-5">
      <dl class="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-md border border-border p-3">
          <dt class="text-xs text-muted-strong">Ditawarkan</dt>
          <dd class="mt-1 font-semibold">{{ offer.offeredQuantity }} {{ offer.unit }}</dd>
        </div>
        <div class="rounded-md border border-border p-3">
          <dt class="text-xs text-muted-strong">Diterima Buyer</dt>
          <dd class="mt-1 font-semibold">{{ offer.acceptedQuantity ?? '-' }} {{ offer.unit }}</dd>
        </div>
        <div class="rounded-md border border-border p-3">
          <dt class="text-xs text-muted-strong">Committed</dt>
          <dd class="mt-1 font-semibold">{{ offer.committedQuantity }} {{ offer.unit }}</dd>
        </div>
        <div class="rounded-md border border-border p-3">
          <dt class="text-xs text-muted-strong">Status offer</dt>
          <dd class="mt-1"><StatusBadge v-bind="statusMeta('offer', offer.status)" /></dd>
        </div>
      </dl>
      <div class="mt-3 flex flex-wrap gap-2">
        <StatusBadge v-if="offer.requestStatus" v-bind="statusMeta('rfq', offer.requestStatus)" />
        <StatusBadge v-if="offer.poolStatus" v-bind="statusMeta('pool', offer.poolStatus)" />
      </div>
    </article>

    <RouterLink to="/app/supplier/contributions" class="inline-flex text-sm font-semibold text-primary">
      Kembali ke daftar kontribusi
    </RouterLink>
  </section>
</template>
