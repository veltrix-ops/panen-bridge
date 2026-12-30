<!-- Daftar batch pemasok beserta hasil cek mutunya. -->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { SupplyBatchDetailDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatNumber, formatPercent } from '../../lib/format'
import { TONE_CARD } from '../../lib/tone'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import InfoTip from '../../components/ui/InfoTip.vue'
import ProofSkeleton from '../../components/skeleton/ProofSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'
import SearchInput from '../../components/ui/SearchInput.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

const rows = ref<SupplyBatchDetailDto[]>([])
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')
const search = ref('')

// Pencarian client-side by kode batch atau judul.
const shown = computed(() =>
  rows.value.filter((row) =>
    `${row.code} ${row.requestTitle}`.toLowerCase().includes(search.value.toLowerCase()),
  ),
)
/** Satu status per batch: hasil pemeriksaan bila sudah ada. */
const status = (row: SupplyBatchDetailDto) =>
  row.result ? statusMeta('inspectionResult', row.result) : statusMeta('batch', row.status)

async function load() {
  loading.value = true
  error.value = ''
  try {
    rows.value = (await apiFetch<{ data: SupplyBatchDetailDto[] }>('/batches/my')).data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Batch gagal dimuat.'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <section class="space-y-4">
    <PageHeader title="Batch dan mutu">
      <template #meta>
        <InfoTip
          label="Tentang hasil mutu"
          text="Hasil pemeriksaan mutu di PanenBridge adalah catatan operasional, bukan sertifikat resmi."
        />
      </template>
    </PageHeader>

    <SearchInput v-model="search" label="Cari batch" placeholder="Cari kode batch atau judul" />

    <ProofSkeleton v-if="skeleton" variant="batches" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <EmptyState
      v-else-if="shown.length === 0"
      :title="rows.length ? 'Tidak ada yang cocok' : 'Belum ada batch'"
      :description="rows.length ? '' : 'Batch muncul setelah pasokan Anda diterima.'"
    />
        <!-- List batch, warna kartu ikut status -->
    <ul v-else class="space-y-3">
      <li v-for="row in shown" :key="row.id">
        <RouterLink
          :to="`/app/supplier/batches/${row.id}`"
          class="block rounded-xl border p-4 transition-colors hover:border-primary"
          :class="TONE_CARD[status(row).tone]"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="font-display text-base font-bold">Batch {{ row.code }}</h2>
              <p class="text-sm text-muted-strong">{{ row.requestTitle }}</p>
            </div>
            <StatusBadge v-bind="status(row)" />
          </div>
          <dl class="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <dt class="text-muted">Diterima {{ formatDate(row.receivedAt) }}</dt>
              <dd class="font-semibold tabular-nums">{{ formatNumber(row.receivedQuantity) }} kg</dd>
            </div>
            <div>
              <dt class="text-muted">Lolos</dt>
              <dd class="font-semibold text-primary tabular-nums">{{ formatNumber(row.passedQuantity) }} kg</dd>
            </div>
            <div>
              <dt class="text-muted">Ditolak</dt>
              <dd class="font-semibold tabular-nums" :class="row.rejectedQuantity ? 'text-danger' : ''">
                {{ formatNumber(row.rejectedQuantity) }} kg
              </dd>
            </div>
            <div>
              <dt class="text-muted">Tingkat lolos</dt>
              <dd class="font-semibold tabular-nums">{{ formatPercent(row.passRate) }}</dd>
            </div>
          </dl>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>
