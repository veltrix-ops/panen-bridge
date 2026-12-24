<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { SupplyBatchDetailDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatNumber, formatPercent } from '../../lib/format'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

const rows = ref<SupplyBatchDetailDto[]>([])
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    const result = await apiFetch<{ data: SupplyBatchDetailDto[] }>('/batches/my')
    rows.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Batch supplier gagal dimuat.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-primary">PanenProof</p>
        <h1 class="mt-1 font-display text-2xl font-bold">Batch & hasil QC saya</h1>
        <p class="mt-1 text-sm text-muted-strong">
          Pantau batch milik supplier Anda beserta hasil pemeriksaan mutu terbaru.
        </p>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <div class="rounded-lg border border-warning-soft bg-warning-soft/50 p-4 text-sm">
      <p class="font-semibold">Catatan operasional, bukan sertifikat resmi</p>
      <p class="mt-1 text-muted-strong">
        Hasil QC di PanenProof adalah catatan operasional internal, bukan sertifikat resmi.
      </p>
    </div>

    <p
      v-if="loading"
      class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong"
    >
      Memuat batch...
    </p>
    <p
      v-else-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
    >
      {{ error }}
    </p>
    <EmptyState
      v-else-if="rows.length === 0"
      title="Belum ada batch"
      description="Batch muncul setelah offer Anda dikomitmenkan dan pasokan dicatat."
    />
    <div v-else class="grid gap-3">
      <RouterLink
        v-for="row in rows"
        :key="row.id"
        :to="`/app/supplier/batches/${row.id}`"
        class="rounded-lg border border-border bg-surface p-4 hover:border-primary"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="font-display text-lg font-bold">Batch {{ row.code }}</h2>
            <p class="mt-1 text-sm text-muted-strong">
              {{ row.requestTitle }} · {{ row.supplierName }}
            </p>
            <p class="mt-1 text-xs text-muted-strong">
              Diterima {{ formatNumber(row.receivedQuantity) }} {{ row.unit }} ·
              {{ formatDate(row.receivedAt) }} · Lokasi:
              {{ row.location || row.supplierLocation || '-' }}
            </p>
          </div>
          <div class="flex shrink-0 flex-col items-end gap-1">
            <StatusBadge v-bind="statusMeta('batch', row.status)" />
            <StatusBadge
              v-if="row.result"
              v-bind="statusMeta('inspectionResult', row.result)"
            />
          </div>
        </div>
        <div class="mt-3 grid gap-2 text-sm sm:grid-cols-3">
          <p>
            <span class="text-muted-strong">Passed:</span>
            <span class="font-semibold text-primary">
              {{ formatNumber(row.passedQuantity) }} {{ row.unit }}
            </span>
          </p>
          <p>
            <span class="text-muted-strong">Rejected:</span>
            <span class="font-semibold text-danger">
              {{ formatNumber(row.rejectedQuantity) }} {{ row.unit }}
            </span>
          </p>
          <p>
            <span class="text-muted-strong">Pass rate:</span>
            <span class="font-semibold">{{ formatPercent(row.passRate) }}</span>
          </p>
        </div>
      </RouterLink>
    </div>
  </section>
</template>
