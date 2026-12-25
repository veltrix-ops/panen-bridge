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
import { formatDate, formatDateTime, formatMoney } from '../../lib/format'
import DemoTag from '../../components/ui/DemoTag.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

const route = useRoute()
const detail = ref<ServiceBookingDetailDto | null>(null)
const loading = ref(true)
const error = ref('')
const actionError = ref('')
const updatingStatus = ref('')
const submittingReport = ref(false)
const reportForm = ref({
  workPerformed: '',
  quantityHandled: '',
  findings: '',
  notes: '',
})

const bookingId = computed(() => String(route.params.id))
const targets = computed(() =>
  detail.value ? providerBookingTargets(detail.value.status) : [],
)
const canReport = computed(() =>
  detail.value ? canSubmitReportForStatus(detail.value.status) : false,
)

function reportValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '-'
  return String(value)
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

async function updateStatus(nextStatus: string) {
  actionError.value = ''
  updatingStatus.value = nextStatus
  try {
    const result = await apiFetch<{ data: ServiceBookingDetailDto }>(
      `/bookings/${bookingId.value}/status`,
      { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) },
    )
    detail.value = result.data
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Status booking gagal diperbarui.'
  } finally {
    updatingStatus.value = ''
  }
}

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
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Laporan layanan gagal dikirim.'
  } finally {
    submittingReport.value = false
  }
}

