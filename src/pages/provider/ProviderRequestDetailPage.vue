<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { ServiceRequestDetailDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { canSubmitQuotationForStatus } from '../../../shared/workflow'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney } from '../../lib/format'
import AppAlert from '../../components/ui/AppAlert.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import SectionCard from '../../components/ui/SectionCard.vue'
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
    <p v-if="loading" class="app-panel p-5 text-sm text-muted-strong">
      Memuat permintaan layanan...
    </p>
    <AppAlert v-else-if="error" tone="danger" title="Permintaan layanan tidak dapat dimuat">
      {{ error }}
    </AppAlert>

    <template v-else-if="detail">
      <PageHeader
        back-to="/app/provider/requests"
        back-label="Kembali ke permintaan layanan"
        eyebrow="Permintaan layanan"
        :title="detail.request.requestTitle"
        :description="`${detail.request.serviceType} · Buyer ${detail.request.buyerCompanyName}. Kebutuhan ini berasal dari RFQ dan penugasan pada transaksi yang sama.`"
      >
        <template #meta>
          <StatusBadge v-bind="statusMeta('serviceRequest', detail.request.status)" />
          <StatusBadge v-if="detail.assignment" v-bind="statusMeta('serviceAssignment', detail.assignment.status)" />
          <DemoTag label="Demo data" />
        </template>
        <template #actions>
          <RouterLink
            v-if="detail.assignment"
            :to="`/app/provider/assignments/${detail.assignment.id}`"
            class="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
          >
            Buka penugasan
          </RouterLink>
        </template>
      </PageHeader>

      <AppAlert v-if="activeQuotation" tone="info" title="Quotation aktif sudah terkirim">
        Perusahaan Anda memiliki quotation berstatus
        {{ statusMeta('quotation', activeQuotation.status).label.toLowerCase() }} untuk permintaan
        ini. Buyer akan meninjau dan membuat booking jika disetujui.
        <template #actions>
          <RouterLink
            v-if="detail.booking"
            :to="`/app/provider/bookings/${detail.booking.id}`"
            class="text-xs font-semibold text-primary hover:underline"
          >
            Buka booking
          </RouterLink>
        </template>
      </AppAlert>

      <div class="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <SectionCard title="Kebutuhan layanan">
          <template #actions>
            <StatusBadge v-bind="statusMeta('rfq', detail.request.requestStatus)" />
            <StatusBadge v-bind="statusMeta('pool', detail.request.poolStatus)" />
          </template>
          <dl class="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt class="text-xs text-muted-strong">Kategori layanan</dt>
              <dd class="mt-0.5 font-semibold">{{ detail.request.serviceType }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-strong">Kebutuhan request</dt>
              <dd class="mt-0.5 font-semibold">
                {{ detail.request.commodity }} · {{ detail.request.targetQuantity }}
                {{ detail.request.unit }} · Tujuan {{ detail.request.destination }}
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted-strong">Wilayah target</dt>
              <dd class="mt-0.5 font-semibold">{{ regionLabel }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-strong">Lokasi layanan</dt>
              <dd class="mt-0.5 font-semibold">{{ detail.request.location }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-strong">Jadwal kebutuhan</dt>
              <dd class="mt-0.5 font-semibold">{{ formatDate(detail.request.requiredSchedule) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-strong">Deadline RFQ</dt>
              <dd class="mt-0.5 font-semibold">{{ formatDate(detail.request.deadline) }}</dd>
            </div>
            <div class="sm:col-span-2">
              <dt class="text-xs text-muted-strong">Ruang lingkup</dt>
              <dd class="mt-0.5 leading-relaxed">{{ detail.request.scope || '-' }}</dd>
            </div>
          </dl>
          <template #footer>
            <p class="text-xs text-muted-strong">
              Service Provider bersifat opsional dan biaya layanan dicatat terpisah dari harga hasil
              panen.
            </p>
          </template>
        </SectionCard>

        <SectionCard
          v-if="detail.booking"
          title="Booking terkait"
          description="Booking dibuat otomatis setelah Buyer menerima quotation."
        >
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p class="text-sm font-semibold">{{ detail.booking.serviceType }}</p>
              <p class="mt-1 text-sm text-muted-strong">
                {{ detail.booking.buyerCompanyName }} · jadwal
                {{ formatDate(detail.booking.schedule) }} ·
                {{ formatMoney(detail.booking.quotationPrice, detail.booking.currency) }}
              </p>
            </div>
            <StatusBadge v-bind="statusMeta('booking', detail.booking.status)" />
          </div>
          <RouterLink
            :to="`/app/provider/bookings/${detail.booking.id}`"
            class="mt-3 inline-flex text-sm font-semibold text-primary hover:underline"
          >
            Buka detail booking
          </RouterLink>
        </SectionCard>

        <SectionCard
          v-else
          title="Belum ada booking"
          description="Booking muncul setelah Buyer menerima quotation Anda."
        >
          <p class="text-sm text-muted-strong">
            Kirim quotation yang lengkap agar Buyer dapat menilai ruang lingkup, harga, dan jadwal.
          </p>
        </SectionCard>
      </div>

      <SectionCard title="Quotation" description="Harga layanan dibayar Buyer dan terpisah dari harga hasil panen.">
        <div v-if="detail.quotations.length" class="grid gap-3">
          <article
            v-for="quotation in detail.quotations"
            :key="quotation.id"
            class="rounded-lg border border-border p-3"
          >
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p class="font-semibold">{{ formatMoney(quotation.price, quotation.currency) }}</p>
                <p class="text-xs text-muted-strong">
                  Diajukan {{ formatDate(quotation.createdAt) }}
                </p>
              </div>
              <StatusBadge v-bind="statusMeta('quotation', quotation.status)" />
            </div>
            <p class="mt-2 text-sm leading-relaxed">{{ quotation.scopeOfWork }}</p>
            <p class="mt-2 text-xs text-muted-strong">
              Jadwal usulan: {{ formatDate(quotation.proposedSchedule) }} · Berlaku hingga:
              {{ formatDate(quotation.validUntil) }}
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
        <p v-else class="text-sm text-muted-strong">
          Belum ada quotation dari perusahaan Anda.
        </p>

        <div v-if="activeQuotation" class="mt-3 rounded-lg bg-warning-soft/50 p-3 text-sm">
          Perusahaan Anda sudah memiliki quotation aktif
          ({{ statusMeta('quotation', activeQuotation.status).label }}).
        </div>

        <form
          v-else-if="canQuote"
          class="mt-4 grid gap-4 border-t border-border pt-4 md:grid-cols-2"
          @submit.prevent="submitQuotation"
        >
          <h3 class="font-display font-bold md:col-span-2">Kirim quotation</h3>
          <p class="text-xs leading-relaxed text-muted-strong md:col-span-2">
            Mengirim quotation otomatis menandai penugasan sebagai diterima provider. Buyer dapat
            menyetujui booking setelah quotation lengkap.
          </p>
          <label class="space-y-1">
            <span class="field-label">Harga layanan (IDR)</span>
            <input
              v-model="form.price"
              type="number"
              min="0"
              step="1000"
              required
              autocomplete="off" class="field-input"
              placeholder="1500000"
            />
          </label>
          <label class="space-y-1">
            <span class="field-label">Jadwal usulan</span>
            <input v-model="form.proposedSchedule" type="date" required autocomplete="off" class="field-input" />
          </label>
          <label class="space-y-1">
            <span class="field-label">Berlaku hingga</span>
            <input
              v-model="form.validUntil"
              type="date"
              required
              :min="form.proposedSchedule || undefined"
              autocomplete="off" class="field-input"
            />
          </label>
          <label class="space-y-1 md:col-span-2">
            <span class="field-label">Ruang lingkup pekerjaan (scope)</span>
            <textarea
              v-model="form.scopeOfWork"
              rows="2"
              required
              minlength="3"
              maxlength="2000"
              class="field-textarea"
              placeholder="Jelaskan cakupan pekerjaan dan hasil yang akan diserahkan"
            />
          </label>
          <label class="space-y-1 md:col-span-2">
            <span class="field-label">Catatan</span>
            <textarea
              v-model="form.notes"
              rows="2"
              maxlength="2000"
              class="field-textarea"
              placeholder="Catatan tambahan untuk Buyer"
            />
          </label>
          <AppAlert v-if="submitError" tone="danger" class="md:col-span-2" title="Quotation gagal">
            {{ submitError }}
          </AppAlert>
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
          Service request berstatus
          {{ statusMeta('serviceRequest', detail.request.status).label }} sehingga belum/tidak dapat
          diberi quotation baru.
        </p>
      </SectionCard>
    </template>
  </section>
</template>
