<script setup lang="ts">
/** Daftar booking jasa milik buyer, bisa difilter per status. */
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import type { ServiceBookingSummaryDto } from '../../../shared/dto'
import { BOOKING_STATUS, statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney } from '../../lib/format'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import ListSkeleton from '../../components/skeleton/ListSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'
import { TONE_CARD } from '../../lib/tone'
import StatusBadge from '../../components/ui/StatusBadge.vue'

const rows = ref<ServiceBookingSummaryDto[]>([])
const status = ref('')
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')

const statusOptions = computed(() =>
  Object.entries(BOOKING_STATUS).map(([value, meta]) => ({ value, label: meta.label })),
)

/* Filter status dikirim ke server. */
async function load() {
  loading.value = true
  error.value = ''
  try {
    const query = status.value ? `?status=${encodeURIComponent(status.value)}` : ''
    const result = await apiFetch<{ data: ServiceBookingSummaryDto[] }>(`/bookings${query}`)
    rows.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Booking gagal dimuat.'
  } finally {
    loading.value = false
  }
}

/* Ganti filter langsung reload. */
watch(status, load)
onMounted(load)
</script>

<template>
  <section class="space-y-4">
    <PageHeader title="Booking">
      <template #actions>
        <select v-model="status" aria-label="Filter status" class="field-select !w-auto">
          <option value="">Semua status</option>
          <option v-for="option in statusOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </template>
    </PageHeader>

    <ListSkeleton v-if="skeleton" variant="bookings" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <EmptyState
      v-else-if="rows.length === 0"
      :title="status ? 'Tidak ada booking dengan status ini' : 'Belum ada booking'"
      :description="status ? '' : 'Booking dibuat saat Anda menerima harga dari mitra.'"
    >
      <button v-if="status" type="button" class="btn btn-secondary" @click="status = ''">Lihat semua</button>
      <RouterLink v-else to="/app/buyer/partners" class="btn btn-primary">Cari mitra</RouterLink>
    </EmptyState>
    <!-- Grid kartu booking, warna kartu ikut tone status. -->
    <div v-else class="grid gap-3 md:grid-cols-2">
      <RouterLink
        v-for="row in rows"
        :key="row.id"
        :to="`/app/buyer/bookings/${row.id}`"
        class="rounded-xl border p-4 transition-colors hover:border-primary"
        :class="TONE_CARD[statusMeta('booking', row.status).tone]"
      >
        <div class="flex items-start justify-between gap-3">
          <h2 class="font-display text-base font-bold">{{ row.providerName }}</h2>
          <StatusBadge v-bind="statusMeta('booking', row.status)" />
        </div>
        <p class="text-sm text-muted-strong">{{ row.serviceType }}, {{ formatDate(row.schedule) }}</p>
        <p class="mt-3 font-display text-lg font-bold tabular-nums">
          {{ formatMoney(row.quotationPrice, row.currency) }}
        </p>
        <p class="text-sm text-muted">{{ row.requestTitle }}</p>
      </RouterLink>
    </div>
  </section>
</template>
