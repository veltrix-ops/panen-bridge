<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatNumber, formatOfferPrice } from '../../lib/format'
import { statusMeta } from '../../../shared/status'
import AppAlert from '../../components/ui/AppAlert.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import SectionCard from '../../components/ui/SectionCard.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

interface Offer {
  id: string
  title: string
  status: string
  offeredQuantity: number
  acceptedQuantity: number | null
  committedQuantity: number
  proposedPrice: number | null
  rejectionReason: string | null
  availabilityDate: string | null
  unit: string
  commodity: string
  requestId: string
  poolId: string
  poolStatus?: string
  requestStatus?: string
}

const route = useRoute()
const offer = ref<Offer | null>(null)
const loading = ref(true)
const error = ref('')
const actionError = ref('')
const confirming = ref(false)

const offerId = computed(() => String(route.params.id))

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: Offer[] }>('/offers/my')
    offer.value = result.data.find((row) => row?.id === offerId.value) ?? null
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Kontribusi gagal dimuat.'
  } finally {
    loading.value = false
  }
}

async function confirm() {
  if (!offer.value) return
  actionError.value = ''
  confirming.value = true
  try {
    await apiFetch(`/offers/${offer.value.id}/confirm-commitment`, { method: 'POST' })
    await load()
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Konfirmasi gagal.'
  } finally {
    confirming.value = false
  }
}

onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <PageHeader
      back-to="/app/supplier/contributions"
      back-label="Kembali ke kontribusi"
      eyebrow="Kontribusi"
      :title="offer?.title || 'Detail kontribusi'"
      description="Detail penawaran Anda beserta tautan ke permintaan asal dan langkah berikutnya."
    >
      <template #meta>
        <StatusBadge v-if="offer" v-bind="statusMeta('offer', offer.status)" />
        <DemoTag label="Demo data" />
      </template>
    </PageHeader>

    <p v-if="loading" class="app-panel p-5 text-sm text-muted-strong">Memuat kontribusi...</p>
    <AppAlert v-else-if="error" tone="danger" title="Kontribusi tidak dapat dimuat">{{ error }}</AppAlert>
    <EmptyState
      v-else-if="!offer"
      title="Kontribusi tidak ditemukan"
      description="Kontribusi hanya dapat dilihat oleh supplier pemilik penawaran."
    />
    <template v-else>
      <AppAlert v-if="actionError" tone="danger" title="Aksi gagal">{{ actionError }}</AppAlert>
      <AppAlert v-if="offer.status === 'rejected'" tone="danger" title="Penawaran ditolak buyer">
        {{ offer.rejectionReason || 'Buyer menolak penawaran ini tanpa pesan tambahan.' }}
      </AppAlert>
      <AppAlert v-if="offer.status === 'accepted'" tone="warning" title="Konfirmasi komitmen diperlukan">
        Buyer sudah menerima penawaran Anda. Konfirmasi agar kuantitas dihitung pada PanenPool.
        <template #actions>
          <button
            type="button"
            class="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary disabled:opacity-50"
            :disabled="confirming"
            @click="confirm"
          >
            {{ confirming ? 'Memproses...' : 'Konfirmasi komitmen' }}
          </button>
        </template>
      </AppAlert>

      <SectionCard title="Ringkasan penawaran">
        <dl class="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">Ditawarkan</dt>
            <dd class="mt-1 font-semibold">
              {{ formatNumber(offer.offeredQuantity) }} {{ offer.unit }}
            </dd>
          </div>
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">Harga penawaran</dt>
            <dd class="mt-1 font-semibold">
              {{ formatOfferPrice(offer.proposedPrice, offer.unit, 'Belum diisi') }}
            </dd>
          </div>
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">Diterima Buyer</dt>
            <dd class="mt-1 font-semibold">
              {{ offer.acceptedQuantity === null ? '-' : `${formatNumber(offer.acceptedQuantity)} ${offer.unit}` }}
            </dd>
          </div>
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">Committed</dt>
            <dd class="mt-1 font-semibold">
              {{ formatNumber(offer.committedQuantity) }} {{ offer.unit }}
            </dd>
          </div>
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">Status offer</dt>
            <dd class="mt-1"><StatusBadge v-bind="statusMeta('offer', offer.status)" /></dd>
          </div>
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">Komoditas</dt>
            <dd class="mt-1 font-semibold">{{ offer.commodity || '-' }}</dd>
          </div>
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">Tersedia</dt>
            <dd class="mt-1 font-semibold">{{ formatDate(offer.availabilityDate) }}</dd>
          </div>
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">Status permintaan</dt>
            <dd class="mt-1">
              <StatusBadge v-if="offer.requestStatus" v-bind="statusMeta('rfq', offer.requestStatus)" />
              <span v-else class="text-muted-strong">-</span>
            </dd>
          </div>
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">Status PanenPool</dt>
            <dd class="mt-1">
              <StatusBadge v-if="offer.poolStatus" v-bind="statusMeta('pool', offer.poolStatus)" />
              <span v-else class="text-muted-strong">-</span>
            </dd>
          </div>
        </dl>
      </SectionCard>

      <SectionCard title="Langkah berikutnya" description="Terhubung langsung ke transaksi asal.">
        <div class="flex flex-wrap gap-3">
          <RouterLink
            v-if="offer.requestId"
            :to="`/app/supplier/requests/${offer.requestId}`"
            class="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
          >
            Buka permintaan asal
          </RouterLink>
          <RouterLink
            to="/app/supplier/batches"
            class="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
          >
            Batch & QC saya
          </RouterLink>
          <RouterLink
            to="/app/supplier/chats"
            class="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
          >
            Chat transaksi
          </RouterLink>
        </div>
      </SectionCard>
    </template>
  </section>
</template>
