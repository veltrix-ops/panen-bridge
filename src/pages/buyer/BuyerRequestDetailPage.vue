<!-- Detail permintaan buyer: tab ringkasan, penawaran pemasok, layanan mitra, dan chat. -->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import type {
  ProfilePreviewDto,
  ServiceBookingSummaryDto,
  ServiceRequestSummaryDto,
} from '../../../shared/dto'
import { statusMeta, EDITABLE_OFFER_STATUSES } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatDateTime, formatMoney, formatNumber, formatOfferPrice } from '../../lib/format'
import { TONE_CARD } from '../../lib/tone'
import AppAlert from '../../components/ui/AppAlert.vue'
import AppTabs from '../../components/ui/AppTabs.vue'
import ConfirmDialog from '../../components/ui/ConfirmDialog.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import DetailSkeleton from '../../components/skeleton/DetailSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import TargetBar from '../../components/ui/TargetBar.vue'
import ProfilePreviewCard from '../../components/profile/ProfilePreviewCard.vue'
import { fullAddressLines, type DeliveryAddress } from '../../../shared/address'
import { confirmDiscard, useUnsavedGuard } from '../../lib/unsaved'
import { toast } from '../../lib/feedback'

/** bentuk data dari GET /buyer/requests/:id */
interface Assignment {
  serviceType: string
  providerId: string
  companyName: string
  status: string
}

interface QuotationItem {
  id: string
  serviceType: string
  providerName: string
  providerProfileId?: string
  providerUserId?: string
  providerProfile?: ProfilePreviewDto | null
  serviceRequestId?: string
  price: number
  currency: string
  costBreakdown: Record<string, number> | null
  scopeOfWork: string | null
  proposedSchedule: string | null
  validUntil: string | null
  notes: string | null
  status: string
  createdAt?: string
  costPayer: 'buyer'
  separateFromHarvestPrice: boolean
}

interface DetailData {
  request: {
    id: string
    title: string
    targetQuantity: number
    minRequestQuantity: number | null
    unit: string
    targetPriceMin: number | null
    targetPriceMax: number | null
    qualitySpecification: Record<string, string>
    destination: string
    deliveryAddress: DeliveryAddress | null
    deadline: string
    status: string
    useServiceProvider: boolean
    requiredServices: string[]
    notes: string | null
  }
  summary: {
    pool: { id: string; status: string; intakeOpen: boolean; closedAt: string | null }
    request: {
      provinceName: string | null
      regencyName: string | null
      districtName: string | null
    }
    totals: {
      targetQuantity: number
      committedQuantity: number
      receivedQuantity: number
      passedQuantity: number
      rejectedQuantity: number
      passRate: number
      shortfallQuantity: number
      commitmentProgress: number
      receivedProgress: number
      passedProgress: number
    }
    offers: {
      id: string
      supplierProfileId: string
      supplierUserId: string
      supplierName: string
      supplierProfile: ProfilePreviewDto | null
      status: string
      offeredQuantity: number
      acceptedQuantity: number | null
      committedQuantity: number
      proposedPrice: number | null
      rejectionReason: string | null
      initialQuantity: number | null
      pendingQuantity: number | null
      pendingPrice: number | null
    }[]
  } | null
  assignments: Assignment[]
  quotations: QuotationItem[]
  serviceRequests: ServiceRequestSummaryDto[]
  bookings: ServiceBookingSummaryDto[]
  serviceCostPolicy: { payer: 'buyer'; separateFromHarvestPrice: boolean }
  chats: { id: string; title: string; status: string; createdAt: string }[]
}

/** satu baris per jenis layanan, gabungan assignment sampai booking */
interface PipelineItem {
  serviceType: string
  assignment: Assignment | null
  serviceRequests: ServiceRequestSummaryDto[]
  quotations: QuotationItem[]
  booking: ServiceBookingSummaryDto | null
  providerName: string
}

