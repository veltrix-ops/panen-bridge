<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import type { ServiceBookingSummaryDto } from '../../../shared/dto'
import { BOOKING_STATUS, statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney } from '../../lib/format'
import AppAlert from '../../components/ui/AppAlert.vue'
import AppSelect from '../../components/ui/AppSelect.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

const rows = ref<ServiceBookingSummaryDto[]>([])
const status = ref('')
const loading = ref(true)
const error = ref('')

const statusOptions = computed(() =>
  Object.entries(BOOKING_STATUS).map(([value, meta]) => ({ value, label: meta.label })),
)
const needsAttention = computed(
  () =>
    rows.value.filter((row) =>
      ['scheduled', 'in_progress', 'report_submitted'].includes(row.status),
    ).length,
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
    <PageHeader
      eyebrow="PanenPartner"
      title="Booking layanan"
      description="Booking layanan perusahaan Anda yang dibuat setelah Buyer menerima quotation."
    >
      <template #meta>
        <DemoTag label="Demo data" />
      </template>
    </PageHeader>

    <AppAlert v-if="needsAttention" tone="warning" :title="`${needsAttention} booking perlu ditindaklanjuti`">
      Perbarui status pekerjaan dan kirim laporan layanan dari detail booking.
    </AppAlert>

    <div class="max-w-xs">
      <AppSelect
        id="provider-booking-status"
        v-model="status"
        label="Filter status"
        placeholder="Semua status"
        :options="statusOptions"
      />
    </div>

    <p v-if="loading" class="app-panel p-5 text-sm text-muted-strong">Memuat booking...</p>
    <AppAlert v-else-if="error" tone="danger" title="Booking tidak dapat dimuat">{{ error }}</AppAlert>
    <EmptyState
      v-else-if="rows.length === 0"
      title="Belum ada booking"
      description="Booking dibuat otomatis ketika Buyer menerima quotation Anda."
    />

    <div v-else class="grid gap-3">
      <RouterLink
        v-for="row in rows"
        :key="row.id"
        :to="`/app/provider/bookings/${row.id}`"
        class="rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="text-xs font-semibold text-primary">{{ row.serviceType }}</p>
            <h2 class="mt-0.5 font-display text-lg font-bold">{{ row.requestTitle }}</h2>
            <p class="mt-1 text-sm text-muted-strong">
              Buyer {{ row.buyerCompanyName }} · {{ row.commodity }} ·
              {{ row.targetQuantity }} {{ row.unit }}
            </p>
          </div>
          <StatusBadge v-bind="statusMeta('booking', row.status)" />
        </div>
        <div class="mt-3 grid gap-1 border-t border-border pt-3 text-sm text-muted-strong sm:grid-cols-2">
          <p>Jadwal: {{ formatDate(row.schedule) }}</p>
          <p>Nilai layanan: {{ formatMoney(row.quotationPrice, row.currency) }}</p>
          <p>Lokasi: {{ row.location }}</p>
          <p v-if="row.paymentStatus">Pembayaran: {{ row.paymentStatus }}</p>
        </div>
      </RouterLink>
    </div>
  </section>
</template>
