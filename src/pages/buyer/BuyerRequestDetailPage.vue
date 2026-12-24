<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type {
  ProfilePreviewDto,
  ServiceBookingSummaryDto,
  ServiceRequestSummaryDto,
} from '../../../shared/dto'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney } from '../../lib/format'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import ProfilePreviewCard from '../../components/profile/ProfilePreviewCard.vue'
import { statusMeta } from '../../../shared/status'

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

interface RequestDetail {
  request: {
    id: string
    title: string
    targetQuantity: number
    minRequestQuantity: number | null
    unit: string
    destination: string
    deadline: string
    status: string
    useServiceProvider: boolean
  }
  summary: {
    pool: { id: string; status: string; intakeOpen: boolean; closedAt: string | null }
    request: {
      provinceName: string | null
      regencyName: string | null
      districtName: string | null
    }
    totals: { committedQuantity: number; receivedQuantity: number; passedQuantity: number; shortfallQuantity: number }
    offers: {
      id: string
      supplierProfileId: string
      supplierUserId: string
      supplierName: string
      supplierProfile: ProfilePreviewDto | null
      status: string
      offeredQuantity: number
      committedQuantity: number
    }[]
  } | null
  assignments: Assignment[]
  quotations: QuotationItem[]
  serviceRequests: ServiceRequestSummaryDto[]
  bookings: ServiceBookingSummaryDto[]
  serviceCostPolicy: { payer: 'buyer'; separateFromHarvestPrice: boolean }
  chats: { id: string; title: string; status: string; createdAt: string }[]
}

const route = useRoute()
const detail = ref<RequestDetail | null>(null)
const loading = ref(true)
const error = ref('')
const actionError = ref('')
const actingId = ref('')
const pendingDecision = ref<{ id: string; action: 'accept' | 'reject' } | null>(null)
const quotationDecision = ref<{ id: string; action: 'accept' | 'reject'; providerName: string } | null>(null)
const closingConfirm = ref(false)
const closing = ref(false)
const creatingChat = ref(false)

const requestId = computed(() => String(route.params.id))
const regionLabel = computed(() => {
  const region = detail.value?.summary?.request
  if (!region) return 'Wilayah belum diisi'
  return [region.districtName, region.regencyName, region.provinceName].filter(Boolean).join(', ') || 'Wilayah belum diisi'
})

async function load() {
  try {
    const result = await apiFetch<{ data: RequestDetail }>(`/buyer/requests/${requestId.value}`)
    detail.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Detail permintaan gagal dimuat.'
  } finally {
    loading.value = false
  }
}

async function act(offerId: string, action: 'accept' | 'reject') {
  actionError.value = ''
  actingId.value = offerId
  pendingDecision.value = null
  try {
    await apiFetch(`/offers/${offerId}/${action}`, { method: 'POST' })
    await load()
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
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Chat gagal dibuat.'
  } finally {
    creatingChat.value = false
  }
}

onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <p v-if="loading" class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong">Memuat detail...</p>
    <p v-else-if="error" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
    <template v-else-if="detail">
      <header class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p class="text-sm font-semibold text-primary">RFQ pembeli</p>
          <h1 class="mt-1 font-display text-2xl font-bold">{{ detail.request.title }}</h1>
        </div>
        <div class="flex flex-wrap items-center justify-end gap-2">
          <StatusBadge v-bind="statusMeta('rfq', detail.request.status)" />
          <StatusBadge v-if="detail.summary" v-bind="statusMeta('pool', detail.summary.pool.status)" />
          <DemoTag label="Demo data" />
        </div>
      </header>

      <div class="grid gap-3 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div><p class="text-xs text-muted-strong">Target</p><p class="mt-1 font-bold">{{ detail.request.targetQuantity }} {{ detail.request.unit }}</p></div>
        <div><p class="text-xs text-muted-strong">Minimum offer</p><p class="mt-1 font-bold">{{ detail.request.minRequestQuantity ?? '-' }} {{ detail.request.unit }}</p></div>
        <div><p class="text-xs text-muted-strong">Tujuan pengiriman</p><p class="mt-1 font-bold">{{ detail.request.destination }}</p></div>
        <div><p class="text-xs text-muted-strong">Wilayah target Supplier</p><p class="mt-1 font-bold">{{ regionLabel }}</p></div>
        <div class="sm:col-span-2 lg:col-span-4"><p class="text-xs text-muted-strong">Deadline</p><p class="mt-1 font-semibold">{{ detail.request.deadline }}</p></div>
      </div>

      <div class="rounded-lg border border-border bg-surface p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-sm font-semibold">Service Provider terpilih</p>
          <p class="text-xs text-muted-strong">Opsional · dipilih saat RFQ dibuat</p>
        </div>
        <p v-if="!detail.assignments.length" class="mt-2 text-sm text-muted-strong">Tidak menggunakan Service Provider.</p>
        <div v-else class="mt-3 grid gap-2">
          <div v-for="item in detail.assignments" :key="item.serviceType" class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3">
            <div>
              <p class="text-sm font-semibold">{{ item.serviceType }}</p>
              <p class="text-sm text-muted-strong">{{ item.companyName }}</p>
            </div>
            <StatusBadge v-bind="statusMeta('serviceAssignment', item.status)" />
          </div>
        </div>
        <div v-if="detail.request.useServiceProvider" class="mt-3 rounded-md bg-primary-soft/40 p-3 text-sm text-primary">
          <p class="font-semibold">Penanggung biaya layanan: Buyer</p>
          <p class="mt-1">Biaya Service Provider/logistik dicatat terpisah dari harga hasil panen.</p>
        </div>
      </div>

      <div v-if="detail.request.useServiceProvider && detail.quotations.length" class="rounded-lg border border-border bg-surface p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-display font-bold">Quotation layanan</h2>
          <p class="text-xs text-muted-strong">Data demo · penanggung biaya: Buyer</p>
        </div>
        <div class="mt-3 grid gap-3">
          <article v-for="quotation in detail.quotations" :key="quotation.id" class="rounded-md border border-border p-3">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p class="font-semibold">{{ quotation.serviceType }} · {{ quotation.providerName }}</p>
                <p class="text-sm text-muted-strong">{{ formatMoney(quotation.price, quotation.currency) }}</p>
              </div>
              <StatusBadge v-bind="statusMeta('quotation', quotation.status)" />
            </div>
            <ProfilePreviewCard
              v-if="quotation.providerProfile"
              class="mt-3"
              :profile="quotation.providerProfile"
              compact
            />
            <p v-if="quotation.scopeOfWork" class="mt-2 text-sm">{{ quotation.scopeOfWork }}</p>
            <ul v-if="quotation.costBreakdown" class="mt-2 list-disc pl-5 text-sm text-muted-strong">
              <li v-for="(amount, label) in quotation.costBreakdown" :key="label">{{ label }}: {{ formatMoney(amount, quotation.currency) }}</li>
            </ul>
            <p class="mt-2 text-xs text-muted-strong">
              <template v-if="quotation.proposedSchedule">Jadwal: {{ formatDate(quotation.proposedSchedule) }} · </template>
              <template v-if="quotation.validUntil">Berlaku hingga: {{ formatDate(quotation.validUntil) }} · </template>
              Biaya layanan terpisah dari harga hasil panen.
            </p>
            <p v-if="quotation.notes" class="mt-1 text-xs text-muted-strong">Catatan: {{ quotation.notes }}</p>
            <div
              v-if="quotation.providerProfileId || quotation.serviceRequestId"
              class="mt-2 flex flex-wrap gap-3 text-xs font-semibold text-primary"
            >
              <RouterLink
                v-if="quotation.providerProfileId"
                :to="`/app/buyer/partners/${quotation.providerProfileId}`"
              >
                Lihat mitra layanan
              </RouterLink>
              <RouterLink
                v-if="quotation.serviceRequestId"
                to="/app/buyer/bookings"
              >
                Lihat booking layanan
              </RouterLink>
            </div>
            <div v-if="quotation.status === 'submitted'" class="mt-3">
              <div
                v-if="quotationDecision?.id === quotation.id"
                class="flex flex-wrap items-center gap-2 rounded-md border border-warning-soft bg-warning-soft/40 p-3 text-sm"
              >
                <ProfilePreviewCard
                  v-if="quotation.providerProfile"
                  class="w-full"
                  :profile="quotation.providerProfile"
                  compact
                />
                <span>
                  Yakin {{ quotationDecision.action === 'accept' ? 'menerima' : 'menolak' }} quotation
                  {{ quotation.providerName }}?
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
              <div v-else class="flex gap-2">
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
      </div>

      <div class="rounded-lg border border-border bg-surface p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="font-display font-bold">Permintaan layanan</h2>
            <p class="mt-1 text-sm text-muted-strong">
              Service request untuk PanenPool ini. Penawaran provider dikelola pada masing-masing
              request layanan.
            </p>
          </div>
          <DemoTag label="Demo data" />
        </div>
        <EmptyState
          v-if="!detail.serviceRequests.length"
          class="mt-3"
          title="Belum ada permintaan layanan"
          description="Buat permintaan layanan dari halaman mitra layanan atau detail PanenPool."
        />
        <div v-else class="mt-3 grid gap-2">
          <div
            v-for="serviceRequest in detail.serviceRequests"
            :key="serviceRequest.id"
            class="flex flex-wrap items-start justify-between gap-2 rounded-md border border-border p-3"
          >
            <div>
              <p class="font-semibold">
                {{ serviceRequest.serviceType }} · {{ serviceRequest.location }}
              </p>
              <p class="mt-1 text-sm text-muted-strong">
                Jadwal {{ formatDate(serviceRequest.requiredSchedule) }} · Quotation
                {{ serviceRequest.quotationCount }} · Ditugaskan ke
                {{ serviceRequest.assignedProviderName || 'provider terpilih' }}
              </p>
              <p v-if="serviceRequest.scope" class="mt-1 text-sm text-muted-strong">
                Lingkup: {{ serviceRequest.scope }}
              </p>
            </div>
            <div class="flex shrink-0 flex-col items-end gap-1">
              <StatusBadge
                v-bind="statusMeta('serviceRequest', serviceRequest.status)"
              />
              <StatusBadge
                v-if="serviceRequest.myQuotation"
                v-bind="statusMeta('quotation', serviceRequest.myQuotation.status)"
              />
            </div>
          </div>
        </div>
      </div>

      <div class="rounded-lg border border-border bg-surface p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="font-display font-bold">Booking layanan</h2>
            <p class="mt-1 text-sm text-muted-strong">
              Booking muncul setelah Anda menerima quotation Service Provider.
            </p>
          </div>
          <RouterLink
            to="/app/buyer/bookings"
            class="text-sm font-semibold text-primary"
          >
            Semua booking
          </RouterLink>
        </div>
        <EmptyState
          v-if="!detail.bookings.length"
          class="mt-3"
          title="Belum ada booking"
          description="Terima quotation provider untuk membuat booking layanan."
        />
        <div v-else class="mt-3 grid gap-2">
          <RouterLink
            v-for="booking in detail.bookings"
            :key="booking.id"
            :to="`/app/buyer/bookings/${booking.id}`"
            class="flex flex-wrap items-start justify-between gap-2 rounded-md border border-border p-3 hover:border-primary"
          >
            <div>
              <p class="font-semibold">
                {{ booking.serviceType }} · {{ booking.providerName }}
              </p>
              <p class="mt-1 text-sm text-muted-strong">
                Jadwal {{ formatDate(booking.schedule) }} ·
                {{ formatMoney(booking.quotationPrice, booking.currency) }} · Biaya layanan terpisah
                dari harga hasil panen.
              </p>
            </div>
            <StatusBadge v-bind="statusMeta('booking', booking.status)" />
          </RouterLink>
        </div>
      </div>

      <p v-if="actionError" class="rounded-lg border border-danger-soft bg-danger-soft p-3 text-sm text-danger">{{ actionError }}</p>

      <div class="rounded-lg border border-border bg-surface p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="font-display font-bold">Group Chat</h2>
            <p class="mt-1 text-sm text-muted-strong">Chat terhubung ke request ini. Bisa ada lebih dari satu chat.</p>
          </div>
          <button
            type="button"
            class="rounded-md border border-primary px-3 py-2 text-sm font-semibold text-primary disabled:opacity-50"
            :disabled="creatingChat"
            @click="createChat"
          >
            {{ creatingChat ? 'Membuat...' : detail.chats.length ? 'Buat Group Chat Baru' : 'Buat Group Chat' }}
          </button>
        </div>
        <div v-if="detail.chats.length" class="mt-3 grid gap-2">
          <RouterLink
            v-for="chat in detail.chats"
            :key="chat.id"
            :to="`/app/buyer/chats/${chat.id}`"
            class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 text-sm hover:border-primary"
          >
            <span class="font-semibold">{{ chat.title }}</span>
            <span class="text-xs text-muted-strong">{{ new Date(chat.createdAt).toLocaleString('id-ID') }}</span>
          </RouterLink>
        </div>
      </div>

      <div class="flex flex-wrap gap-2">
        <template v-if="detail.request.status === 'open' || detail.request.status === 'partially_fulfilled'">
          <button v-if="!closingConfirm" type="button" class="rounded-md border border-danger px-4 py-2.5 text-sm font-semibold text-danger" @click="closingConfirm = true">Tutup permintaan</button>
          <div v-else class="flex items-center gap-2 rounded-md border border-danger-soft bg-danger-soft/40 px-3 py-2 text-sm">
            <span>Yakin menutup permintaan?</span>
            <button type="button" class="rounded-md bg-danger px-3 py-1.5 font-semibold text-white disabled:opacity-50" :disabled="closing" @click="closeRequest">{{ closing ? 'Menutup...' : 'Ya, tutup' }}</button>
            <button type="button" class="rounded-md border border-border px-3 py-1.5" :disabled="closing" @click="closingConfirm = false">Batal</button>
          </div>
        </template>
      </div>

      <div>
        <h2 class="font-display text-lg font-bold">Penawaran supplier</h2>
        <p v-if="!detail.summary?.offers.length" class="mt-3 text-sm text-muted-strong">Belum ada penawaran.</p>
        <div v-else class="mt-3 grid gap-3">
          <article v-for="offer in detail.summary.offers" :key="offer.id" class="rounded-lg border border-border bg-surface p-4">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p class="font-semibold">{{ offer.supplierName }}</p>
                <p class="text-sm text-muted-strong">{{ offer.offeredQuantity }} kg · committed {{ offer.committedQuantity }} kg</p>
              </div>
              <StatusBadge v-bind="statusMeta('offer', offer.status)" />
            </div>
            <ProfilePreviewCard
              v-if="offer.supplierProfile"
              class="mt-3"
              :profile="offer.supplierProfile"
              compact
            />
            <div v-if="offer.status === 'submitted' || offer.status === 'pending_approval'" class="mt-3">
              <div v-if="pendingDecision?.id === offer.id" class="flex flex-wrap items-center gap-2 rounded-md border border-warning-soft bg-warning-soft/40 p-3 text-sm">
                <ProfilePreviewCard
                  v-if="offer.supplierProfile"
                  class="w-full"
                  :profile="offer.supplierProfile"
                  compact
                />
                <span>Yakin {{ pendingDecision.action === 'accept' ? 'menerima' : 'menolak' }} offer {{ offer.supplierName }}?</span>
                <button type="button" class="rounded-md bg-primary px-3 py-1.5 font-semibold text-on-primary disabled:opacity-50" :disabled="actingId === offer.id" @click="act(offer.id, pendingDecision.action)">{{ actingId === offer.id ? 'Memproses...' : 'Ya, lanjutkan' }}</button>
                <button type="button" class="rounded-md border border-border px-3 py-1.5" :disabled="actingId === offer.id" @click="pendingDecision = null">Batal</button>
              </div>
              <div v-else class="flex gap-2">
                <button type="button" class="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-on-primary" @click="pendingDecision = { id: offer.id, action: 'accept' }">Terima</button>
                <button type="button" class="rounded-md border border-danger px-3 py-2 text-sm font-semibold text-danger" @click="pendingDecision = { id: offer.id, action: 'reject' }">Tolak</button>
              </div>
            </div>
          </article>
        </div>
      </div>
      <div v-if="detail.summary" class="flex flex-wrap gap-4">
        <RouterLink :to="`/app/buyer/pools/${detail.summary.pool.id}`" class="inline-flex text-sm font-semibold text-primary">Lihat PanenPool</RouterLink>
        <RouterLink :to="`/app/buyer/proof/${detail.summary.pool.id}`" class="inline-flex text-sm font-semibold text-primary">Lihat PanenProof</RouterLink>
      </div>
    </template>
  </section>
</template>