const isEditable = (status: string) => (EDITABLE_OFFER_STATUSES as readonly string[]).includes(status)

type TransactionTab = 'overview' | 'offers' | 'services' | 'chats'
const TAB_IDS: TransactionTab[] = ['overview', 'offers', 'services', 'chats']

/** aksi yang menunggu konfirmasi di dialog */
interface Decision {
  kind: 'offer' | 'quotation' | 'change' | 'close'
  id: string
  action: 'accept' | 'reject'
  name: string
}

const route = useRoute()
const router = useRouter()
const detail = ref<DetailData | null>(null)
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')
const actionError = ref('')
const acting = ref(false)
const decision = ref<Decision | null>(null)
const rejectionReason = ref('')
const creatingChat = ref(false)
const tab = ref<TransactionTab>('overview')

const requestId = computed(() => String(route.params.id))
const request = computed(() => detail.value?.request ?? null)
const summary = computed(() => detail.value?.summary ?? null)
const regionLabel = computed(() => {
  const region = summary.value?.request
  return (
    [region?.districtName, region?.regencyName, region?.provinceName].filter(Boolean).join(', ') || '-'
  )
})
/** status yang masih butuh keputusan buyer */
const isPending = (status: string) => status === 'submitted' || status === 'pending_approval'
const pendingOffers = computed(() => summary.value?.offers.filter((offer) => isPending(offer.status)) ?? [])
const submittedQuotations = computed(
  () => detail.value?.quotations.filter((quotation) => quotation.status === 'submitted') ?? [],
)
const canClose = computed(
  () =>
    Boolean(summary.value?.pool) &&
    !summary.value?.pool.closedAt &&
    (request.value?.status === 'open' || request.value?.status === 'partially_fulfilled'),
)
const status = computed(() => statusMeta('rfq', request.value?.status ?? ''))

/** gabungkan data layanan per serviceType */
const pipeline = computed<PipelineItem[]>(() => {
  const value = detail.value
  if (!value) return []
  const types = new Set<string>()
  for (const item of value.assignments) types.add(item.serviceType)
  for (const item of value.serviceRequests) types.add(item.serviceType)
  for (const item of value.quotations) types.add(item.serviceType)
  for (const item of value.bookings) types.add(item.serviceType)
  return [...types].map((serviceType) => {
    const assignment = value.assignments.find((item) => item.serviceType === serviceType) ?? null
    const serviceRequests = value.serviceRequests.filter((item) => item.serviceType === serviceType)
    const quotations = value.quotations.filter((item) => item.serviceType === serviceType)
    const booking =
      value.bookings.find((item) => item.serviceType === serviceType) ?? null
    return {
      serviceType,
      assignment,
      serviceRequests,
      quotations,
      booking,
      providerName:
        assignment?.companyName ||
        serviceRequests[0]?.assignedProviderName ||
        quotations[0]?.providerName ||
        booking?.providerName ||
        'Belum ada provider',
    }
  })
})

/** tab plus counter; warna warning = ada yang harus diputuskan */
const tabs = computed(() => [
  { id: 'overview', label: 'Ringkasan' },
  {
    id: 'offers',
    label: 'Penawaran',
    count: summary.value?.offers.length ?? 0,
    tone: pendingOffers.value.length ? ('warning' as const) : undefined,
  },
  {
    id: 'services',
    label: 'Layanan',
    count: pipeline.value.length,
    tone: submittedQuotations.value.length ? ('warning' as const) : undefined,
  },
  { id: 'chats', label: 'Chat', count: detail.value?.chats.length ?? 0 },
])

