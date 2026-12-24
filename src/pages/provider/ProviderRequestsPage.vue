<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import type { ServiceRequestSummaryDto } from '../../../shared/dto'
import { SERVICE_REQUEST_STATUS, statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatMoney } from '../../lib/format'
import AppSelect from '../../components/ui/AppSelect.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

const rows = ref<ServiceRequestSummaryDto[]>([])
const status = ref('')
const loading = ref(true)
const error = ref('')

const statusOptions = computed(() =>
  Object.entries(SERVICE_REQUEST_STATUS).map(([value, meta]) => ({
    value,
    label: meta.label,
  })),
)

function regionLabel(row: ServiceRequestSummaryDto): string {
  return (
    [row.districtName, row.regencyName, row.provinceName].filter(Boolean).join(', ') ||
    'Wilayah belum diisi'
  )
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const query = status.value ? `?status=${encodeURIComponent(status.value)}` : ''
    const result = await apiFetch<{ data: ServiceRequestSummaryDto[] }>(`/service-requests${query}`)
    rows.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Permintaan layanan gagal dimuat.'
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
        <h1 class="mt-1 font-display text-2xl font-bold">Permintaan layanan</h1>
        <p class="mt-1 max-w-2xl text-sm text-muted-strong">
          Hanya request dari Buyer yang memilih layanan perusahaan Anda yang tampil di sini.
          Permintaan tanpa Service Provider tidak muncul.
        </p>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <div class="max-w-xs">
      <AppSelect
        id="provider-request-status"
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
      Memuat permintaan layanan...
    </p>
    <p
      v-else-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
    >
      {{ error }}
    </p>
    <EmptyState
      v-else-if="rows.length === 0"
      title="Belum ada permintaan layanan"
      description="Permintaan muncul setelah Buyer memilih perusahaan Anda dari halaman mitra layanan."
    />
    <div v-else class="grid gap-3">
      <RouterLink
        v-for="row in rows"
        :key="row.id"
        :to="`/app/provider/requests/${row.id}`"
        class="rounded-lg border border-border bg-surface p-4 hover:border-primary"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="text-xs font-semibold tracking-wide text-primary uppercase">
              {{ row.serviceType }}
            </p>
            <h2 class="mt-1 font-display text-lg font-bold">{{ row.requestTitle }}</h2>
            <p class="mt-1 text-sm text-muted-strong">
              Buyer {{ row.buyerCompanyName }} · {{ row.commodity }} · {{ row.targetQuantity }}
              {{ row.unit }} · Tujuan {{ row.destination }}
            </p>
          </div>
          <div class="flex shrink-0 flex-col items-end gap-1">
            <StatusBadge v-bind="statusMeta('serviceRequest', row.status)" />
            <StatusBadge v-bind="statusMeta('rfq', row.requestStatus)" />
            <StatusBadge v-if="row.booking" v-bind="statusMeta('booking', row.booking.status)" />
          </div>
        </div>
        <div class="mt-3 grid gap-1 text-sm text-muted-strong sm:grid-cols-2">
          <p>Lokasi: {{ row.location }}</p>
          <p>Jadwal kebutuhan: {{ row.requiredSchedule || '-' }}</p>
          <p>Wilayah target: {{ regionLabel(row) }}</p>
          <p>Deadline RFQ: {{ row.deadline }}</p>
        </div>
        <div class="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <StatusBadge
            v-if="row.myQuotation"
            v-bind="statusMeta('quotation', row.myQuotation.status)"
          />
          <span v-if="row.myQuotation" class="text-muted-strong">
            Quotation Anda: {{ formatMoney(row.myQuotation.price, row.myQuotation.currency) }}
          </span>
          <span v-else class="text-muted-strong">Belum ada quotation dari perusahaan Anda.</span>
        </div>
      </RouterLink>
    </div>
  </section>
</template>
