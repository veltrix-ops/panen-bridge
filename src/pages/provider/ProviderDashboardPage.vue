<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { apiFetch, ApiError } from '../../lib/http'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import { statusMeta } from '../../../shared/status'

interface Assignment {
  id: string
  serviceType: string
  status: string
  requestId: string
  title: string
  commodity: string
  targetQuantity: number
  unit: string
  destination: string
  deadline: string
  requestStatus: string
  poolId: string | null
  poolStatus: string | null
  provinceName: string | null
  regencyName: string | null
  districtName: string | null
  createdAt: string
}

const rows = ref<Assignment[]>([])
const loading = ref(true)
const error = ref('')

function regionLabel(row: Assignment): string {
  return [row.districtName, row.regencyName, row.provinceName].filter(Boolean).join(', ') || 'Wilayah belum diisi'
}

onMounted(async () => {
  try {
    const result = await apiFetch<{ data: Assignment[] }>('/providers/assignments')
    rows.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Penugasan gagal dimuat.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="space-y-5">
    <header class="flex items-start justify-between gap-4">
      <div>
        <p class="text-sm font-semibold text-primary">Area mitra layanan</p>
        <h1 class="mt-1 font-display text-2xl font-bold">Dashboard Provider</h1>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <div class="rounded-lg border border-border bg-surface p-4">
      <h2 class="font-display font-bold">Penugasan dari request Buyer</h2>
      <p class="mt-1 text-sm text-muted-strong">Hanya request yang memilih perusahaan Anda sebagai Service Provider.</p>
      <p v-if="loading" class="mt-3 text-sm text-muted-strong">Memuat penugasan...</p>
      <p v-else-if="error" class="mt-3 rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
      <EmptyState v-else-if="rows.length === 0" title="Belum ada penugasan" description="Penugasan muncul setelah Buyer memilih perusahaan Anda pada request." />
      <div v-else class="mt-3 grid gap-3">
        <article v-for="row in rows" :key="row.id" class="rounded-lg border border-border p-4">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 class="font-display font-bold">{{ row.title }}</h3>
              <p class="mt-1 text-sm text-muted-strong">{{ row.commodity }} · {{ row.targetQuantity }} {{ row.unit }} · {{ row.destination }}</p>
            </div>
            <div class="flex shrink-0 flex-col items-end gap-1">
              <StatusBadge v-bind="statusMeta('serviceAssignment', row.status)" />
              <StatusBadge v-bind="statusMeta('rfq', row.requestStatus)" />
              <StatusBadge v-if="row.poolStatus" v-bind="statusMeta('pool', row.poolStatus)" />
            </div>
          </div>
          <div class="mt-3 grid gap-1 text-sm text-muted-strong sm:grid-cols-2">
            <p>Kategori layanan: <span class="font-semibold text-text">{{ row.serviceType }}</span></p>
            <p>Wilayah target: {{ regionLabel(row) }}</p>
            <p>Deadline: {{ row.deadline }}</p>
          </div>
          <p class="mt-2 text-xs text-muted-strong">Biaya layanan dibayar Buyer dan dicatat terpisah dari harga hasil panen.</p>
        </article>
      </div>
    </div>
  </section>
</template>
