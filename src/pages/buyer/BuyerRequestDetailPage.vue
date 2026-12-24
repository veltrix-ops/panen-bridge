<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import DemoTag from '../../components/ui/DemoTag.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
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
  price: number
  currency: string
  costBreakdown: Record<string, number> | null
  scopeOfWork: string | null
  proposedSchedule: string | null
  validUntil: string | null
  notes: string | null
  status: string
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
    pool: { id: string; status: string; intakeOpen: boolean }
    request: {
      provinceName: string | null
      regencyName: string | null
      districtName: string | null
    }
    totals: { committedQuantity: number; receivedQuantity: number; passedQuantity: number; shortfallQuantity: number }
    offers: { id: string; supplierName: string; status: string; offeredQuantity: number; committedQuantity: number }[]
  } | null
  assignments: Assignment[]
  quotations: QuotationItem[]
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
const closingConfirm = ref(false)
const closing = ref(false)
const creatingChat = ref(false)

const requestId = computed(() => String(route.params.id))
const regionLabel = computed(() => {
  const region = detail.value?.summary?.request
  if (!region) return 'Wilayah belum diisi'
  return [region.districtName, region.regencyName, region.provinceName].filter(Boolean).join(', ') || 'Wilayah belum diisi'
})

function formatMoney(value: number, currency: string): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: currency || 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}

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
            <p v-if="quotation.scopeOfWork" class="mt-2 text-sm">{{ quotation.scopeOfWork }}</p>
            <ul v-if="quotation.costBreakdown" class="mt-2 list-disc pl-5 text-sm text-muted-strong">
              <li v-for="(amount, label) in quotation.costBreakdown" :key="label">{{ label }}: {{ formatMoney(amount, quotation.currency) }}</li>
            </ul>
            <p class="mt-2 text-xs text-muted-strong">
              <template v-if="quotation.proposedSchedule">Jadwal: {{ quotation.proposedSchedule }} · </template>
              <template v-if="quotation.validUntil">Berlaku hingga: {{ quotation.validUntil }} · </template>
              Biaya layanan terpisah dari harga hasil panen.
            </p>
            <p v-if="quotation.notes" class="mt-1 text-xs text-muted-strong">Catatan: {{ quotation.notes }}</p>
          </article>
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
            <div v-if="offer.status === 'submitted' || offer.status === 'pending_approval'" class="mt-3">
              <div v-if="pendingDecision?.id === offer.id" class="flex flex-wrap items-center gap-2 rounded-md border border-warning-soft bg-warning-soft/40 p-3 text-sm">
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
      <RouterLink v-if="detail.summary" :to="`/app/buyer/pools/${detail.summary.pool.id}`" class="inline-flex text-sm font-semibold text-primary">Lihat PanenPool</RouterLink>
    </template>
  </section>
</template>
