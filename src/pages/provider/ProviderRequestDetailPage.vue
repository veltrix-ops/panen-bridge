<script setup lang="ts">
/** Detail service request buat provider: info, kirim quotation, atau tolak penugasan. */
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { ServiceRequestDetailDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { canSubmitQuotationForStatus } from '../../../shared/workflow'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney, formatNumber } from '../../lib/format'
import { buildWorkItems } from '../../lib/providerWork'
import ConfirmDialog from '../../components/ui/ConfirmDialog.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import DetailSkeleton from '../../components/skeleton/DetailSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import { useUnsavedGuard } from '../../lib/unsaved'
import DateInput from '../../components/ui/DateInput.vue'
import { toast } from '../../lib/feedback'

const route = useRoute()
const detail = ref<ServiceRequestDetailDto | null>(null)
const loading = ref(true)
const skeleton = useSkeleton(loading)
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
/* Form cuma muncul kalau memang lagi giliran provider. */
const canQuote = computed(() => {
  if (!detail.value) return false
  return stage.value?.stage === 'action' && canSubmitQuotationForStatus(detail.value.request.status)
})
const regionLabel = computed(() => {
  const request = detail.value?.request
  if (!request) return '-'
  return (
    [request.districtName, request.regencyName, request.provinceName].filter(Boolean).join(', ') ||
    'Wilayah belum diisi'
  )
})
/* Stage dihitung pakai logic yang sama dengan daftar kerjaan. */
const stage = computed(() =>
  detail.value ? buildWorkItems([detail.value.request], [])[0]! : null,
)
const rejectOpen = ref(false)
const rejecting = ref(false)

/* Tolak penugasan lalu reload. */
async function reject() {
  const id = detail.value?.assignment?.id
  if (!id) return
  rejecting.value = true
  submitError.value = ''
  try {
    await apiFetch(`/providers/assignments/${id}/reject`, { method: 'POST' })
    toast('Penugasan ditolak')
    await load()
  } catch (caught) {
    submitError.value = caught instanceof ApiError ? caught.message : 'Penugasan gagal ditolak.'
  } finally {
    rejecting.value = false
    rejectOpen.value = false
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: ServiceRequestDetailDto }>(
      `/service-requests/${requestId.value}`,
    )
    detail.value = result.data
  } catch (caught) {
    detail.value = null
    error.value = caught instanceof ApiError ? caught.message : 'Detail permintaan gagal dimuat.'
  } finally {
    loading.value = false
  }
}

/* Validasi harga di client, sisanya dijaga server. */
async function submitQuotation() {
  const price = Number(form.value.price)
  if (!Number.isFinite(price) || price < 0) {
    submitError.value = 'Harga penawaran tidak valid.'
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
    toast('Penawaran harga terkirim')
    await load()
  } catch (caught) {
    submitError.value = caught instanceof ApiError ? caught.message : 'Penawaran gagal dikirim.'
  } finally {
    submitting.value = false
  }
}

watch(requestId, load)
onMounted(load)

/* Ada field terisi berarti dirty. */
useUnsavedGuard(() => Object.values(form.value).some((value) => String(value ?? '').trim() !== ''))
</script>

