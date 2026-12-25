<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import { statusMeta } from '../../../shared/status'

interface Offer {
  id: string
  status: string
  offeredQuantity: number
  acceptedQuantity: number | null
  committedQuantity: number
  availabilityDate: string | null
  poolId: string
  poolStatus: string
  intakeOpen: boolean
  requestStatus: string
  title: string
  unit: string
}
const rows = ref<Offer[]>([])
const loading = ref(true)
const error = ref('')
const actionError = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: Offer[] }>('/offers/my')
    rows.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Kontribusi gagal dimuat.'
  } finally {
    loading.value = false
  }
}

async function confirm(id: string) {
  actionError.value = ''
  try {
    await apiFetch(`/offers/${id}/confirm-commitment`, { method: 'POST' })
    await load()
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Konfirmasi gagal.'
  }
}
onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <header class="flex items-start justify-between"><div><p class="text-sm font-semibold text-primary">PanenPool</p><h1 class="mt-1 font-display text-2xl font-bold">Kontribusi saya</h1></div><DemoTag label="Demo data" /></header>
    <p v-if="actionError" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ actionError }}</p>
    <p v-if="loading" class="text-sm text-muted-strong">Memuat kontribusi...</p>
    <p v-else-if="error" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
    <EmptyState v-else-if="rows.length === 0" title="Belum ada penawaran" description="Kirim offer dari daftar permintaan terbuka." />
    <div v-else class="grid gap-3">
      <article v-for="row in rows" :key="row.id" class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4">
        <div>
          <h2 class="font-display font-bold">{{ row.title }}</h2>
          <p class="mt-1 text-sm text-muted-strong">{{ row.offeredQuantity }} {{ row.unit }} · committed {{ row.committedQuantity }} {{ row.unit }}</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <StatusBadge v-bind="statusMeta('offer', row.status)" />
            <StatusBadge v-if="row.requestStatus" v-bind="statusMeta('rfq', row.requestStatus)" />
            <StatusBadge v-if="row.poolStatus" v-bind="statusMeta('pool', row.poolStatus)" />
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <button v-if="row.status === 'accepted'" type="button" class="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary" @click="confirm(row.id)">Konfirmasi komitmen</button>
          <RouterLink :to="`/app/supplier/contributions/${row.id}`" class="text-sm font-semibold text-primary">Lihat detail</RouterLink>
        </div>
      </article>
    </div>
  </section>
</template>
