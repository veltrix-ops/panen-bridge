<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { ArrowRight } from '@lucide/vue'
import type {
  ProfilePreviewDto,
  ServiceBookingSummaryDto,
  ServiceRequestSummaryDto,
} from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney, formatNumber, formatOfferPrice, formatPercent } from '../../lib/format'
import AppAlert from '../../components/ui/AppAlert.vue'
import AppTabs from '../../components/ui/AppTabs.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import SectionCard from '../../components/ui/SectionCard.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import ProfilePreviewCard from '../../components/profile/ProfilePreviewCard.vue'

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
    deadline: string
    status: string
    useServiceProvider: boolean
    requiredServices: string[]
    notes: string | null
  }
  summary: {
    pool: { id: string; status: string; intakeOpen: boolean; closedAt: string | null }
    request: {
      commodity: string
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
    }[]
  } | null
  assignments: Assignment[]
  quotations: QuotationItem[]
  serviceRequests: ServiceRequestSummaryDto[]
  bookings: ServiceBookingSummaryDto[]
  serviceCostPolicy: { payer: 'buyer'; separateFromHarvestPrice: boolean }
  chats: { id: string; title: string; status: string; createdAt: string }[]
}

interface PipelineItem {
  serviceType: string
  assignment: Assignment | null
  serviceRequests: ServiceRequestSummaryDto[]
  quotations: QuotationItem[]
  booking: ServiceBookingSummaryDto | null
  providerName: string
}

type TransactionTab = 'overview' | 'offers' | 'services' | 'chats'
const TAB_IDS: TransactionTab[] = ['overview', 'offers', 'services', 'chats']

const route = useRoute()
const router = useRouter()
const detail = ref<DetailData | null>(null)
const loading = ref(true)
const error = ref('')
const actionError = ref('')
const actingId = ref('')
const pendingDecision = ref<{ id: string; action: 'accept' | 'reject' } | null>(null)
const rejectionReason = ref('')
const quotationDecision = ref<{
  id: string
  action: 'accept' | 'reject'
  providerName: string
} | null>(null)
const closingConfirm = ref(false)
const closing = ref(false)
const creatingChat = ref(false)
const tab = ref<TransactionTab>('overview')
let defaultTabApplied = false

function queryTab(): TransactionTab | null {
  const value = route.query.tab
  return typeof value === 'string' && (TAB_IDS as string[]).includes(value)
    ? (value as TransactionTab)
    : null
}

function applyTab(next: TransactionTab) {
  tab.value = next
  const query = { ...route.query }
  if (next === 'overview') delete query.tab
  else query.tab = next
  void router.replace({ query })
}

const requestId = computed(() => String(route.params.id))
const request = computed(() => detail.value?.request ?? null)
const summary = computed(() => detail.value?.summary ?? null)
const regionLabel = computed(() => {
  const region = summary.value?.request
  if (!region) return 'Wilayah belum diisi'
  return (
    [region.districtName, region.regencyName, region.provinceName].filter(Boolean).join(', ') ||
    'Wilayah belum diisi'
  )
})
const pendingOffers = computed(
  () =>
    summary.value?.offers.filter(
      (offer) => offer.status === 'submitted' || offer.status === 'pending_approval',
    ) ?? [],
)
const submittedQuotations = computed(
  () => detail.value?.quotations.filter((quotation) => quotation.status === 'submitted') ?? [],
)
const activeBooking = computed(() =>
  detail.value?.bookings.find((booking) =>
    ['scheduled', 'in_progress', 'report_submitted', 'accepted_by_client'].includes(booking.status),
  ),
)
const canActOnRequest = computed(
  () => request.value?.status === 'open' || request.value?.status === 'partially_fulfilled',
)
const canCloseRequest = computed(
  () =>
    summary.value?.pool &&
    canActOnRequest.value &&
    !summary.value.pool.closedAt,
)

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

const tabs = computed(() => [
  { id: 'overview', label: 'Ringkasan' },
  {
    id: 'offers',
    label: 'Penawaran supplier',
    count: summary.value?.offers.length ?? 0,
    tone: pendingOffers.value.length > 0 ? ('warning' as const) : undefined,
  },
  {
    id: 'services',
    label: 'Layanan',
    count: pipeline.value.length,
    tone: submittedQuotations.value.length > 0 ? ('warning' as const) : undefined,
  },
  { id: 'chats', label: 'Komunikasi', count: detail.value?.chats.length ?? 0 },
])

