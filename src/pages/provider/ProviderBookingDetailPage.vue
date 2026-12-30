<!-- Detail booking provider: ubah status, lihat rincian, dan kirim laporan pekerjaan. -->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { ServiceBookingDetailDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import {
  canSubmitReportForStatus,
  providerBookingTargets,
} from '../../../shared/workflow'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatDateTime, formatMoney, formatNumber } from '../../lib/format'
import ConfirmDialog from '../../components/ui/ConfirmDialog.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import DetailSkeleton from '../../components/skeleton/DetailSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import DeliveryAddressText from '../../components/ui/DeliveryAddressText.vue'
import { useUnsavedGuard } from '../../lib/unsaved'
import { toast } from '../../lib/feedback'

const route = useRoute()
const detail = ref<ServiceBookingDetailDto | null>(null)
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')
const actionError = ref('')
const updatingStatus = ref('')
const submittingReport = ref(false)
/** isian form laporan */
const reportForm = ref({
  workPerformed: '',
  quantityHandled: '',
  findings: '',
  notes: '',
})

const bookingId = computed(() => String(route.params.id))
const ACTION_LABELS: Record<string, string> = {
  in_progress: 'Mulai pekerjaan',
  completed: 'Tandai selesai',
  cancelled: 'Batalkan booking',
}
// "Laporan dikirim" terjadi lewat form laporan, jadi tidak perlu tombol sendiri.
const targets = computed(() =>
  detail.value ? providerBookingTargets(detail.value.status).filter((target) => target in ACTION_LABELS) : [],
)
const cancelOpen = ref(false)
const canReport = computed(() =>
  detail.value ? canSubmitReportForStatus(detail.value.status) : false,
)

/** urutan dan label field laporan */
const REPORT_FIELDS = [
  ['workPerformed', 'Pekerjaan'],
  ['quantityHandled', 'Kuantitas (kg)'],
  ['findings', 'Temuan'],
  ['notes', 'Catatan'],
] as const

/** reportData jadi baris label-nilai, field kosong dibuang */
function reportRows(data: Record<string, unknown>) {
  return REPORT_FIELDS.map(([key, label]) => ({ label, value: data[key] })).filter(
    (row) => row.value !== null && row.value !== undefined && row.value !== '',
  )
}

/** ambil detail booking */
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

/** PATCH status booking */
async function updateStatus(nextStatus: string) {
  actionError.value = ''
  updatingStatus.value = nextStatus
  cancelOpen.value = false
  try {
    const result = await apiFetch<{ data: ServiceBookingDetailDto }>(
      `/bookings/${bookingId.value}/status`,
      { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) },
    )
    detail.value = result.data
    toast('Status booking diperbarui')
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Status booking gagal diperbarui.'
  } finally {
    updatingStatus.value = ''
  }
}

/** validasi kuantitas, kirim laporan, lalu reset form */
async function submitReport() {
  actionError.value = ''
  const quantity =
    reportForm.value.quantityHandled.trim() === ''
      ? null
      : Number(reportForm.value.quantityHandled)
  if (quantity !== null && (!Number.isFinite(quantity) || quantity < 0)) {
    actionError.value = 'Kuantitas ditangani tidak valid.'
    return
  }
  submittingReport.value = true
  try {
    const result = await apiFetch<{ data: ServiceBookingDetailDto }>(
      `/bookings/${bookingId.value}/reports`,
      {
        method: 'POST',
        body: JSON.stringify({
          workPerformed: reportForm.value.workPerformed,
          quantityHandled: quantity,
          findings: reportForm.value.findings,
          notes: reportForm.value.notes,
        }),
      },
    )
    detail.value = result.data
    reportForm.value = { workPerformed: '', quantityHandled: '', findings: '', notes: '' }
    toast('Laporan terkirim')
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Laporan layanan gagal dikirim.'
  } finally {
    submittingReport.value = false
  }
}

watch(bookingId, load)
onMounted(load)

/* warning kalau mau pindah halaman saat form masih ada isinya */
useUnsavedGuard(() => Object.values(reportForm.value).some((value) => String(value ?? '').trim() !== ''))
</script>

