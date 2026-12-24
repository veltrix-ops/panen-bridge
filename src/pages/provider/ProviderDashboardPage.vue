<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type {
  ProviderAssignmentDto,
  ServiceBookingSummaryDto,
  ServiceRequestSummaryDto,
} from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney } from '../../lib/format'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

const assignments = ref<ProviderAssignmentDto[]>([])
const serviceRequests = ref<ServiceRequestSummaryDto[]>([])
const bookings = ref<ServiceBookingSummaryDto[]>([])
const loading = ref(true)
const error = ref('')

const pendingQuotationCount = computed(
  () =>
    serviceRequests.value.filter(
      (row) => !row.myQuotation || row.myQuotation.status === 'rejected',
    ).length,
)
const activeBookingCount = computed(
  () =>
    bookings.value.filter((row) =>
      ['scheduled', 'in_progress', 'report_submitted'].includes(row.status),
    ).length,
)

function regionLabel(row: ProviderAssignmentDto): string {
  return (
    [row.districtName, row.regencyName, row.provinceName].filter(Boolean).join(', ') ||
    'Wilayah belum diisi'
  )
}

onMounted(async () => {
  try {
    const [assignmentResult, requestResult, bookingResult] = await Promise.all([
      apiFetch<{ data: ProviderAssignmentDto[] }>('/providers/assignments'),
      apiFetch<{ data: ServiceRequestSummaryDto[] }>('/service-requests'),
      apiFetch<{ data: ServiceBookingSummaryDto[] }>('/bookings'),
    ])
    assignments.value = assignmentResult.data
    serviceRequests.value = requestResult.data
    bookings.value = bookingResult.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Dashboard provider gagal dimuat.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p class="text-sm font-semibold text-primary">Area mitra layanan</p>
        <h1 class="mt-1 font-display text-2xl font-bold">Dashboard Provider</h1>
        <p class="mt-1 max-w-2xl text-sm text-muted-strong">
          Ringkasan penugasan, permintaan layanan, dan booking dari perusahaan Anda. Data di bawah
          adalah data demo.
        </p>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <div class="grid gap-3 sm:grid-cols-3">
      <article class="rounded-lg border border-border bg-surface p-4">
        <p class="text-sm text-muted-strong">Penugasan aktif</p>
        <p class="mt-2 font-display text-2xl font-bold">
          {{ assignments.filter((row) => row.status === 'assigned').length }}
        </p>
      </article>
      <article class="rounded-lg border border-border bg-surface p-4">
        <p class="text-sm text-muted-strong">Permintaan perlu quotation</p>
        <p class="mt-2 font-display text-2xl font-bold">{{ pendingQuotationCount }}</p>
      </article>
      <article class="rounded-lg border border-border bg-surface p-4">
        <p class="text-sm text-muted-strong">Booking berjalan</p>
        <p class="mt-2 font-display text-2xl font-bold">{{ activeBookingCount }}</p>
      </article>
    </div>

    <p class="rounded-lg border border-warning-soft bg-warning-soft/50 p-4 text-sm">
      Service Provider bersifat opsional bagi Buyer. Biaya layanan dibayar Buyer dan dicatat
      terpisah dari harga hasil panen. Perusahaan Anda hanya melihat penugasan dan request yang
      memilih layanan Anda.
    </p>

    <p
      v-if="loading"
      class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong"
    >
      Memuat dashboard...
    </p>
    <p
      v-else-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
    >
      {{ error }}
    </p>
    <template v-else>
      <div class="rounded-lg border border-border bg-surface p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="font-display font-bold">Penugasan dari request Buyer</h2>
            <p class="mt-1 text-sm text-muted-strong">
              Hanya request yang memilih perusahaan Anda sebagai Service Provider.
            </p>
          </div>
          <RouterLink to="/app/provider/assignments" class="text-sm font-semibold text-primary">
            Semua penugasan
          </RouterLink>
        </div>
        <EmptyState
          v-if="assignments.length === 0"
          class="mt-3"
          title="Belum ada penugasan"
          description="Penugasan muncul setelah Buyer memilih perusahaan Anda pada request."
        />
        <div v-else class="mt-3 grid gap-3">
          <RouterLink
            v-for="row in assignments"
            :key="row.id"
            :to="`/app/provider/assignments/${row.id}`"
            class="rounded-lg border border-border p-4 hover:border-primary"
          >
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p class="text-xs font-semibold tracking-wide text-primary uppercase">
                  Data demo · Penugasan
                </p>
                <h3 class="mt-1 font-display font-bold">{{ row.title }}</h3>
                <p class="mt-1 text-sm text-muted-strong">
                  {{ row.commodity }} · {{ row.targetQuantity }} {{ row.unit }} ·
                  {{ row.destination }}
                </p>
              </div>
              <div class="flex shrink-0 flex-col items-end gap-1">
                <StatusBadge v-bind="statusMeta('serviceAssignment', row.status)" />
                <StatusBadge v-bind="statusMeta('rfq', row.requestStatus)" />
                <StatusBadge v-if="row.poolStatus" v-bind="statusMeta('pool', row.poolStatus)" />
              </div>
            </div>
            <div class="mt-3 grid gap-1 text-sm text-muted-strong sm:grid-cols-2">
              <p>
                Kategori layanan: <span class="font-semibold text-text">{{ row.serviceType }}</span>
              </p>
              <p>Wilayah target: {{ regionLabel(row) }}</p>
              <p>Deadline: {{ formatDate(row.deadline) }}</p>
            </div>
            <p class="mt-2 text-sm font-semibold text-primary">
              Lihat detail penugasan & alur layanan
            </p>
          </RouterLink>
        </div>
      </div>

      <div class="grid gap-4 lg:grid-cols-2">
        <div class="rounded-lg border border-border bg-surface p-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="font-display font-bold">Permintaan layanan terbaru</h2>
              <p class="mt-1 text-sm text-muted-strong">
                Request yang memilih kategori layanan perusahaan Anda.
              </p>
            </div>
            <RouterLink to="/app/provider/requests" class="text-sm font-semibold text-primary">
              Semua permintaan
            </RouterLink>
          </div>
          <EmptyState
            v-if="serviceRequests.length === 0"
            class="mt-3"
            title="Belum ada permintaan"
            description="Permintaan muncul setelah Buyer memilih perusahaan Anda."
          />
          <div v-else class="mt-3 grid gap-2">
            <RouterLink
              v-for="row in serviceRequests.slice(0, 3)"
              :key="row.id"
              :to="`/app/provider/requests/${row.id}`"
              class="flex flex-wrap items-start justify-between gap-2 rounded-md border border-border p-3 hover:border-primary"
            >
              <div>
                <p class="font-semibold">{{ row.serviceType }} · {{ row.requestTitle }}</p>
                <p class="mt-1 text-sm text-muted-strong">
                  Buyer {{ row.buyerCompanyName }} · {{ row.commodity }} ·
                  {{ row.targetQuantity }} {{ row.unit }}
                </p>
                <p class="mt-1 text-xs text-muted-strong">
                  {{
                    row.myQuotation
                      ? `Quotation Anda: ${formatMoney(row.myQuotation.price, row.myQuotation.currency)}`
                      : 'Belum ada quotation dari perusahaan Anda.'
                  }}
                </p>
              </div>
              <div class="flex shrink-0 flex-col items-end gap-1">
                <StatusBadge v-bind="statusMeta('serviceRequest', row.status)" />
                <StatusBadge
                  v-if="row.myQuotation"
                  v-bind="statusMeta('quotation', row.myQuotation.status)"
                />
              </div>
            </RouterLink>
          </div>
        </div>

        <div class="rounded-lg border border-border bg-surface p-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="font-display font-bold">Booking layanan terbaru</h2>
              <p class="mt-1 text-sm text-muted-strong">
                Booking yang dibuat setelah Buyer menerima quotation Anda.
              </p>
            </div>
            <RouterLink to="/app/provider/bookings" class="text-sm font-semibold text-primary">
              Semua booking
            </RouterLink>
          </div>
          <EmptyState
            v-if="bookings.length === 0"
            class="mt-3"
            title="Belum ada booking"
            description="Kirim quotation pada permintaan layanan untuk mendapatkan booking."
          />
          <div v-else class="mt-3 grid gap-2">
            <RouterLink
              v-for="row in bookings.slice(0, 3)"
              :key="row.id"
              :to="`/app/provider/bookings/${row.id}`"
              class="flex flex-wrap items-start justify-between gap-2 rounded-md border border-border p-3 hover:border-primary"
            >
              <div>
                <p class="font-semibold">{{ row.serviceType }} · {{ row.buyerCompanyName }}</p>
                <p class="mt-1 text-sm text-muted-strong">
                  {{ row.requestTitle }} · Jadwal {{ formatDate(row.schedule) }} ·
                  {{ formatMoney(row.quotationPrice, row.currency) }}
                </p>
              </div>
              <StatusBadge v-bind="statusMeta('booking', row.status)" />
            </RouterLink>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>