const timeline = computed(() => {
  const totals = summary.value?.totals
  const offerCount = summary.value?.offers.length ?? 0
  const committed = totals?.committedQuantity ?? 0
  const received = totals?.receivedQuantity ?? 0
  const passed = totals?.passedQuantity ?? 0
  const hasService = (request.value?.useServiceProvider ?? false) || pipeline.value.length > 0
  const serviceDone =
    hasService &&
    pipeline.value.length > 0 &&
    pipeline.value.every((item) => item.booking?.status === 'completed')
  return [
    {
      key: 'rfq',
      label: 'RFQ dan PanenPool dibuat',
      detail: 'Permintaan terbuka untuk supplier',
      done: true,
      active: false,
    },
    {
      key: 'offers',
      label: 'Penawaran supplier',
      detail:
        offerCount > 0
          ? pendingOffers.value.length > 0
            ? `${offerCount} penawaran masuk · ${pendingOffers.value.length} menunggu keputusan`
            : `${offerCount} penawaran masuk`
          : request.value?.status === 'open'
            ? 'Menunggu penawaran masuk'
            : 'Tidak ada penawaran tercatat',
      done: offerCount > 0,
      active: offerCount === 0 && canActOnRequest.value,
    },
    {
      key: 'commitment',
      label: 'Komitmen supplier',
      detail:
        committed > 0
          ? `${formatNumber(committed)} ${request.value?.unit ?? ''} berkomitmen`
          : 'Belum ada komitmen',
      done: committed > 0,
      active: offerCount > 0 && committed === 0,
    },
    {
      key: 'proof',
      label: 'Penerimaan dan QC',
      detail:
        received > 0
          ? `${formatNumber(received)} diterima · ${formatNumber(passed)} lolos QC`
          : 'Menunggu pasokan masuk',
      done: received > 0,
      active: committed > 0 && received === 0,
    },
    {
      key: 'service',
      label: 'Layanan pendukung',
      detail: !hasService
        ? 'Tidak menggunakan Service Provider'
        : serviceDone
          ? 'Seluruh layanan selesai'
          : pipeline.value.some((item) => item.booking)
            ? 'Booking layanan berjalan'
            : 'Menunggu quotation atau jadwal layanan',
      done: !hasService || serviceDone,
      active: hasService && !serviceDone,
    },
  ]
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: DetailData }>(`/buyer/requests/${requestId.value}`)
    detail.value = result.data
    const requestedTab = queryTab()
    if (requestedTab && !defaultTabApplied) {
      tab.value = requestedTab
      defaultTabApplied = true
    } else if (!defaultTabApplied) {
      const hasPendingOffers =
        result.data.summary?.offers.some(
          (offer) => offer.status === 'submitted' || offer.status === 'pending_approval',
        ) ?? false
      const hasPendingQuotations = result.data.quotations.some(
        (quotation) => quotation.status === 'submitted',
      )
      tab.value = hasPendingOffers ? 'offers' : hasPendingQuotations ? 'services' : 'overview'
      defaultTabApplied = true
    }
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Detail permintaan gagal dimuat.'
  } finally {
    loading.value = false
  }
}

function startDecision(id: string, action: 'accept' | 'reject') {
  rejectionReason.value = ''
  pendingDecision.value = { id, action }
}

async function act(offerId: string, action: 'accept' | 'reject') {
  actionError.value = ''
  actingId.value = offerId
  const reason = rejectionReason.value.trim()
  pendingDecision.value = null
  try {
    await apiFetch(
      `/offers/${offerId}/${action}`,
      action === 'reject'
        ? { method: 'POST', body: JSON.stringify({ reason: reason || undefined }) }
        : { method: 'POST' },
    )
    rejectionReason.value = ''
    await load()
    applyTab('offers')
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Aksi offer gagal.'
  } finally {
    actingId.value = ''
  }
}