<template>
  <section class="space-y-4">
    <DetailSkeleton v-if="skeleton" variant="provider-booking" />
    <ErrorState v-else-if="error || !detail" :message="error" @retry="load" />

    <template v-else>
      <PageHeader :title="detail.serviceType">
        <template #meta>
          <StatusBadge v-bind="statusMeta('booking', detail.status)" />
        </template>
        <template #actions>
          <button
            v-for="target in targets"
            :key="target"
            type="button"
            class="btn"
            :class="target === 'cancelled' ? 'btn-danger-quiet' : 'btn-primary'"
            :disabled="Boolean(updatingStatus)"
            @click="target === 'cancelled' ? (cancelOpen = true) : updateStatus(target)"
          >
            {{ updatingStatus === target ? 'Memperbarui...' : ACTION_LABELS[target] }}
          </button>
          <RouterLink to="/app/provider/chats" class="btn btn-soft">Chat</RouterLink>
        </template>
      </PageHeader>
      <p v-if="actionError" class="text-sm text-danger" role="alert">{{ actionError }}</p>

      <!-- kartu rincian booking + breakdown biaya -->
      <div class="card divide-y divide-border text-sm">
        <div class="flex flex-wrap items-end justify-between gap-3 p-5">
          <div>
            <p class="font-semibold">{{ detail.buyerCompanyName }}</p>
            <RouterLink :to="`/app/provider/requests/${detail.serviceRequestId}`" class="text-muted-strong hover:text-primary hover:underline">
              {{ detail.requestTitle }}
            </RouterLink>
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
          <div>
            <dt class="text-muted">Jumlah dan tujuan</dt>
            <dd class="font-semibold">{{ formatNumber(detail.targetQuantity) }} {{ detail.unit }} ke {{ detail.destination }}</dd>
          </div>
          <div v-if="detail.deliveryAddress">
            <dt class="text-muted">Alamat pengiriman</dt>
            <dd class="font-semibold"><DeliveryAddressText :address="detail.deliveryAddress" /></dd>
          </div>
          <div class="sm:col-span-2">
            <dt class="text-muted">Ruang lingkup</dt>
            <dd>{{ detail.scopeOfWork || detail.requestScope || '-' }}</dd>
          </div>
          <div v-if="detail.quotationNotes" class="sm:col-span-2">
            <dt class="text-muted">Catatan penawaran</dt>
            <dd>{{ detail.quotationNotes }}</dd>
          </div>
        </dl>
        <dl v-if="detail.costBreakdown" class="space-y-1 p-5">
          <div v-for="(amount, label) in detail.costBreakdown" :key="label" class="flex justify-between gap-3">
            <dt class="text-muted-strong first-letter:uppercase">{{ label }}</dt>
            <dd class="tabular-nums">{{ formatMoney(amount, detail.currency) }}</dd>
          </div>
        </dl>
      </div>

      <!-- form laporan, hanya muncul kalau statusnya masih boleh lapor -->
      <form v-if="canReport" class="card grid gap-4 p-5 md:grid-cols-2" @submit.prevent="submitReport">
        <h2 class="font-display text-lg font-bold md:col-span-2">Kirim laporan pekerjaan</h2>
        <label class="md:col-span-2">
          <span class="field-label">Pekerjaan yang dilakukan</span>
          <textarea v-model="reportForm.workPerformed" rows="3" required minlength="3" maxlength="2000" class="field-textarea" />
        </label>
        <label>
          <span class="field-label">Kuantitas ditangani (opsional)</span>
          <input v-model="reportForm.quantityHandled" type="number" min="0" step="0.01" class="field-input" :placeholder="`Dalam ${detail.unit}`" />
        </label>
        <label class="md:col-span-2">
          <span class="field-label">Temuan (opsional)</span>
          <textarea v-model="reportForm.findings" rows="2" maxlength="2000" class="field-textarea" placeholder="Contoh: 1.820 kg lolos sortir" />
        </label>
        <label class="md:col-span-2">
          <span class="field-label">Catatan (opsional)</span>
          <textarea v-model="reportForm.notes" rows="2" maxlength="2000" class="field-textarea" />
        </label>
        <div class="flex justify-end md:col-span-2">
          <button type="submit" :disabled="submittingReport" class="btn btn-primary">
            {{ submittingReport ? 'Mengirim...' : 'Kirim laporan' }}
          </button>
        </div>
      </form>

      <!-- riwayat laporan -->
      <h2 class="pt-2 font-display text-lg font-bold">Laporan pekerjaan</h2>
      <p v-if="detail.reports.length === 0" class="text-sm text-muted">Belum ada laporan.</p>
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

      <ConfirmDialog
        :open="cancelOpen"
        title="Batalkan booking?"
        message="Booking yang dibatalkan tidak bisa diaktifkan lagi."
        confirm-label="Batalkan booking"
        danger
        @confirm="updateStatus('cancelled')"
        @cancel="cancelOpen = false"
      />
    </template>
  </section>
</template>