/** daftar fakta di tab ringkasan */
const facts = computed(() => {
  const value = request.value
  if (!value) return []
  const price = [value.targetPriceMin, value.targetPriceMax]
    .map((item) => (item ? formatMoney(item) : null))
    .filter(Boolean)
    .join(' - ')
  return [
    {
      label: 'Alamat Pengiriman',
      value: value.deliveryAddress ? fullAddressLines(value.deliveryAddress).join('\n') : value.destination,
    },
    { label: 'Wilayah pemasok', value: regionLabel.value },
    { label: 'tenggat', value: formatDate(value.deadline) },
    { label: 'Minimum penawaran', value: `${formatNumber(value.minRequestQuantity ?? 0)} kg` },
    ...(price ? [{ label: 'Harga target per kg', value: price }] : []),
    ...(value.notes ? [{ label: 'Catatan', value: value.notes }] : []),
  ]
})

/** status paling maju menang: booking, lalu request, lalu assignment */
const serviceStatus = (item: PipelineItem) => {
  if (item.booking) return statusMeta('booking', item.booking.status)
  if (item.serviceRequests[0]) return statusMeta('serviceRequest', item.serviceRequests[0].status)
  return statusMeta('serviceAssignment', item.assignment?.status ?? 'assigned')
}

/** ganti tab sekaligus sinkron ke query URL */
function applyTab(next: string) {
  if (!(TAB_IDS as string[]).includes(next)) return
  tab.value = next as TransactionTab
  void router.replace({ query: next === 'overview' ? {} : { tab: next } })
}

/** Tanpa ?tab=, buka bagian yang menunggu keputusan. */
function initialTab(): TransactionTab {
  const query = route.query.tab
  if (typeof query === 'string' && (TAB_IDS as string[]).includes(query)) return query as TransactionTab
  if (pendingOffers.value.length) return 'offers'
  if (submittedQuotations.value.length) return 'services'
  return 'overview'
}

/** fetch ulang tanpa spinner, dipakai juga setelah aksi */
async function load() {
  error.value = ''
  try {
    const result = await apiFetch<{ data: DetailData }>(`/buyer/requests/${requestId.value}`)
    detail.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Detail permintaan gagal dimuat.'
  }
}

/** load awal / pindah request: tampilkan loading lalu pilih tab */
async function open() {
  loading.value = true
  detail.value = null
  await load()
  tab.value = initialTab()
  loading.value = false
}

/** buka dialog konfirmasi */
function ask(next: Decision) {
  rejectionReason.value = ''
  actionError.value = ''
  decision.value = next
}

/** teks dialog sesuai jenis keputusan */
const dialog = computed(() => {
  const value = decision.value
  if (!value) return { title: '', message: '', confirm: '', danger: false }
  if (value.kind === 'close') {
    return {
      title: 'Tutup permintaan ini?',
      message: 'Penawaran baru tidak akan diterima. Transaksi yang berjalan tetap bisa diselesaikan.',
      confirm: 'Tutup',
      danger: true,
    }
  }
  const noun = { offer: 'penawaran', change: 'perubahan', quotation: 'harga layanan' }[value.kind]
  const accept = value.action === 'accept'
  return {
    title: `${accept ? 'Terima' : 'Tolak'} ${noun} dari ${value.name}?`,
    message: accept && value.kind === 'quotation' ? 'Booking layanan akan dibuat otomatis.' : '',
    confirm: accept ? 'Terima' : 'Tolak',
    danger: !accept,
  }
})

/** eksekusi keputusan ke endpoint yang sesuai */
async function confirmDecision() {
  const value = decision.value
  if (!value) return
  acting.value = true
  const reason = rejectionReason.value.trim()
  try {
    if (value.kind === 'close') {
      await apiFetch(`/buyer/requests/${requestId.value}/close`, { method: 'POST' })
    } else if (value.kind === 'offer') {
      await apiFetch(`/offers/${value.id}/${value.action}`, {
        method: 'POST',
        ...(value.action === 'reject'
          ? { body: JSON.stringify({ reason: reason || undefined }) }
          : {}),
      })
    } else if (value.kind === 'change') {
      await apiFetch(`/offers/${value.id}/change/${value.action}`, { method: 'POST' })
    } else {
      await apiFetch(`/quotations/${value.id}/${value.action}`, { method: 'POST' })
    }
    toast(
      value.kind === 'close'
        ? 'Permintaan ditutup'
        : `${{ offer: 'Penawaran', change: 'Perubahan', quotation: 'Harga layanan' }[value.kind]} ${value.action === 'accept' ? 'diterima' : 'ditolak'}`,
    )
    await load()
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Aksi gagal diproses.'
  } finally {
    acting.value = false
    decision.value = null
  }
}

