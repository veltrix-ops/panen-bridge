<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import { formatNumber, formatOfferPrice } from '../../lib/format'
import AppAlert from '../../components/ui/AppAlert.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import { statusMeta } from '../../../shared/status'

interface Offer {
  id: string
  status: string
  offeredQuantity: number
  acceptedQuantity: number | null
  committedQuantity: number
  proposedPrice: number | null
  rejectionReason: string | null
  availabilityDate: string | null
  poolId: string
  requestId: string
  poolStatus: string
  intakeOpen: boolean
  requestStatus: string
  title: string
  commodity: string
  unit: string
}

const rows = ref<Offer[]>([])
const loading = ref(true)
const error = ref('')
const actionError = ref('')
const confirmingId = ref('')

const needsAction = computed(() => rows.value.filter((row) => row.status === 'accepted'))
const activeCount = computed(
  () =>
    rows.value.filter((row) =>
      ['submitted', 'pending_approval', 'accepted', 'committed', 'harvesting', 'ready_for_pickup', 'partially_received'].includes(
        row.status,
      ),
    ).length,
)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: Offer[] }>('/offers/my')
    rows.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Kontribusi gagal dimuat.'
  } finally {
    loading.value = false
  }
}

async function confirm(id: string) {
  actionError.value = ''
  confirmingId.value = id
  try {
    await apiFetch(`/offers/${id}/confirm-commitment`, { method: 'POST' })
    await load()
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Konfirmasi gagal.'
  } finally {
    confirmingId.value = ''
  }
}

onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <PageHeader
      eyebrow="PanenPool"
      title="Kontribusi saya"
      description="Semua penawaran Anda terhubung ke permintaan asal. Konfirmasi komitmen dan pantau hasilnya tanpa berpindah modul."
    >
      <template #meta>
        <DemoTag label="Demo data" />
      </template>
      <template #actions>
        <RouterLink
          to="/app/supplier/requests"
          class="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover"
        >
          Cari permintaan
        </RouterLink>
      </template>
    </PageHeader>

    <AppAlert v-if="actionError" tone="danger" title="Konfirmasi gagal">{{ actionError }}</AppAlert>
    <AppAlert v-if="needsAction.length" tone="warning" :title="`${needsAction.length} penawaran menunggu konfirmasi komitmen`">
      Buyer sudah menerima penawaran Anda. Konfirmasi komitmen agar kuantitas masuk ke PanenPool.
    </AppAlert>

    <p v-if="loading" class="app-panel p-5 text-sm text-muted-strong">Memuat kontribusi...</p>
    <AppAlert v-else-if="error" tone="danger" title="Kontribusi tidak dapat dimuat">{{ error }}</AppAlert>
    <EmptyState
      v-else-if="rows.length === 0"
      title="Belum ada penawaran"
      description="Kirim offer dari daftar permintaan terbuka yang sesuai dengan kapasitas Anda."
    >
      <RouterLink
        to="/app/supplier/requests"
        class="inline-flex rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
      >
        Cari permintaan
      </RouterLink>
    </EmptyState>

    <template v-else>
      <p class="text-sm text-muted-strong">
        {{ activeCount }} penawaran aktif dari {{ rows.length }} kontribusi tercatat.
      </p>
      <div class="grid gap-3">
        <article
          v-for="row in rows"
          :key="row.id"
          class="rounded-xl border border-border bg-surface p-4"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="font-display text-lg font-bold">{{ row.title }}</h2>
              <p class="mt-1 text-sm text-muted-strong">
                {{ row.commodity || 'Komoditas' }} · ditawarkan
                {{ formatNumber(row.offeredQuantity) }} {{ row.unit }} · harga
                {{ formatOfferPrice(row.proposedPrice, row.unit, 'belum diisi') }} · committed
                {{ formatNumber(row.committedQuantity) }} {{ row.unit }}
              </p>
              <div class="mt-2 flex flex-wrap gap-1.5">
                <StatusBadge v-bind="statusMeta('offer', row.status)" />
                <StatusBadge v-if="row.requestStatus" v-bind="statusMeta('rfq', row.requestStatus)" />
                <StatusBadge v-if="row.poolStatus" v-bind="statusMeta('pool', row.poolStatus)" />
              </div>
              <p
                v-if="row.status === 'rejected' && row.rejectionReason"
                class="mt-2 rounded-md bg-danger-soft/40 p-2.5 text-sm text-danger"
              >
                <span class="font-semibold">Pesan penolakan buyer:</span>
                {{ row.rejectionReason }}
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button
                v-if="row.status === 'accepted'"
                type="button"
                class="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary disabled:opacity-50"
                :disabled="confirmingId === row.id"
                @click="confirm(row.id)"
              >
                {{ confirmingId === row.id ? 'Memproses...' : 'Konfirmasi komitmen' }}
              </button>
              <RouterLink
                :to="`/app/supplier/contributions/${row.id}`"
                class="rounded-md border border-border px-3 py-2 text-sm font-semibold hover:border-primary"
              >
                Lihat detail
              </RouterLink>
            </div>
          </div>
          <div class="mt-3 flex flex-wrap items-center gap-4 border-t border-border pt-3 text-sm">
            <RouterLink
              v-if="row.requestId"
              :to="`/app/supplier/requests/${row.requestId}`"
              class="font-semibold text-primary hover:underline"
            >
              Lihat permintaan asal
            </RouterLink>
            <RouterLink
              v-if="row.status === 'accepted' || row.status === 'committed' || row.status === 'received'"
              to="/app/supplier/batches"
              class="font-semibold text-primary hover:underline"
            >
              Batch & QC terkait
            </RouterLink>
            <RouterLink to="/app/supplier/chats" class="font-semibold text-primary hover:underline">
              Chat transaksi
            </RouterLink>
          </div>
        </article>
      </div>
    </template>
  </section>
</template>