watch(bookingId, load)
onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-primary">Booking layanan</p>
        <h1 class="mt-1 font-display text-2xl font-bold">
          {{ detail?.serviceType || 'Detail booking' }}
        </h1>
        <p v-if="detail" class="mt-1 text-sm text-muted-strong">
          {{ detail.requestTitle }} · Buyer {{ detail.buyerCompanyName }}
        </p>
      </div>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <StatusBadge v-if="detail" v-bind="statusMeta('booking', detail.status)" />
        <DemoTag label="Demo data" />
      </div>
    </header>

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
    <template v-else-if="detail">
      <PageHeader
        back-to="/app/provider/bookings"
        back-label="Kembali ke daftar booking"
        eyebrow="Booking layanan"
        :title="detail.serviceType"
        :description="`${detail.requestTitle} · Buyer ${detail.buyerCompanyName}`"
      >
        <template #meta>
          <StatusBadge v-bind="statusMeta('booking', detail.status)" />
          <DemoTag label="Demo data" />
        </template>
        <template #actions>
          <RouterLink
            :to="`/app/provider/requests/${detail.serviceRequestId}`"
            class="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
          >
            Buka permintaan layanan
          </RouterLink>
          <RouterLink
            to="/app/provider/chats"
            class="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
          >
            Chat transaksi
          </RouterLink>
        </template>
      </PageHeader>
      <div class="rounded-lg border border-border bg-surface p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <h2 class="font-display font-bold">Ringkasan booking</h2>
          <StatusBadge v-bind="statusMeta('booking', detail.status)" />
        </div>
        <dl class="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt class="text-xs text-muted-strong">Layanan</dt>
            <dd class="font-semibold">{{ detail.serviceType }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Buyer</dt>
            <dd class="font-semibold">{{ detail.buyerCompanyName }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Jadwal</dt>
            <dd class="font-semibold">{{ formatDate(detail.schedule) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Nilai layanan</dt>
            <dd class="font-semibold">{{ formatMoney(detail.quotationPrice, detail.currency) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Lokasi</dt>
            <dd class="font-semibold">{{ detail.location }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Dibuat / diperbarui</dt>
            <dd class="font-semibold">
              {{ formatDate(detail.createdAt) }} / {{ formatDateTime(detail.updatedAt) }}
            </dd>
          </div>
          <div class="sm:col-span-2 lg:col-span-3">
            <dt class="text-xs text-muted-strong">Permintaan terkait</dt>
            <dd class="font-semibold">
              {{ detail.requestTitle }} · {{ detail.commodity }} · {{ detail.targetQuantity }}
              {{ detail.unit }} · Tujuan {{ detail.destination }}
            </dd>
          </div>
          <div class="sm:col-span-2 lg:col-span-3">
            <dt class="text-xs text-muted-strong">Ruang lingkup pekerjaan</dt>
            <dd class="mt-0.5">{{ detail.scopeOfWork || detail.requestScope || '-' }}</dd>
          </div>
          <div v-if="detail.quotationNotes" class="sm:col-span-2 lg:col-span-3">
            <dt class="text-xs text-muted-strong">Catatan quotation</dt>
            <dd class="mt-0.5">{{ detail.quotationNotes }}</dd>
          </div>
        </dl>
        <div v-if="detail.costBreakdown" class="mt-3 border-t border-border pt-3 text-sm">
          <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">
            Rincian biaya layanan
          </p>
          <ul class="mt-1 list-disc pl-5 text-muted-strong">
            <li v-for="(amount, label) in detail.costBreakdown" :key="label">
              {{ label }}: {{ formatMoney(amount, detail.currency) }}
            </li>
          </ul>
        </div>
        <p class="mt-3 text-xs text-muted-strong">
          Biaya layanan dicatat terpisah dari harga hasil panen. Status pembayaran bersifat
          informatif.
          {{ detail.paymentStatus ? `(${detail.paymentStatus})` : '' }}
        </p>
      </div>

      <div class="rounded-lg border border-border bg-surface p-4">
        <h2 class="font-display font-bold">Perbarui status booking</h2>
        <p class="mt-1 text-sm text-muted-strong">
          Status saat ini: {{ statusMeta('booking', detail.status).label }}. Transisi yang tersedia:
          {{ targets.length ? targets.map((target) => statusMeta('booking', target).label).join(', ') : 'tidak ada' }}.
        </p>
        <p
          v-if="actionError"
          class="mt-3 rounded-lg border border-danger-soft bg-danger-soft p-3 text-sm text-danger"
        >
          {{ actionError }}
        </p>
        <div v-if="targets.length" class="mt-3 flex flex-wrap gap-2">
          <button
            v-for="target in targets"
            :key="target"
            type="button"
            class="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary disabled:opacity-50"
            :disabled="Boolean(updatingStatus)"
            @click="updateStatus(target)"
          >
            {{
              updatingStatus === target
                ? 'Memperbarui...'
                : `Ubah ke ${statusMeta('booking', target).label}`
            }}
          </button>
        </div>
        <p v-else class="mt-3 text-sm text-muted-strong">
          Booking pada status ini tidak memiliki aksi perubahan dari sisi Provider.
        </p>
      </div>

      <div v-if="canReport" class="rounded-lg border border-border bg-surface p-4">
        <h2 class="font-display font-bold">Tambah laporan pekerjaan</h2>
        <p class="mt-1 text-sm text-muted-strong">
          Laporan yang dikirim akan menandai booking sebagai "Laporan dikirim".
        </p>
        <form class="mt-4 grid gap-4 md:grid-cols-2" @submit.prevent="submitReport">
          <label class="space-y-1 md:col-span-2">
            <span class="text-sm font-semibold">Pekerjaan yang dilakukan</span>
            <textarea
              v-model="reportForm.workPerformed"
              rows="3"
              required
              minlength="3"
              maxlength="2000"
              class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
              placeholder="Ringkasan pekerjaan layanan yang telah dilakukan"
            />
          </label>
          <label class="space-y-1">
            <span class="text-sm font-semibold">Kuantitas ditangani (opsional)</span>
            <input
              v-model="reportForm.quantityHandled"
              type="number"
              min="0"
              step="0.01"
              class="h-11 w-full rounded-md border border-border bg-surface px-3 text-sm"
              :placeholder="`Dalam ${detail.unit}`"
            />
          </label>
          <label class="space-y-1 md:col-span-2">
            <span class="text-sm font-semibold">Temuan (opsional)</span>
            <textarea
              v-model="reportForm.findings"
              rows="2"
              maxlength="2000"
              class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
            />
          </label>
          <label class="space-y-1 md:col-span-2">
            <span class="text-sm font-semibold">Catatan tambahan (opsional)</span>
            <textarea
              v-model="reportForm.notes"
              rows="2"
              maxlength="2000"
              class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
            />
          </label>
          <div class="md:col-span-2">
            <button
              type="submit"
              :disabled="submittingReport"
              class="h-11 rounded-md bg-primary px-5 text-sm font-semibold text-on-primary disabled:opacity-50"
            >
              {{ submittingReport ? 'Mengirim...' : 'Kirim laporan layanan' }}
            </button>
          </div>
        </form>
      </div>

      <div class="rounded-lg border border-border bg-surface p-4">
        <h2 class="font-display font-bold">Laporan layanan</h2>
        <p v-if="detail.reports.length === 0" class="mt-2 text-sm text-muted-strong">
          Belum ada laporan pekerjaan.
        </p>
        <div v-else class="mt-3 grid gap-3">
          <article
            v-for="report in detail.reports"
            :key="report.id"
            class="rounded-md border border-border p-3 text-sm"
          >
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p class="font-semibold">{{ report.submittedByName }}</p>
                <p class="text-xs text-muted-strong">
                  {{ formatDateTime(report.submittedAt || report.createdAt) }}
                </p>
              </div>
              <StatusBadge v-bind="statusMeta('serviceReport', report.status)" />
            </div>
            <dl class="mt-2 grid gap-1">
              <div>
                <dt class="inline text-xs font-semibold text-muted-strong">Pekerjaan: </dt>
                <dd class="inline">{{ reportValue(report.reportData.workPerformed) }}</dd>
              </div>
              <div>
                <dt class="inline text-xs font-semibold text-muted-strong">Kuantitas: </dt>
                <dd class="inline">{{ reportValue(report.reportData.quantityHandled) }}</dd>
              </div>
              <div>
                <dt class="inline text-xs font-semibold text-muted-strong">Temuan: </dt>
                <dd class="inline">{{ reportValue(report.reportData.findings) }}</dd>
              </div>
              <div>
                <dt class="inline text-xs font-semibold text-muted-strong">Catatan: </dt>
                <dd class="inline">{{ reportValue(report.reportData.notes) }}</dd>
              </div>
            </dl>
          </article>
        </div>
      </div>
    </template>

    <RouterLink
      :to="`/app/provider/requests/${detail?.serviceRequestId ?? ''}`"
      class="inline-flex text-sm font-semibold text-primary"
    >
      Kembali ke permintaan layanan
    </RouterLink>
  </section>
</template>