<template>
  <section class="space-y-4">
    <DetailSkeleton v-if="skeleton" variant="provider-request" />
    <ErrorState v-else-if="error || !detail || !stage" :message="error" @retry="load" />

    <template v-else>
      <PageHeader :title="detail.request.requestTitle">
        <template #meta>
          <StatusBadge v-bind="stage.meta" />
        </template>
        <template v-if="detail.booking" #actions>
          <RouterLink :to="`/app/provider/bookings/${detail.booking.id}`" class="btn btn-primary">
            Lihat booking
          </RouterLink>
        </template>
      </PageHeader>

      <!-- Ringkasan permintaan. -->
      <dl class="card grid gap-4 p-5 text-sm sm:grid-cols-2">
        <div>
          <dt class="text-muted">Layanan</dt>
          <dd class="font-semibold">{{ detail.request.serviceType }}</dd>
        </div>
        <div>
          <dt class="text-muted">Pembeli</dt>
          <dd class="font-semibold">{{ detail.request.buyerCompanyName }}</dd>
        </div>
        <div>
          <dt class="text-muted">Jumlah dan tujuan</dt>
          <dd class="font-semibold">
            {{ formatNumber(detail.request.targetQuantity) }} {{ detail.request.unit }} ke {{ detail.request.destination }}
          </dd>
        </div>
        <div>
          <dt class="text-muted">Jadwal layanan</dt>
          <dd class="font-semibold">{{ formatDate(detail.request.requiredSchedule) }}</dd>
        </div>
        <div>
          <dt class="text-muted">Lokasi</dt>
          <dd class="font-semibold">{{ detail.request.location }}</dd>
          <dd v-if="regionLabel !== detail.request.location" class="text-muted-strong">{{ regionLabel }}</dd>
        </div>
        <div>
          <dt class="text-muted">tenggat</dt>
          <dd class="font-semibold">{{ formatDate(detail.request.deadline) }}</dd>
        </div>
        <div v-if="detail.request.scope" class="sm:col-span-2">
          <dt class="text-muted">Ruang lingkup</dt>
          <dd>{{ detail.request.scope }}</dd>
        </div>
      </dl>

      <!-- Quotation yang sudah pernah dikirim. -->
      <template v-if="detail.quotations.length">
        <h2 class="pt-2 font-display text-lg font-bold">Penawaran Anda</h2>
        <article v-for="quotation in detail.quotations" :key="quotation.id" class="card p-4 text-sm">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <p class="font-display text-lg font-bold tabular-nums">
              {{ formatMoney(quotation.price, quotation.currency) }}
            </p>
            <StatusBadge v-bind="statusMeta('quotation', quotation.status)" />
          </div>
          <p class="mt-1">{{ quotation.scopeOfWork }}</p>
          <p class="mt-1 text-muted">
            Jadwal {{ formatDate(quotation.proposedSchedule) }}, berlaku sampai {{ formatDate(quotation.validUntil) }}
          </p>
          <dl v-if="quotation.costBreakdown" class="mt-3 space-y-1 border-t border-border pt-3">
            <div v-for="(amount, label) in quotation.costBreakdown" :key="label" class="flex justify-between gap-3">
              <dt class="text-muted-strong first-letter:uppercase">{{ label }}</dt>
              <dd class="tabular-nums">{{ formatMoney(amount, quotation.currency) }}</dd>
            </div>
          </dl>
          <p v-if="quotation.notes" class="mt-2 text-muted">Catatan: {{ quotation.notes }}</p>
        </article>
      </template>

      <!-- Form kirim penawaran. -->
      <form v-if="canQuote" class="card grid gap-4 p-5 md:grid-cols-3" @submit.prevent="submitQuotation">
        <h2 class="font-display text-lg font-bold md:col-span-3">Kirim penawaran harga</h2>
        <label>
          <span class="field-label">Harga layanan (Rp)</span>
          <input v-model="form.price" type="number" min="0" step="1000" required autocomplete="off" class="field-input" placeholder="1500000" />
        </label>
        <label>
          <span class="field-label">Jadwal usulan</span>
          <DateInput v-model="form.proposedSchedule" required />
        </label>
        <label>
          <span class="field-label">Berlaku hingga</span>
          <DateInput v-model="form.validUntil" required :min="form.proposedSchedule || undefined" />
        </label>
        <label class="md:col-span-3">
          <span class="field-label">Ruang lingkup pekerjaan</span>
          <textarea v-model="form.scopeOfWork" rows="2" required minlength="3" maxlength="2000" class="field-textarea" placeholder="Cakupan pekerjaan dan hasil yang diserahkan" />
        </label>
        <label class="md:col-span-3">
          <span class="field-label">Catatan (opsional)</span>
          <textarea v-model="form.notes" rows="2" maxlength="2000" class="field-textarea" />
        </label>
        <p v-if="submitError" class="text-sm text-danger md:col-span-3" role="alert">{{ submitError }}</p>
        <div class="flex flex-wrap justify-end gap-2 md:col-span-3">
          <button v-if="detail.assignment?.status === 'assigned'" type="button" class="btn btn-danger-quiet mr-auto" @click="rejectOpen = true">
            Tolak penugasan
          </button>
          <button type="submit" :disabled="submitting" class="btn btn-primary">
            {{ submitting ? 'Mengirim...' : 'Kirim penawaran' }}
          </button>
        </div>
      </form>

      <!-- Konfirmasi sebelum tolak, karena nggak bisa di-undo. -->
      <ConfirmDialog
        :open="rejectOpen"
        title="Tolak penugasan?"
        message="Permintaan layanan ini ditandai ditolak dan tidak bisa Anda beri penawaran lagi."
        confirm-label="Tolak"
        danger
        :busy="rejecting"
        @confirm="reject"
        @cancel="rejectOpen = false"
      />
    </template>
  </section>
</template>