async function actQuotation(quotationId: string, action: 'accept' | 'reject') {
  actionError.value = ''
  actingId.value = quotationId
  const decision = quotationDecision.value
  quotationDecision.value = null
  try {
    await apiFetch(`/quotations/${quotationId}/${action}`, { method: 'POST' })
    await load()
    applyTab('services')
  } catch (caught) {
    actionError.value =
      caught instanceof ApiError
        ? caught.message
        : decision?.action === 'accept'
          ? 'Quotation gagal diterima.'
          : 'Quotation gagal ditolak.'
  } finally {
    actingId.value = ''
  }
}

async function closeRequest() {
  actionError.value = ''
  closing.value = true
  try {
    await apiFetch(`/buyer/requests/${requestId.value}/close`, { method: 'POST' })
    closingConfirm.value = false
    await load()
    applyTab('overview')
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Permintaan gagal ditutup.'
  } finally {
    closing.value = false
  }
}

async function createChat() {
  actionError.value = ''
  creatingChat.value = true
  try {
    await apiFetch(`/requests/${requestId.value}/group-chats`, { method: 'POST' })
    await load()
    applyTab('chats')
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Chat gagal dibuat.'
  } finally {
    creatingChat.value = false
  }
}

function focusTab(next: 'offers' | 'services') {
  applyTab(next)
}

function onTabChange(value: string) {
  if (value === 'overview' || value === 'offers' || value === 'services' || value === 'chats') {
    applyTab(value)
  }
}