/** buat group chat untuk permintaan ini */
async function createChat() {
  actionError.value = ''
  creatingChat.value = true
  try {
    await apiFetch(`/requests/${requestId.value}/group-chats`, { method: 'POST' })
    toast('Grup chat dibuat')
    await load()
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Chat gagal dibuat.'
  } finally {
    creatingChat.value = false
  }
}

watch(requestId, open)
onMounted(open)

/** alasan tolak yang sudah diketik jangan sampai hilang tanpa konfirmasi */
const typedReason = () => Boolean(decision.value && rejectionReason.value.trim())
useUnsavedGuard(typedReason)

async function closeDecision() {
  if (typedReason() && !(await confirmDiscard())) return
  rejectionReason.value = ''
  decision.value = null
}
</script>

<template>
  <section class="space-y-4">
    <DetailSkeleton v-if="skeleton" variant="request" />
    <ErrorState v-else-if="error || !detail || !request" :message="error" @retry="open" />

    <template v-else>
      <PageHeader :title="request.title">
        <template #meta>
          <StatusBadge v-bind="status" />
        </template>
        <template #actions>
          <RouterLink v-if="summary" :to="`/app/buyer/pools/${summary.pool.id}`" class="btn btn-primary">
            Kontribusi pemasok
          </RouterLink>
          <RouterLink v-if="summary" :to="`/app/buyer/proof/${summary.pool.id}`" class="btn btn-soft">
            Bukti mutu
          </RouterLink>
        </template>
      </PageHeader>

      <AppAlert v-if="actionError" tone="danger">{{ actionError }}</AppAlert>

      <AppTabs
        :model-value="tab"
        :tabs="tabs"
        label="Bagian transaksi"
        id-base="buyer-transaction"
        @update:model-value="applyTab"
      />

      <div
        :id="`buyer-transaction-panel-${tab}`"
        role="tabpanel"
        :aria-labelledby="`buyer-transaction-tab-${tab}`"
        class="space-y-3"
      >
        <!-- Tab Ringkasan: progres target + detail permintaan -->
        <template v-if="tab === 'overview'">
          <div class="card divide-y divide-border">
            <div class="grid gap-4 p-5 sm:grid-cols-3">
              <TargetBar :value="summary?.totals.committedQuantity ?? 0" :target="request.targetQuantity" label="terkumpul" />
              <TargetBar :value="summary?.totals.receivedQuantity ?? 0" :target="request.targetQuantity" label="diterima" />
              <TargetBar :value="summary?.totals.passedQuantity ?? 0" :target="request.targetQuantity" label="lolos mutu" />
            </div>
            <dl class="grid gap-4 p-5 text-sm sm:grid-cols-2">
              <div v-for="fact in facts" :key="fact.label">
                <dt class="text-muted">{{ fact.label }}</dt>
                <dd class="font-semibold whitespace-pre-line">{{ fact.value }}</dd>
              </div>
            </dl>
          </div>
          <div v-if="canClose" class="flex justify-end">
            <button
              type="button"
              class="btn btn-danger-quiet"
              @click="ask({ kind: 'close', id: request.id, action: 'reject', name: request.title })"
            >
              Tutup permintaan
            </button>
          </div>
        </template>

        <!-- Tab Penawaran: accept/reject offer dan pengajuan perubahan -->
        <template v-else-if="tab === 'offers'">
          <EmptyState
            v-if="!summary?.offers.length"
            title="Belum ada penawaran"
            description="Penawaran pemasok akan muncul di sini."
          />
          <article
            v-for="offer in summary?.offers ?? []"
            :key="offer.id"
            class="rounded-xl border p-4"
            :class="TONE_CARD[statusMeta('offer', offer.status).tone]"
          >
            <div class="flex flex-wrap items-start justify-between gap-3">
              <ProfilePreviewCard v-if="offer.supplierProfile" :profile="offer.supplierProfile" />
              <p v-else class="font-semibold">{{ offer.supplierName }}</p>
              <StatusBadge v-bind="statusMeta('offer', offer.status)" />
            </div>
            <div class="mt-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p class="font-display text-xl font-bold tabular-nums">
                  {{ formatNumber(offer.offeredQuantity) }} kg
                </p>
                <p class="text-sm text-muted-strong">
                  {{ formatOfferPrice(offer.proposedPrice, 'kg', 'Harga belum diisi') }}
                </p>
              </div>
              <div v-if="isPending(offer.status)" class="flex gap-2">
                <button
                  type="button"
                  class="btn btn-danger-quiet"
                  @click="ask({ kind: 'offer', id: offer.id, action: 'reject', name: offer.supplierName })"
                >
                  Tolak
                </button>
                <button
                  type="button"
                  class="btn btn-primary"
                  @click="ask({ kind: 'offer', id: offer.id, action: 'accept', name: offer.supplierName })"
                >
                  Terima
                </button>
              </div>
            </div>
            <div
              v-if="offer.pendingQuantity !== null && isEditable(offer.status)"
              class="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-text/10 pt-3"
            >
              <p class="text-sm text-harvest">
                <span class="block font-semibold">
                  Ingin mengubah menjadi {{ formatNumber(offer.pendingQuantity) }} kg,
                  {{ formatOfferPrice(offer.pendingPrice, 'kg') }}
                </span>
                Pengajuan awal {{ formatNumber(offer.initialQuantity ?? offer.offeredQuantity) }} kg
              </p>
              <div class="flex gap-2">
                <button
                  type="button"
                  class="btn btn-danger-quiet"
                  @click="ask({ kind: 'change', id: offer.id, action: 'reject', name: offer.supplierName })"
                >
                  Tolak perubahan
                </button>
                <button
                  type="button"
                  class="btn btn-primary"
                  @click="ask({ kind: 'change', id: offer.id, action: 'accept', name: offer.supplierName })"
                >
                  Terima perubahan
                </button>
              </div>
            </div>
            <p v-if="offer.status === 'rejected' && offer.rejectionReason" class="mt-2 text-sm text-danger">
              Alasan: {{ offer.rejectionReason }}
            </p>
          </article>
        </template>

        <!-- Tab Layanan: status mitra, quotation, dan booking -->
        <template v-else-if="tab === 'services'">
          <EmptyState
            v-if="pipeline.length === 0"
            title="Tanpa mitra layanan"
            description="Permintaan ini tidak memakai mitra layanan."
          />
          <article
            v-for="item in pipeline"
            :key="item.serviceType"
            class="rounded-xl border p-4"
            :class="TONE_CARD[serviceStatus(item).tone]"
          >
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 class="font-display text-base font-bold">{{ item.serviceType }}</h2>
                <p class="text-sm text-muted-strong">
                  {{ item.providerName }}, jadwal
                  {{ formatDate(item.booking?.schedule || item.serviceRequests[0]?.requiredSchedule) }}
                </p>
              </div>
              <StatusBadge v-bind="serviceStatus(item)" />
            </div>

            <ul v-if="item.quotations.length" class="mt-3 divide-y divide-text/10 border-t border-text/10">
              <li v-for="quotation in item.quotations" :key="quotation.id" class="py-3 last:pb-0">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p class="font-display text-xl font-bold tabular-nums">
                      {{ formatMoney(quotation.price, quotation.currency) }}
                    </p>
                    <p class="text-sm text-muted-strong">
                      {{ quotation.providerName }}, berlaku sampai {{ formatDate(quotation.validUntil) }}
                    </p>
                  </div>
                  <div v-if="quotation.status === 'submitted'" class="flex gap-2">
                    <button
                      type="button"
                      class="btn btn-danger-quiet"
                      @click="ask({ kind: 'quotation', id: quotation.id, action: 'reject', name: quotation.providerName })"
                    >
                      Tolak
                    </button>
                    <button
                      type="button"
                      class="btn btn-primary"
                      @click="ask({ kind: 'quotation', id: quotation.id, action: 'accept', name: quotation.providerName })"
                    >
                      Terima
                    </button>
                  </div>
                  <span v-else class="text-sm font-semibold text-muted-strong">
                    {{ statusMeta('quotation', quotation.status).label }}
                  </span>
                </div>
                <p v-if="quotation.scopeOfWork" class="mt-2 text-sm">{{ quotation.scopeOfWork }}</p>
                <dl v-if="quotation.costBreakdown" class="mt-2 max-w-sm text-sm text-muted-strong">
                  <div v-for="(amount, label) in quotation.costBreakdown" :key="label" class="flex justify-between gap-3">
                    <dt>{{ label }}</dt>
                    <dd class="tabular-nums">{{ formatMoney(amount, quotation.currency) }}</dd>
                  </div>
                </dl>
                <p v-if="quotation.notes" class="mt-1 text-sm text-muted-strong">{{ quotation.notes }}</p>
              </li>
            </ul>
            <p v-else class="mt-2 text-sm text-muted">Belum ada harga dari mitra.</p>

            <RouterLink
              v-if="item.booking"
              :to="`/app/buyer/bookings/${item.booking.id}`"
              class="btn btn-secondary mt-3"
            >
              Lihat booking
            </RouterLink>
          </article>
        </template>

        <!-- Tab Chat -->
        <template v-else>
          <EmptyState v-if="detail.chats.length === 0" title="Belum ada chat">
            <button type="button" class="btn btn-primary" :disabled="creatingChat" @click="createChat">
              {{ creatingChat ? 'Membuat...' : 'Buat group chat' }}
            </button>
          </EmptyState>
          <template v-else>
            <ul class="card divide-y divide-border">
              <li v-for="chat in detail.chats" :key="chat.id">
                <RouterLink
                  :to="`/app/buyer/chats/${chat.id}`"
                  class="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-bg"
                >
                  <span class="font-semibold">{{ chat.title }}</span>
                  <span class="text-sm text-muted">{{ formatDateTime(chat.createdAt) }}</span>
                </RouterLink>
              </li>
            </ul>
            <div class="flex justify-end">
              <button type="button" class="btn btn-secondary" :disabled="creatingChat" @click="createChat">
                {{ creatingChat ? 'Membuat...' : 'Buat group chat baru' }}
              </button>
            </div>
          </template>
        </template>
      </div>
    </template>

    <!-- satu dialog dipakai semua keputusan -->
    <ConfirmDialog
      :open="Boolean(decision)"
      :title="dialog.title"
      :message="dialog.message"
      :confirm-label="dialog.confirm"
      :danger="dialog.danger"
      :busy="acting"
      @confirm="confirmDecision"
      @cancel="closeDecision"
    >
      <label v-if="decision?.kind === 'offer' && decision.action === 'reject'" class="block">
        <span class="field-label">Alasan untuk pemasok <span class="font-normal text-muted">opsional</span></span>
        <textarea v-model="rejectionReason" placeholder="Contoh: harga di atas target" rows="3" maxlength="500" class="field-textarea" />
      </label>
    </ConfirmDialog>
  </section>
</template>
