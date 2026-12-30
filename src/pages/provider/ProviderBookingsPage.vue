<script setup lang="ts">
/** Daftar booking yang ditangani provider, bisa difilter per status. */
import { computed, onMounted, ref, watch } from 'vue'
import type { ServiceBookingSummaryDto } from '../../../shared/dto'
import { BOOKING_STATUS, statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney } from '../../lib/format'
import ProviderCard from '../../components/provider/ProviderCard.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import PartnerSkeleton from '../../components/skeleton/PartnerSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'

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

    <PartnerSkeleton v-if="skeleton" variant="work" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <EmptyState
      v-else-if="rows.length === 0"
      :title="status ? 'Tidak ada booking dengan status ini' : 'Belum ada booking'"
      :description="status ? '' : 'Booking dibuat saat pembeli menerima penawaran Anda.'"
    >
      <button v-if="status" type="button" class="btn btn-secondary" @click="status = ''">Lihat semua</button>
    </EmptyState>
    <div v-else class="grid gap-3 md:grid-cols-2">
      <ProviderCard
        v-for="row in rows"
        :key="row.id"
        :to="`/app/provider/bookings/${row.id}`"
        :meta="statusMeta('booking', row.status)"
        :title="row.requestTitle"
        :subtitle="`${row.serviceType}, ${row.buyerCompanyName}`"
        :value="formatMoney(row.quotationPrice, row.currency)"
        :note="`Jadwal ${formatDate(row.schedule)}`"
      />
    </div>
  </section>
</template>