watch(requestId, () => {
  defaultTabApplied = false
  tab.value = queryTab() ?? 'overview'
  void load()
})
onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <p v-if="loading" class="app-panel p-5 text-sm text-muted-strong">Memuat transaksi...</p>
    <AppAlert v-else-if="error" tone="danger" title="Transaksi tidak dapat dimuat">
      {{ error }}
    </AppAlert>

    <template v-else-if="detail && request">
      <PageHeader
        back-to="/app/buyer/requests"
        back-label="Kembali ke permintaan"
        eyebrow="Pusat transaksi"
        :title="request.title"
        :description="`Pantau penawaran supplier, kebutuhan layanan, booking, dan komunikasi dalam satu alur untuk ${summary?.request.commodity ?? 'permintaan ini'}.`"
      >
        <template #meta>
          <StatusBadge v-bind="statusMeta('rfq', request.status)" />
          <StatusBadge v-if="summary" v-bind="statusMeta('pool', summary.pool.status)" />
          <DemoTag label="Demo data" />
        </template>
        <template #actions>
          <button
            type="button"
            class="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50"
            :disabled="creatingChat"
            @click="createChat"
          >
            {{
              creatingChat
                ? 'Membuat...'
                : detail.chats.length
                  ? 'Buat Group Chat Baru'
                  : 'Buat Group Chat'
            }}
          </button>
          <RouterLink
            v-if="summary"
            :to="`/app/buyer/pools/${summary.pool.id}`"
            class="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
          >
            Lihat PanenPool
          </RouterLink>
        </template>
      </PageHeader>

      <div v-if="pendingOffers.length" class="grid gap-2">
        <AppAlert tone="warning" :title="`${pendingOffers.length} penawaran supplier menunggu keputusan`">
          Tinjau kuantitas, harga penawaran, dan profil supplier sebelum menerima atau menolak
          penawaran.
          <template #actions>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary"
              @click="focusTab('offers')"
            >
              Tinjau penawaran
              <ArrowRight class="size-3.5" aria-hidden="true" />
            </button>
          </template>
        </AppAlert>
      </div>
      <div v-else-if="submittedQuotations.length" class="grid gap-2">
        <AppAlert
          tone="warning"
          :title="`${submittedQuotations.length} quotation layanan menunggu persetujuan`"
        >
          Menyetujui quotation akan membuat booking layanan otomatis.
          <template #actions>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary"
              @click="focusTab('services')"
            >
              Tinjau quotation
              <ArrowRight class="size-3.5" aria-hidden="true" />
            </button>
          </template>
        </AppAlert>
      </div>
      <AppAlert
        v-else-if="activeBooking"
        tone="success"
        title="Transaksi sedang berjalan"
      >
        {{ activeBooking.serviceType }} oleh {{ activeBooking.providerName }} ·
        {{ statusMeta('booking', activeBooking.status).label }}. Pantau laporan dan jadwal pada tab
        Layanan.
        <template #actions>
          <RouterLink
            :to="`/app/buyer/bookings/${activeBooking.id}`"
            class="text-xs font-semibold text-primary hover:underline"
          >
            Buka booking
          </RouterLink>
        </template>
      </AppAlert>

      <AppAlert v-if="actionError" tone="danger" title="Aksi tidak dapat diproses">
        {{ actionError }}
      </AppAlert>

      <AppTabs
        :model-value="tab"
        :tabs="tabs"
        label="Bagian transaksi"
        id-base="buyer-transaction"
        @update:model-value="onTabChange"
      />

      <div
        v-if="tab === 'overview'"
        id="buyer-transaction-panel-overview"
        role="tabpanel"
        aria-labelledby="buyer-transaction-tab-overview"
        class="space-y-4"
      >
        <div class="grid gap-3 sm:grid-cols-3">
          <article class="rounded-xl border border-border bg-surface p-4">
            <p class="text-sm text-muted-strong">Committed</p>
            <p class="mt-1 font-display text-2xl font-bold tabular-nums">
              {{ formatNumber(summary?.totals.committedQuantity ?? 0) }} {{ request.unit }}
            </p>
            <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
              <div
                class="h-full rounded-full bg-primary"
                :style="{ width: `${Math.min(summary?.totals.commitmentProgress ?? 0, 100)}%` }"
              />
            </div>
            <p class="mt-1 text-xs text-muted-strong">
              {{ formatPercent(summary?.totals.commitmentProgress ?? 0) }} dari target
            </p>
          </article>
          <article class="rounded-xl border border-border bg-surface p-4">
            <p class="text-sm text-muted-strong">Received</p>
            <p class="mt-1 font-display text-2xl font-bold tabular-nums">
              {{ formatNumber(summary?.totals.receivedQuantity ?? 0) }} {{ request.unit }}
            </p>
            <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
              <div
                class="h-full rounded-full bg-accent"
                :style="{ width: `${Math.min(summary?.totals.receivedProgress ?? 0, 100)}%` }"
              />
            </div>
            <p class="mt-1 text-xs text-muted-strong">
              {{ formatPercent(summary?.totals.receivedProgress ?? 0) }} dari target
            </p>
          </article>
          <article class="rounded-xl border border-border bg-surface p-4">
            <p class="text-sm text-muted-strong">QC-Passed</p>
            <p class="mt-1 font-display text-2xl font-bold tabular-nums">
              {{ formatNumber(summary?.totals.passedQuantity ?? 0) }} {{ request.unit }}
            </p>
            <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
              <div
                class="h-full rounded-full bg-primary"
                :style="{ width: `${Math.min(summary?.totals.passedProgress ?? 0, 100)}%` }"
              />
            </div>
            <p class="mt-1 text-xs text-muted-strong">
              {{ formatPercent(summary?.totals.passRate ?? 0) }} pass rate ·
              {{ formatNumber(summary?.totals.rejectedQuantity ?? 0) }} ditolak
            </p>
          </article>
        </div>

        <div class="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
          <SectionCard title="Detail permintaan">
            <dl class="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt class="text-xs text-muted-strong">Komoditas</dt>
                <dd class="mt-0.5 font-semibold">{{ summary?.request.commodity ?? '-' }}</dd>
              </div>
              <div>
                <dt class="text-xs text-muted-strong">Target</dt>
                <dd class="mt-0.5 font-semibold">
                  {{ formatNumber(request.targetQuantity) }} {{ request.unit }}
                </dd>
              </div>
              <div>
                <dt class="text-xs text-muted-strong">Minimum offer</dt>
                <dd class="mt-0.5 font-semibold">
                  {{ formatNumber(request.minRequestQuantity ?? 0) }} {{ request.unit }}
                </dd>
              </div>
              <div>
                <dt class="text-xs text-muted-strong">Tujuan pengiriman</dt>
                <dd class="mt-0.5 font-semibold">{{ request.destination }}</dd>
              </div>
              <div>
                <dt class="text-xs text-muted-strong">Wilayah target supplier</dt>
                <dd class="mt-0.5 font-semibold">{{ regionLabel }}</dd>
              </div>
              <div>
                <dt class="text-xs text-muted-strong">Deadline</dt>
                <dd class="mt-0.5 font-semibold">{{ formatDate(request.deadline) }}</dd>
              </div>
              <div>
                <dt class="text-xs text-muted-strong">Grade mutu</dt>
                <dd class="mt-0.5 font-semibold">
                  {{ request.qualitySpecification?.grade || '-' }}
                </dd>
              </div>
              <div>
                <dt class="text-xs text-muted-strong">Harga target</dt>
                <dd class="mt-0.5 font-semibold">
                  <template v-if="request.targetPriceMin || request.targetPriceMax">
                    {{ request.targetPriceMin ? formatMoney(request.targetPriceMin) : '-' }}
                    –
                    {{ request.targetPriceMax ? formatMoney(request.targetPriceMax) : '-' }}
                  </template>
                  <template v-else>Belum ditentukan</template>
                </dd>
              </div>
              <div v-if="request.notes" class="sm:col-span-2">
                <dt class="text-xs text-muted-strong">Catatan</dt>
                <dd class="mt-0.5 leading-relaxed">{{ request.notes }}</dd>
              </div>
            </dl>
            <template #footer>
              <div class="flex flex-wrap items-center gap-3">
                <RouterLink
                  v-if="summary"
                  :to="`/app/buyer/proof/${summary.pool.id}`"
                  class="text-sm font-semibold text-primary hover:underline"
                >
                  Lihat PanenProof
                </RouterLink>
                <button
                  v-if="canCloseRequest"
                  type="button"
                  class="ml-auto text-sm font-semibold text-danger hover:underline"
                  @click="closingConfirm = true"
                >
                  Tutup permintaan
                </button>
              </div>
            </template>
          </SectionCard>

          <SectionCard title="Progres transaksi" description="Urutan pekerjaan dari RFQ sampai layanan.">
            <ol class="space-y-3">
              <li v-for="step in timeline" :key="step.key" class="flex gap-3">
                <span
                  class="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold"
                  :class="
                    step.done
                      ? 'border-primary bg-primary text-on-primary'
                      : step.active
                        ? 'border-harvest bg-harvest-soft text-harvest'
                        : 'border-border bg-surface text-muted'
                  "
                  aria-hidden="true"
                >
                  {{ step.done ? '✓' : '' }}
                </span>
                <div class="min-w-0">
                  <p class="text-sm font-semibold" :class="step.done ? 'text-text' : 'text-muted-strong'">
                    {{ step.label }}
                  </p>
                  <p class="mt-0.5 text-xs text-muted-strong">{{ step.detail }}</p>
                </div>
              </li>
            </ol>
          </SectionCard>
        </div>

        <SectionCard
          title="Service Provider terpilih"
          description="Opsional · dipilih saat RFQ dibuat dan terhubung ke permintaan layanan."
        >
          <p v-if="!request.useServiceProvider" class="text-sm text-muted-strong">
            Tidak menggunakan Service Provider.
          </p>
          <div v-else-if="pipeline.length === 0" class="text-sm text-muted-strong">
            Belum ada Service Provider tercatat pada permintaan ini.
          </div>
          <div v-else class="grid gap-2 md:grid-cols-2">
            <div
              v-for="item in pipeline"
              :key="item.serviceType"
              class="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-border p-3"
            >
              <div class="min-w-0">
                <p class="text-sm font-semibold">{{ item.serviceType }}</p>
                <p class="text-sm text-muted-strong">{{ item.providerName }}</p>
                <div class="mt-1.5 flex flex-wrap gap-1.5">
                  <StatusBadge
                    v-if="item.assignment"
                    v-bind="statusMeta('serviceAssignment', item.assignment.status)"
                  />
                  <StatusBadge
                    v-if="item.serviceRequests[0]"
                    v-bind="statusMeta('serviceRequest', item.serviceRequests[0].status)"
                  />
                  <StatusBadge
                    v-if="item.booking"
                    v-bind="statusMeta('booking', item.booking.status)"
                  />
                </div>
              </div>
              <div v-if="item.booking" class="text-right text-xs text-muted-strong">
                <p>Jadwal</p>
                <p class="mt-0.5 font-semibold text-text">{{ formatDate(item.booking.schedule) }}</p>
              </div>
            </div>
          </div>
          <template #footer>
            <p class="rounded-md bg-primary-soft/40 p-3 text-sm text-primary">
              <strong>Penanggung biaya layanan: Buyer.</strong>
              Biaya Service Provider/logistik dicatat terpisah dari harga hasil panen.
            </p>
          </template>
        </SectionCard>

        <SectionCard v-if="closingConfirm" tone="warning" title="Tutup permintaan ini?">
          <p class="text-sm text-muted-strong">
            Penawaran baru tidak akan diterima setelah permintaan ditutup. Transaksi yang sudah
            berjalan tetap dapat diselesaikan.
          </p>
          <div class="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              class="rounded-md bg-danger px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
              :disabled="closing"
              @click="closeRequest"
            >
              {{ closing ? 'Menutup...' : 'Ya, tutup' }}
            </button>
            <button
              type="button"
              class="rounded-md border border-border px-3 py-2 text-sm font-semibold"
              :disabled="closing"
              @click="closingConfirm = false"
            >
              Batal
            </button>
          </div>
        </SectionCard>
      </div>

      <div
        v-else-if="tab === 'offers'"
        id="buyer-transaction-panel-offers"
        role="tabpanel"
        aria-labelledby="buyer-transaction-tab-offers"
      >
        <SectionCard
          title="Penawaran supplier"
          description="Tinjau kuantitas, harga penawaran, reputasi, dan status sebelum mengambil keputusan."
        >
          <EmptyState
            v-if="!summary?.offers.length"
            title="Belum ada penawaran"
            description="Penawaran supplier akan muncul di sini saat PanenPool menerima offer."
          />
          <div v-else class="grid gap-3">
            <article
              v-for="offer in summary.offers"
              :key="offer.id"
              class="rounded-lg border border-border p-4"
            >
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p class="font-semibold">{{ offer.supplierName }}</p>
                  <p class="mt-1 text-sm text-muted-strong">
                    Ditawarkan {{ formatNumber(offer.offeredQuantity) }} {{ request.unit }} ·
                    committed {{ formatNumber(offer.committedQuantity) }} {{ request.unit }}
                  </p>
                  <p class="mt-1 text-sm">
                    <span class="text-muted-strong">Harga penawaran:</span>
                    <span class="font-semibold">
                      {{ formatOfferPrice(offer.proposedPrice, request.unit) }}
                    </span>
                  </p>
                </div>
                <StatusBadge v-bind="statusMeta('offer', offer.status)" />
              </div>
              <p
                v-if="offer.status === 'rejected' && offer.rejectionReason"
                class="mt-2 rounded-md bg-danger-soft/40 p-2.5 text-sm text-danger"
              >
                <span class="font-semibold">Pesan penolakan:</span> {{ offer.rejectionReason }}
              </p>
              <ProfilePreviewCard
                v-if="offer.supplierProfile"
                class="mt-3"
                :profile="offer.supplierProfile"
                compact
              />
              <div
                v-if="offer.status === 'submitted' || offer.status === 'pending_approval'"
                class="mt-3"
              >
                <div
                  v-if="pendingDecision?.id === offer.id"
                  class="flex flex-wrap items-center gap-2 rounded-md border border-warning-soft bg-warning-soft/40 p-3 text-sm"
                >
                  <ProfilePreviewCard
                    v-if="offer.supplierProfile"
                    class="w-full"
                    :profile="offer.supplierProfile"
                    compact
                  />
                  <span>
                    Yakin {{ pendingDecision.action === 'accept' ? 'menerima' : 'menolak' }} offer
                    {{ offer.supplierName }} (harga
                    {{ formatOfferPrice(offer.proposedPrice, request.unit) }})?
                  </span>
                  <label v-if="pendingDecision.action === 'reject'" class="w-full space-y-1">
                    <span class="field-label">Pesan penolakan (opsional)</span>
                    <textarea
                      v-model="rejectionReason"
                      rows="2"
                      maxlength="500"
                      class="field-textarea"
                      placeholder="Contoh: Harga di atas target buyer."
                    />
                    <span class="field-hint">
                      Pesan ini akan terlihat oleh supplier. Maksimal 500 karakter.
                    </span>
                  </label>
                  <button
                    type="button"
                    class="rounded-md bg-primary px-3 py-1.5 font-semibold text-on-primary disabled:opacity-50"
                    :disabled="actingId === offer.id"
                    @click="act(offer.id, pendingDecision.action)"
                  >
                    {{ actingId === offer.id ? 'Memproses...' : 'Ya, lanjutkan' }}
                  </button>
                  <button
                    type="button"
                    class="rounded-md border border-border px-3 py-1.5"
                    :disabled="actingId === offer.id"
                    @click="pendingDecision = null"
                  >
                    Batal
                  </button>
                </div>
                <div v-else class="flex flex-wrap gap-2">
                  <button
                    type="button"
                    class="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-on-primary"
                    @click="startDecision(offer.id, 'accept')"
                  >
                    Terima
                  </button>
                  <button
                    type="button"
                    class="rounded-md border border-danger px-3 py-2 text-sm font-semibold text-danger"
                    @click="startDecision(offer.id, 'reject')"
                  >
                    Tolak
                  </button>
                </div>
              </div>
            </article>
          </div>
        </SectionCard>
      </div>

      <div
        v-else-if="tab === 'services'"
        id="buyer-transaction-panel-services"
        role="tabpanel"
        aria-labelledby="buyer-transaction-tab-services"
        class="space-y-4"
      >
        <AppAlert v-if="pipeline.length === 0" tone="info" title="Belum ada kebutuhan layanan">
          Permintaan ini tidak memakai Service Provider. Anda tetap dapat memantau PanenPool dan
          PanenProof dari tab Ringkasan.
        </AppAlert>

        <SectionCard
          v-for="item in pipeline"
          :key="item.serviceType"
          :title="item.serviceType"
          :description="`Provider: ${item.providerName}`"
        >
          <template #actions>
            <StatusBadge
              v-if="item.serviceRequests[0]"
              v-bind="statusMeta('serviceRequest', item.serviceRequests[0].status)"
            />
            <StatusBadge
              v-if="item.booking"
              v-bind="statusMeta('booking', item.booking.status)"
            />
          </template>

          <div class="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p class="text-xs text-muted-strong">Lokasi layanan</p>
              <p class="mt-0.5 font-semibold">
                {{ item.serviceRequests[0]?.location || request.destination }}
              </p>
            </div>
            <div>
              <p class="text-xs text-muted-strong">Jadwal kebutuhan</p>
              <p class="mt-0.5 font-semibold">
                {{ formatDate(item.serviceRequests[0]?.requiredSchedule || item.booking?.schedule) }}
              </p>
            </div>
            <div>
              <p class="text-xs text-muted-strong">Booking</p>
              <p class="mt-0.5 font-semibold">
                <RouterLink
                  v-if="item.booking"
                  :to="`/app/buyer/bookings/${item.booking.id}`"
                  class="text-primary hover:underline"
                >
                  Buka booking layanan
                </RouterLink>
                <span v-else class="text-muted-strong">Belum ada booking</span>
              </p>
            </div>
            <div v-if="item.serviceRequests[0]?.scope" class="sm:col-span-2 lg:col-span-3">
              <p class="text-xs text-muted-strong">Ruang lingkup</p>
              <p class="mt-0.5 leading-relaxed">{{ item.serviceRequests[0]?.scope }}</p>
            </div>
          </div>

          <div v-if="item.quotations.length" class="mt-4 space-y-3 border-t border-border pt-3">
            <p class="text-sm font-semibold">Quotation layanan</p>
            <article
              v-for="quotation in item.quotations"
              :key="quotation.id"
              class="rounded-lg border border-border p-3"
            >
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p class="font-semibold">
                    {{ quotation.providerName }} ·
                    {{ formatMoney(quotation.price, quotation.currency) }}
                  </p>
                  <p class="mt-0.5 text-xs text-muted-strong">
                    Diajukan {{ formatDate(quotation.createdAt) }} · jadwal
                    {{ formatDate(quotation.proposedSchedule) }} · berlaku hingga
                    {{ formatDate(quotation.validUntil) }}
                  </p>
                </div>
                <StatusBadge v-bind="statusMeta('quotation', quotation.status)" />
              </div>
              <ProfilePreviewCard
                v-if="quotation.providerProfile"
                class="mt-3"
                :profile="quotation.providerProfile"
                compact
              />
              <p v-if="quotation.scopeOfWork" class="mt-2 text-sm leading-relaxed">
                {{ quotation.scopeOfWork }}
              </p>
              <ul
                v-if="quotation.costBreakdown"
                class="mt-2 list-disc pl-5 text-sm text-muted-strong"
              >
                <li v-for="(amount, label) in quotation.costBreakdown" :key="label">
                  {{ label }}: {{ formatMoney(amount, quotation.currency) }}
                </li>
              </ul>
              <p v-if="quotation.notes" class="mt-1 text-xs text-muted-strong">
                Catatan: {{ quotation.notes }}
              </p>
              <div v-if="quotation.status === 'submitted'" class="mt-3">
                <div
                  v-if="quotationDecision?.id === quotation.id"
                  class="flex flex-wrap items-center gap-2 rounded-md border border-warning-soft bg-warning-soft/40 p-3 text-sm"
                >
                  <span>
                    Yakin {{ quotationDecision.action === 'accept' ? 'menerima' : 'menolak' }}
                    quotation {{ quotation.providerName }}?
                    <template v-if="quotationDecision.action === 'accept'">
                      Booking layanan akan dibuat otomatis.
                    </template>
                  </span>
                  <button
                    type="button"
                    class="rounded-md bg-primary px-3 py-1.5 font-semibold text-on-primary disabled:opacity-50"
                    :disabled="actingId === quotation.id"
                    @click="actQuotation(quotation.id, quotationDecision.action)"
                  >
                    {{ actingId === quotation.id ? 'Memproses...' : 'Ya, lanjutkan' }}
                  </button>
                  <button
                    type="button"
                    class="rounded-md border border-border px-3 py-1.5"
                    :disabled="actingId === quotation.id"
                    @click="quotationDecision = null"
                  >
                    Batal
                  </button>
                </div>
                <div v-else class="flex flex-wrap gap-2">
                  <button
                    type="button"
                    class="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-on-primary"
                    @click="
                      quotationDecision = {
                        id: quotation.id,
                        action: 'accept',
                        providerName: quotation.providerName,
                      }
                    "
                  >
                    Terima quotation
                  </button>
                  <button
                    type="button"
                    class="rounded-md border border-danger px-3 py-2 text-sm font-semibold text-danger"
                    @click="
                      quotationDecision = {
                        id: quotation.id,
                        action: 'reject',
                        providerName: quotation.providerName,
                      }
                    "
                  >
                    Tolak quotation
                  </button>
                </div>
              </div>
            </article>
          </div>
          <p v-else class="mt-3 text-sm text-muted-strong">
            Belum ada quotation dari provider untuk layanan ini.
          </p>

          <template #footer>
            <p class="text-xs text-muted-strong">
              Biaya layanan dibayar Buyer dan dicatat terpisah dari harga hasil panen.
            </p>
          </template>
        </SectionCard>
      </div>

      <div
        v-else
        id="buyer-transaction-panel-chats"
        role="tabpanel"
        aria-labelledby="buyer-transaction-tab-chats"
      >
        <SectionCard
          title="Group Chat"
          description="Percakapan terhubung ke permintaan ini. Bisa ada lebih dari satu chat."
        >
          <template #actions>
            <RouterLink to="/app/buyer/chats" class="text-sm font-semibold text-primary hover:underline">
              Semua chat
            </RouterLink>
          </template>
          <EmptyState
            v-if="detail.chats.length === 0"
            title="Belum ada Group Chat"
            description="Gunakan tombol Buat Group Chat di header untuk mengundang supplier dan provider."
          />
          <div v-else class="grid gap-2">
            <RouterLink
              v-for="chat in detail.chats"
              :key="chat.id"
              :to="`/app/buyer/chats/${chat.id}`"
              class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm hover:border-primary"
            >
              <span class="font-semibold">{{ chat.title }}</span>
              <span class="text-xs text-muted-strong">
                {{ new Date(chat.createdAt).toLocaleString('id-ID') }}
              </span>
            </RouterLink>
          </div>
          <p class="mt-3 rounded-lg bg-surface-muted p-3 text-xs text-muted-strong">
            Peserta chat mengikuti pihak yang terlibat pada transaksi ini, termasuk Service Provider
            yang ditugaskan.
          </p>
        </SectionCard>
      </div>
    </template>
  </section>
</template>
