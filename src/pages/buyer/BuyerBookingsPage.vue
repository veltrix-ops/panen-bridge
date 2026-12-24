<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import type { ServiceBookingSummaryDto } from '../../../shared/dto'
import { BOOKING_STATUS, statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney } from '../../lib/format'
import AppSelect from '../../components/ui/AppSelect.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

const rows = ref<ServiceBookingSummaryDto[]>([])
const status = ref('')
const loading = ref(true)
const error = ref('')

const statusOptions = computed(() =>
  Object.entries(BOOKING_STATUS).map(([value, meta]) => ({ value, label: meta.label })),
)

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

watch(status, load)
onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-primary">PanenPartner</p>
        <h1 class="mt-1 font-display text-2xl font-bold">Booking layanan</h1>
        <p class="mt-1 max-w-2xl text-sm text-muted-strong">
          Booking dibuat otomatis saat Anda menerima quotation Service Provider. Biaya layanan
          terpisah dari harga hasil panen.
        </p>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <div class="max-w-xs">
      <AppSelect
        id="buyer-booking-status"
        v-model="status"
        label="Filter status"
        placeholder="Semua status"
        :options="statusOptions"
      />
    </div>

    <p
      v-if="loading"
      class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong"
    >
      Memuat booking...
    </p>
    <p
      v-else-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
    >
      {{ error }}
    </p>
    <EmptyState
      v-else-if="rows.length === 0"
      title="Belum ada booking"
      description="Terima quotation dari mitra layanan untuk membuat booking pertama Anda."
    >
      <RouterLink
        to="/app/buyer/partners"
        class="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
      >
        Cari mitra layanan
      </RouterLink>
    </EmptyState>
    <div v-else class="grid gap-3">
      <RouterLink
        v-for="row in rows"
        :key="row.id"
        :to="`/app/buyer/bookings/${row.id}`"
        class="rounded-lg border border-border bg-surface p-4 hover:border-primary"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p class="text-xs font-semibold tracking-wide text-primary uppercase">
              {{ row.serviceType }}
            </p>
            <h2 class="mt-1 font-display text-lg font-bold">{{ row.providerName }}</h2>
            <p class="mt-1 text-sm text-muted-strong">
              {{ row.requestTitle }} · {{ row.commodity }} · {{ row.targetQuantity }} {{ row.unit }}
            </p>
          </div>
          <StatusBadge v-bind="statusMeta('booking', row.status)" />
        </div>
        <div class="mt-3 grid gap-1 text-sm text-muted-strong sm:grid-cols-2">
          <p>Jadwal: {{ formatDate(row.schedule) }}</p>
          <p>Nilai layanan: {{ formatMoney(row.quotationPrice, row.currency) }}</p>
          <p>Lokasi: {{ row.location }}</p>
          <p v-if="row.paymentStatus">Pembayaran: {{ row.paymentStatus }}</p>
        </div>
      </RouterLink>
    </div>
  </section>
</template>
