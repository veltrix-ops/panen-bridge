<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { ServiceRequestDetailDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { canSubmitQuotationForStatus } from '../../../shared/workflow'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney } from '../../lib/format'
import DemoTag from '../../components/ui/DemoTag.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

const route = useRoute()
const detail = ref<ServiceRequestDetailDto | null>(null)
const loading = ref(true)
const error = ref('')
const submitError = ref('')
const submitting = ref(false)
const form = ref({
  price: '',
  scopeOfWork: '',
  proposedSchedule: '',
  validUntil: '',
  notes: '',
})

const requestId = computed(() => String(route.params.id))
const activeQuotation = computed(
  () =>
    detail.value?.quotations.find(
      (quotation) => quotation.status === 'submitted' || quotation.status === 'accepted',
    ) ?? null,
)
const canQuote = computed(() => {
  if (!detail.value) return false
  return canSubmitQuotationForStatus(detail.value.request.status) && !activeQuotation.value
})
const regionLabel = computed(() => {
  const request = detail.value?.request
  if (!request) return '-'
  return (
    [request.districtName, request.regencyName, request.provinceName].filter(Boolean).join(', ') ||
    'Wilayah belum diisi'
  )
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: ServiceRequestDetailDto }>(
      `/service-requests/${requestId.value}`,
    )
    detail.value = result.data
    if (result.data.booking) {
      form.value.notes = form.value.notes || ''
    }
  } catch (caught) {
    detail.value = null
    error.value = caught instanceof ApiError ? caught.message : 'Detail permintaan gagal dimuat.'
  } finally {
    loading.value = false
  }
}

async function submitQuotation() {
  const price = Number(form.value.price)
  if (!Number.isFinite(price) || price < 0) {
    submitError.value = 'Harga quotation tidak valid.'
    return
  }
  submitError.value = ''
  submitting.value = true
  try {
    await apiFetch(`/service-requests/${requestId.value}/quotations`, {
      method: 'POST',
      body: JSON.stringify({
        price,
        currency: 'IDR',
        scopeOfWork: form.value.scopeOfWork,
        proposedSchedule: form.value.proposedSchedule,
        validUntil: form.value.validUntil,
        notes: form.value.notes,
      }),
    })
    form.value = { price: '', scopeOfWork: '', proposedSchedule: '', validUntil: '', notes: '' }
    await load()
  } catch (caught) {
    submitError.value = caught instanceof ApiError ? caught.message : 'Quotation gagal dikirim.'
  } finally {
    submitting.value = false
  }
}

