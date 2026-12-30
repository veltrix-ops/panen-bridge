<script setup lang="ts">
/** Detail booking layanan sisi buyer (read only): mitra, biaya, jadwal, laporan. */
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { ServiceBookingDetailDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatDateTime, formatMoney } from '../../lib/format'
import ErrorState from '../../components/ui/ErrorState.vue'
import DetailSkeleton from '../../components/skeleton/DetailSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import DeliveryAddressText from '../../components/ui/DeliveryAddressText.vue'

const route = useRoute()
const detail = ref<ServiceBookingDetailDto | null>(null)
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')

const bookingId = computed(() => String(route.params.id))

// key laporan ke label yang ditampilkan.
const REPORT_FIELDS = [
  ['workPerformed', 'Pekerjaan'],
  ['quantityHandled', 'Kuantitas (kg)'],
  ['findings', 'Temuan'],
  ['notes', 'Catatan'],
] as const

// buang field kosong.
function reportRows(data: Record<string, unknown>) {
  return REPORT_FIELDS.map(([key, label]) => ({ label, value: data[key] })).filter(
    (row) => row.value !== null && row.value !== undefined && row.value !== '',
  )
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: ServiceBookingDetailDto }>(`/bookings/${bookingId.value}`)
    detail.value = result.data
  } catch (caught) {
    detail.value = null
    error.value = caught instanceof ApiError ? caught.message : 'Detail booking gagal dimuat.'
  } finally {
    loading.value = false
  }
}

// reload kalau pindah booking tanpa unmount.
watch(bookingId, load)
onMounted(load)
</script>

<template>
  <section class="space-y-4">
    <DetailSkeleton v-if="skeleton" variant="booking" />
    <ErrorState v-else-if="error || !detail" :message="error" @retry="load" />

    <template v-else>
      <PageHeader :title="detail.serviceType">
        <template #meta>
          <StatusBadge v-bind="statusMeta('booking', detail.status)" />
        </template>
        <template #actions>
          <RouterLink :to="`/app/buyer/requests/${detail.requestId}`" class="btn btn-soft">
            Lihat permintaan
          </RouterLink>
        </template>
      </PageHeader>

      <!-- ringkasan booking. -->
      <div class="card divide-y divide-border text-sm">
        <div class="flex flex-wrap items-end justify-between gap-3 p-5">
          <div>
            <RouterLink
              :to="`/app/buyer/partners/${detail.providerProfileId}`"
              class="font-semibold hover:text-primary hover:underline"
            >
              {{ detail.providerName }}
            </RouterLink>
            <p v-if="detail.providerContact" class="text-muted-strong">
              {{ detail.providerContact.contactPerson }}, {{ detail.providerContact.phone }}
            </p>
          </div>
          <p class="font-display text-2xl font-bold tabular-nums">
            {{ formatMoney(detail.quotationPrice, detail.currency) }}
          </p>
        </div>
        <dl class="grid gap-4 p-5 sm:grid-cols-2">
          <div>
            <dt class="text-muted">Jadwal</dt>
            <dd class="font-semibold">{{ formatDate(detail.schedule) }}</dd>
          </div>
          <div>
            <dt class="text-muted">Lokasi</dt>
            <dd class="font-semibold">{{ detail.location }}</dd>
          </div>
          <div v-if="detail.deliveryAddress" class="sm:col-span-2">
            <dt class="text-muted">Alamat Pengiriman</dt>
            <dd class="font-semibold"><DeliveryAddressText :address="detail.deliveryAddress" /></dd>
          </div>
          <div class="sm:col-span-2">
            <dt class="text-muted">Permintaan</dt>
            <dd class="font-semibold">{{ detail.requestTitle }}</dd>
          </div>
          <div class="sm:col-span-2">
            <dt class="text-muted">Ruang lingkup</dt>
            <dd>{{ detail.scopeOfWork || detail.requestScope || '-' }}</dd>
          </div>
          <div v-if="detail.quotationNotes" class="sm:col-span-2">
            <dt class="text-muted">Catatan mitra</dt>
            <dd>{{ detail.quotationNotes }}</dd>
          </div>
        </dl>
        <dl v-if="detail.costBreakdown" class="space-y-1 p-5">
          <div v-for="(amount, label) in detail.costBreakdown" :key="label" class="flex justify-between gap-3">
            <dt class="text-muted-strong">{{ label }}</dt>
            <dd class="tabular-nums">{{ formatMoney(amount, detail.currency) }}</dd>
          </div>
        </dl>
      </div>

      <!-- daftar laporan dari mitra. -->
      <h2 class="pt-2 font-display text-lg font-bold">Laporan pekerjaan</h2>
      <p v-if="detail.reports.length === 0" class="text-sm text-muted">Belum ada laporan dari mitra.</p>
      <article v-for="report in detail.reports" :key="report.id" class="card p-4 text-sm">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p class="font-semibold">{{ report.submittedByName }}</p>
            <p class="text-muted">{{ formatDateTime(report.submittedAt || report.createdAt) }}</p>
          </div>
          <StatusBadge v-bind="statusMeta('serviceReport', report.status)" />
        </div>
        <dl class="mt-3 space-y-2">
          <div v-for="row in reportRows(report.reportData)" :key="row.label">
            <dt class="text-muted">{{ row.label }}</dt>
            <dd>{{ row.value }}</dd>
          </div>
        </dl>
      </article>
    </template>
  </section>
</template>
