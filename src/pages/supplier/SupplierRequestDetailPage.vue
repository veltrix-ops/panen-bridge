<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { ProfilePreviewDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatNumber, formatOfferPrice } from '../../lib/format'
import AppAlert from '../../components/ui/AppAlert.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import SectionCard from '../../components/ui/SectionCard.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import ProfilePreviewCard from '../../components/profile/ProfilePreviewCard.vue'

interface Summary {
  request: {
    id: string
    title: string
    commodity: string
    targetQuantity: number
    minRequestQuantity: number | null
    unit: string
    destination: string
    deadline: string
    useServiceProvider: boolean
    provinceName: string | null
    regencyName: string | null
    districtName: string | null
    serviceCostPayer: 'buyer'
    status: string
    buyerUserId: string
    buyerProfile: ProfilePreviewDto | null
  }
  pool: { id: string; status: string; intakeOpen: boolean; closedAt: string | null }
  totals: { committedQuantity: number; shortfallQuantity: number }
  serviceAssignments: {
    serviceType: string
    providerProfileId: string
    companyName: string
    status: string
  }[]
}

interface MyOffer {
  id: string
  requestId: string
  status: string
  offeredQuantity: number
  proposedPrice: number | null
  rejectionReason: string | null
  unit: string
}

const route = useRoute()
const requestId = computed(() => String(route.params.id))
const summary = ref<Summary | null>(null)
const myOffer = ref<MyOffer | null>(null)
const offeredQuantity = ref<number>(500)
const availabilityDate = ref('')
const proposedPrice = ref<number | undefined>()
const notes = ref('')
const loading = ref(true)
const submitting = ref(false)
const error = ref('')
const success = ref('')

const regionLabel = computed(() => {
  const request = summary.value?.request
  if (!request) return 'Wilayah belum diisi'
  return (
    [request.districtName, request.regencyName, request.provinceName].filter(Boolean).join(', ') ||
    'Wilayah belum diisi'
  )
})
const remainingQuantity = computed(() => {
  const value = summary.value
  if (!value) return 0
  return Math.max(value.request.targetQuantity - value.totals.committedQuantity, 0)
})
const canOffer = computed(() => {
  const value = summary.value
  if (!value) return false
  return (
    value.pool.intakeOpen &&
    !value.pool.closedAt &&
    (value.request.status === 'open' || value.request.status === 'partially_fulfilled')
  )
})

async function load() {
  try {
    const result = await apiFetch<{ data: Summary }>(`/pools/requests/${requestId.value}`)
    summary.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Detail request gagal dimuat.'
  } finally {
    loading.value = false
  }
  try {
    const result = await apiFetch<{ data: MyOffer[] }>('/offers/my')
    myOffer.value = result.data.find((row) => row.requestId === requestId.value) ?? null
  } catch {
    myOffer.value = null
  }
}

async function submitOffer() {
  if (!summary.value) return
  submitting.value = true
  error.value = ''
  success.value = ''
  try {
    await apiFetch(`/pools/${summary.value.pool.id}/offers`, {
      method: 'POST',
      body: JSON.stringify({
        offeredQuantity: offeredQuantity.value,
        proposedPrice: proposedPrice.value,
        availabilityDate: availabilityDate.value || undefined,
        notes: notes.value,
      }),
    })
    success.value = 'Penawaran berhasil dikirim.'
    await load()
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Penawaran gagal dikirim.'
  } finally {
    submitting.value = false
  }
}

onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <p v-if="loading" class="app-panel p-5 text-sm text-muted-strong">Memuat detail...</p>
    <AppAlert v-else-if="error && !summary" tone="danger" title="Permintaan tidak dapat dimuat">
      {{ error }}
    </AppAlert>

    <template v-else-if="summary">
      <PageHeader
        back-to="/app/supplier/requests"
        back-label="Kembali ke daftar permintaan"
        eyebrow="Permintaan terbuka"
        :title="summary.request.title"
        :description="`${summary.request.commodity} · ${formatNumber(summary.request.targetQuantity)} ${summary.request.unit} menuju ${summary.request.destination}.`"
      >
        <template #meta>
          <StatusBadge v-bind="statusMeta('rfq', summary.request.status)" />
          <StatusBadge v-bind="statusMeta('pool', summary.pool.status)" />
          <DemoTag label="Demo data" />
        </template>
      </PageHeader>

      <div class="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div class="space-y-4">
          <SectionCard title="Kebutuhan buyer">
            <dl class="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt class="text-xs text-muted-strong">Komoditas</dt>
                <dd class="mt-0.5 font-semibold">{{ summary.request.commodity }}</dd>
              </div>
              <div>
                <dt class="text-xs text-muted-strong">Target</dt>
                <dd class="mt-0.5 font-semibold">
                  {{ formatNumber(summary.request.targetQuantity) }} {{ summary.request.unit }}
                </dd>
              </div>
              <div>
                <dt class="text-xs text-muted-strong">Minimum offer</dt>
                <dd class="mt-0.5 font-semibold">
                  {{ formatNumber(summary.request.minRequestQuantity ?? 0) }} {{ summary.request.unit }}
                </dd>
              </div>
              <div>
                <dt class="text-xs text-muted-strong">Sisa kebutuhan</dt>
                <dd class="mt-0.5 font-semibold">
                  {{ formatNumber(remainingQuantity) }} {{ summary.request.unit }}
                </dd>
              </div>
              <div>
                <dt class="text-xs text-muted-strong">Wilayah target</dt>
                <dd class="mt-0.5 font-semibold">{{ regionLabel }}</dd>
              </div>
              <div>
                <dt class="text-xs text-muted-strong">Deadline</dt>
                <dd class="mt-0.5 font-semibold">{{ formatDate(summary.request.deadline) }}</dd>
              </div>
              <div class="sm:col-span-2 lg:col-span-3">
                <dt class="text-xs text-muted-strong">Tujuan pengiriman</dt>
                <dd class="mt-0.5 font-semibold">{{ summary.request.destination }}</dd>
              </div>
            </dl>
          </SectionCard>

          <SectionCard
            title="Service Provider yang dipilih Buyer"
            description="Layanan pendukung pada transaksi ini."
          >
            <div v-if="summary.serviceAssignments.length" class="grid gap-2">
              <div
                v-for="assignment in summary.serviceAssignments"
                :key="assignment.serviceType"
                class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3"
              >
                <div>
                  <p class="text-sm font-semibold">{{ assignment.serviceType }}</p>
                  <p class="text-sm text-muted-strong">{{ assignment.companyName }}</p>
                </div>
                <StatusBadge v-bind="statusMeta('serviceAssignment', assignment.status)" />
              </div>
            </div>
            <p v-else class="text-sm text-muted-strong">
              Request ini tidak menggunakan Service Provider.
            </p>
            <p
              v-if="summary.request.useServiceProvider"
              class="mt-3 rounded-md bg-primary-soft/40 p-3 text-sm text-primary"
            >
              <strong>Penanggung biaya layanan: Buyer.</strong>
              Biaya Service Provider/logistik dicatat terpisah dari harga hasil panen.
            </p>
          </SectionCard>

          <SectionCard
            v-if="myOffer"
            title="Penawaran Anda pada permintaan ini"
            description="Terhubung ke kontribusi dan batch Anda."
          >
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex flex-wrap items-center gap-2">
                <StatusBadge v-bind="statusMeta('offer', myOffer.status)" />
                <span class="text-sm text-muted-strong">
                  {{ formatNumber(myOffer.offeredQuantity) }} {{ myOffer.unit }} ditawarkan · harga
                  {{ formatOfferPrice(myOffer.proposedPrice, myOffer.unit, 'belum diisi') }}
                </span>
              </div>
              <RouterLink
                :to="`/app/supplier/contributions/${myOffer.id}`"
                class="text-sm font-semibold text-primary hover:underline"
              >
                Buka detail kontribusi
              </RouterLink>
            </div>
            <p
              v-if="myOffer.status === 'rejected' && myOffer.rejectionReason"
              class="mt-3 rounded-md bg-danger-soft/40 p-2.5 text-sm text-danger"
            >
              <span class="font-semibold">Pesan penolakan buyer:</span>
              {{ myOffer.rejectionReason }}
            </p>
          </SectionCard>
        </div>

        <div class="space-y-4">
          <SectionCard title="Profil Buyer" description="Reputasi buyer sebelum Anda mengirim penawaran.">
            <ProfilePreviewCard v-if="summary.request.buyerProfile" :profile="summary.request.buyerProfile" />
            <p v-else class="text-sm text-muted-strong">Profil buyer tidak tersedia.</p>
          </SectionCard>

          <SectionCard title="Kirim penawaran" description="Penawaran terhubung ke PanenPool ini.">
            <AppAlert v-if="success" tone="success" title="Penawaran terkirim">
              {{ success }}
              <RouterLink to="/app/supplier/contributions" class="ml-1 font-semibold underline">
                Lihat Kontribusi saya
              </RouterLink>
            </AppAlert>
            <AppAlert v-if="error" tone="danger" title="Penawaran gagal">{{ error }}</AppAlert>
            <p
              v-if="!canOffer"
              class="rounded-lg border border-border bg-surface-muted p-4 text-sm text-muted-strong"
            >
              Permintaan ini sudah tidak menerima penawaran baru. Lihat kontribusi Anda yang sudah
              ada untuk status terbaru.
            </p>
            <form v-else class="grid gap-3" @submit.prevent="submitOffer">
              <label class="space-y-1">
                <span class="field-label">Quantity penawaran ({{ summary.request.unit }})</span>
                <input
                  v-model.number="offeredQuantity"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  autocomplete="off" class="field-input"
                />
                <span class="field-hint">
                  Minimal {{ formatNumber(summary.request.minRequestQuantity ?? 0) }}
                  {{ summary.request.unit }} · sisa kebutuhan
                  {{ formatNumber(remainingQuantity) }} {{ summary.request.unit }}
                </span>
              </label>
              <label class="space-y-1">
                <span class="field-label">Harga per unit (opsional)</span>
                <input
                  v-model.number="proposedPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  autocomplete="off" class="field-input"
                />
              </label>
              <label class="space-y-1">
                <span class="field-label">Tanggal tersedia</span>
                <input v-model="availabilityDate" type="date" autocomplete="off" class="field-input" />
              </label>
              <label class="space-y-1">
                <span class="field-label">Catatan</span>
                <input v-model="notes" autocomplete="off" class="field-input" placeholder="Opsional" />
              </label>
              <button
                type="submit"
                :disabled="submitting"
                class="mt-1 inline-flex h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-semibold text-on-primary disabled:opacity-50"
              >
                {{ submitting ? 'Mengirim...' : 'Kirim offer' }}
              </button>
            </form>
          </SectionCard>
        </div>
      </div>
    </template>
  </section>
</template>