watch(requestId, load)
onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-primary">Permintaan layanan</p>
        <h1 class="mt-1 font-display text-2xl font-bold">
          {{ detail?.request.requestTitle || 'Detail permintaan layanan' }}
        </h1>
        <p v-if="detail" class="mt-1 text-sm text-muted-strong">
          {{ detail.request.serviceType }} · Buyer {{ detail.request.buyerCompanyName }}
        </p>
      </div>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <StatusBadge
          v-if="detail"
          v-bind="statusMeta('serviceRequest', detail.request.status)"
        />
        <DemoTag label="Demo data" />
      </div>
    </header>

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
    <template v-else-if="detail">
      <div class="rounded-lg border border-border bg-surface p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <h2 class="font-display font-bold">Kebutuhan layanan</h2>
          <div class="flex flex-wrap gap-2">
            <StatusBadge v-bind="statusMeta('rfq', detail.request.requestStatus)" />
            <StatusBadge v-bind="statusMeta('pool', detail.request.poolStatus)" />
            <StatusBadge
              v-if="detail.assignment"
              v-bind="statusMeta('serviceAssignment', detail.assignment.status)"
            />
          </div>
        </div>
        <dl class="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt class="text-xs text-muted-strong">Kategori layanan</dt>
            <dd class="font-semibold">{{ detail.request.serviceType }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Kebutuhan request</dt>
            <dd class="font-semibold">
              {{ detail.request.commodity }} · {{ detail.request.targetQuantity }}
              {{ detail.request.unit }} · Tujuan {{ detail.request.destination }}
            </dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Wilayah target</dt>
            <dd class="font-semibold">{{ regionLabel }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Lokasi layanan</dt>
            <dd class="font-semibold">{{ detail.request.location }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Jadwal kebutuhan</dt>
            <dd class="font-semibold">{{ formatDate(detail.request.requiredSchedule) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Deadline RFQ</dt>
            <dd class="font-semibold">{{ formatDate(detail.request.deadline) }}</dd>
          </div>
          <div class="sm:col-span-2 lg:col-span-3">
            <dt class="text-xs text-muted-strong">Ruang lingkup</dt>
            <dd class="mt-0.5">{{ detail.request.scope || '-' }}</dd>
          </div>
        </dl>
        <p v-if="detail.assignment" class="mt-3 rounded-md bg-primary-soft/40 p-3 text-xs text-primary">
          Penugasan aktif: {{ detail.assignment.providerName }} untuk kategori
          {{ detail.assignment.serviceType }}. Service Provider bersifat opsional dan biaya layanan
          dicatat terpisah dari harga hasil panen.
        </p>
      </div>

      <div class="rounded-lg border border-border bg-surface p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-display font-bold">Quotation</h2>
          <p class="text-xs text-muted-strong">
            Harga layanan dibayar Buyer dan terpisah dari harga hasil panen.
          </p>
        </div>

        <div v-if="detail.quotations.length" class="mt-3 grid gap-3">
          <article
            v-for="quotation in detail.quotations"
            :key="quotation.id"
            class="rounded-md border border-border p-3"
          >
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p class="font-semibold">
                  {{ formatMoney(quotation.price, quotation.currency) }}
                </p>
                <p class="text-xs text-muted-strong">
                  Diajukan {{ formatDate(quotation.createdAt) }}
                </p>
              </div>
              <StatusBadge v-bind="statusMeta('quotation', quotation.status)" />
            </div>
            <p class="mt-2 text-sm">{{ quotation.scopeOfWork }}</p>
            <p class="mt-2 text-xs text-muted-strong">
              Jadwal usulan: {{ quotation.proposedSchedule || '-' }} · Berlaku hingga:
              {{ quotation.validUntil || '-' }}
            </p>
            <ul v-if="quotation.costBreakdown" class="mt-2 list-disc pl-5 text-xs text-muted-strong">
              <li v-for="(amount, label) in quotation.costBreakdown" :key="label">
                {{ label }}: {{ formatMoney(amount, quotation.currency) }}
              </li>
            </ul>
            <p v-if="quotation.notes" class="mt-1 text-xs text-muted-strong">
              Catatan: {{ quotation.notes }}
            </p>
          </article>
        </div>
        <p v-else class="mt-3 text-sm text-muted-strong">
          Belum ada quotation dari perusahaan Anda.
        </p>

        <div v-if="activeQuotation" class="mt-3 rounded-md bg-warning-soft/50 p-3 text-sm">
          Perusahaan Anda sudah memiliki quotation aktif ({{ statusMeta('quotation', activeQuotation.status).label }}).
        </div>

        <form
          v-else-if="canQuote"
          class="mt-4 grid gap-4 border-t border-border pt-4 md:grid-cols-2"
          @submit.prevent="submitQuotation"
        >
          <h3 class="font-display font-bold md:col-span-2">Kirim quotation</h3>
          <label class="space-y-1">
            <span class="text-sm font-semibold">Harga layanan (IDR)</span>
            <input
              v-model="form.price"
              type="number"
              min="0"
              step="1000"
              required
              class="h-11 w-full rounded-md border border-border bg-surface px-3 text-sm"
              placeholder="1500000"
            />
          </label>
          <label class="space-y-1">
            <span class="text-sm font-semibold">Jadwal usulan</span>
            <input
              v-model="form.proposedSchedule"
              type="date"
              required
              class="h-11 w-full rounded-md border border-border bg-surface px-3 text-sm"
            />
          </label>
          <label class="space-y-1">
            <span class="text-sm font-semibold">Berlaku hingga</span>
            <input
              v-model="form.validUntil"
              type="date"
              required
              :min="form.proposedSchedule || undefined"
              class="h-11 w-full rounded-md border border-border bg-surface px-3 text-sm"
            />
          </label>
          <label class="space-y-1 md:col-span-2">
            <span class="text-sm font-semibold">Ruang lingkup pekerjaan (scope)</span>
            <textarea
              v-model="form.scopeOfWork"
              rows="2"
              required
              minlength="3"
              maxlength="2000"
              class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
              placeholder="Jelaskan cakupan pekerjaan dan hasil yang akan diserahkan"
            />
          </label>
          <label class="space-y-1 md:col-span-2">
            <span class="text-sm font-semibold">Catatan</span>
            <textarea
              v-model="form.notes"
              rows="2"
              maxlength="2000"
              class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
              placeholder="Catatan tambahan untuk Buyer"
            />
          </label>
          <p
            v-if="submitError"
            class="rounded-lg border border-danger-soft bg-danger-soft p-3 text-sm text-danger md:col-span-2"
          >
            {{ submitError }}
          </p>
          <div class="md:col-span-2">
            <button
              type="submit"
              :disabled="submitting"
              class="h-11 rounded-md bg-primary px-5 text-sm font-semibold text-on-primary disabled:opacity-50"
            >
              {{ submitting ? 'Mengirim...' : 'Kirim quotation' }}
            </button>
          </div>
        </form>
        <p v-else-if="!activeQuotation" class="mt-3 text-sm text-muted-strong">
          Service request berstatus {{ statusMeta('serviceRequest', detail.request.status).label }}
          sehingga belum/tidak dapat diberi quotation baru.
        </p>
      </div>

      <div v-if="detail.booking" class="rounded-lg border border-border bg-surface p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-display font-bold">Booking terkait</h2>
          <StatusBadge v-bind="statusMeta('booking', detail.booking.status)" />
        </div>
        <p class="mt-2 text-sm text-muted-strong">
          {{ detail.booking.serviceType }} · {{ detail.booking.buyerCompanyName }} · Jadwal
          {{ formatDate(detail.booking.schedule) }} ·
          {{ formatMoney(detail.booking.quotationPrice, detail.booking.currency) }}
        </p>
        <RouterLink
          :to="`/app/provider/bookings/${detail.booking.id}`"
          class="mt-3 inline-flex text-sm font-semibold text-primary"
        >
          Buka detail booking
        </RouterLink>
      </div>
    </template>

    <RouterLink to="/app/provider/requests" class="inline-flex text-sm font-semibold text-primary">
      Kembali ke daftar permintaan layanan
    </RouterLink>
  </section>
</template>
