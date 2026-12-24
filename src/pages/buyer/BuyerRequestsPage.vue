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
  poolId: string
  poolStatus: string
  intakeOpen: boolean
}

function regionLabel(row: RequestItem): string {
  return [row.districtName, row.regencyName, row.provinceName].filter(Boolean).join(', ') || 'Wilayah belum diisi'
}

const rows = ref<RequestItem[]>([])
const loading = ref(true)
const error = ref('')

onMounted(async () => {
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
    <header class="flex items-start justify-between gap-4">
      <div>
        <p class="text-sm font-semibold text-primary">PanenPool</p>
        <h1 class="mt-1 font-display text-2xl font-bold">Permintaan saya</h1>
      </div>
      <div class="flex items-center gap-2">
        <DemoTag label="Demo data" />
        <RouterLink to="/app/buyer/requests/create" class="rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary">Buat permintaan</RouterLink>
      </div>
    </header>
    <p v-if="loading" class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong">Memuat permintaan...</p>
    <p v-else-if="error" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
    <EmptyState v-else-if="rows.length === 0" title="Belum ada RFQ" description="Buat permintaan pertama untuk membuka PanenPool." />
    <div v-else class="grid gap-3">
      <RouterLink v-for="row in rows" :key="row.id" :to="`/app/buyer/requests/${row.id}`" class="rounded-lg border border-border bg-surface p-4 hover:border-primary">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 class="font-display font-bold">{{ row.title }}</h2>
            <p class="mt-1 text-sm text-muted-strong">{{ row.commodity }} · {{ row.targetQuantity }} {{ row.unit }} · {{ row.destination }}</p>
            <p class="mt-1 text-xs text-muted-strong">Wilayah target: {{ regionLabel(row) }}</p>
          </div>
          <div class="flex shrink-0 flex-col items-end gap-1">
            <StatusBadge v-bind="statusMeta('rfq', row.status)" />
            <StatusBadge v-bind="statusMeta('pool', row.poolStatus)" />
          </div>
        </div>
        <p class="mt-3 text-sm">Minimum offer: {{ row.minRequestQuantity ?? '-' }} {{ row.unit }} · Deadline {{ row.deadline }}</p>
      </RouterLink>
    </div>
  </section>
</template>
