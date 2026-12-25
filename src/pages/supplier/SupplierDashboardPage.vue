<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, PackageCheck, Search, Truck } from '@lucide/vue'
import type { SupplyBatchDetailDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch } from '../../lib/http'
import { formatDate, formatNumber } from '../../lib/format'
import { useAuthStore } from '../../stores/auth'
import AppAlert from '../../components/ui/AppAlert.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import SectionCard from '../../components/ui/SectionCard.vue'
import StatTile from '../../components/ui/StatTile.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

interface AvailableRequest {
  id: string
  poolId: string
  title: string
  commodity: string
  targetQuantity: number
  minRequestQuantity: number | null
  unit: string
  destination: string
  deadline: string
  status: string
  poolStatus: string
  intakeOpen: boolean
  districtName: string | null
  regencyName: string | null
  provinceName: string | null
  useServiceProvider: boolean
}

interface MyOffer {
  id: string
  status: string
  offeredQuantity: number
  acceptedQuantity: number | null
  committedQuantity: number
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

interface AttentionItem {
  id: string
  title: string
  description: string
  to: string
  action: string
  tone: 'warning' | 'info'
}

const auth = useAuthStore()
const requests = ref<AvailableRequest[]>([])
const offers = ref<MyOffer[]>([])
const batches = ref<SupplyBatchDetailDto[]>([])
const loading = ref(true)
const errors = ref<string[]>([])

const activeOffers = computed(() =>
  offers.value.filter((offer) =>
    ['submitted', 'pending_approval', 'accepted', 'committed', 'harvesting', 'ready_for_pickup', 'partially_received'].includes(
      offer.status,
    ),
  ),
)
const acceptedOffers = computed(() => offers.value.filter((offer) => offer.status === 'accepted'))
const pendingBatches = computed(() =>
  batches.value.filter((batch) => ['expected', 'received', 'inspection_pending', 'reinspection_required'].includes(batch.status)),
)
const nearestRequest = computed(() =>
  [...requests.value].sort((a, b) => a.deadline.localeCompare(b.deadline))[0] ?? null,
)

const attentionItems = computed<AttentionItem[]>(() => {
  const items: AttentionItem[] = []
  if (acceptedOffers.value.length > 0) {
    items.push({
      id: 'accepted-offers',
      title: `${acceptedOffers.value.length} penawaran diterima menunggu konfirmasi komitmen`,
      description:
        'Konfirmasi komitmen agar kuantitas Anda dihitung pada PanenPool dan batch dapat disiapkan.',
      to: '/app/supplier/contributions',
      action: 'Konfirmasi komitmen',
      tone: 'warning',
    })
  }
  const waiting = offers.value.filter((offer) =>
    ['submitted', 'pending_approval'].includes(offer.status),
  )
  if (waiting.length > 0) {
    items.push({
      id: 'waiting-offers',
      title: `${waiting.length} penawaran menunggu keputusan buyer`,
      description:
        'Pantau status penawaran Anda; gunakan chat transaksi bila perlu klarifikasi.',
      to: '/app/supplier/contributions',
      action: 'Lihat status',
      tone: 'info',
    })
  }
  if (pendingBatches.value.length > 0) {
    items.push({
      id: 'pending-batches',
      title: `${pendingBatches.value.length} batch perlu perhatian`,
      description: 'Periksa kuantitas diterima dan hasil pemeriksaan mutu terbaru.',
      to: '/app/supplier/batches',
      action: 'Buka batch & QC',
      tone: 'warning',
    })
  }
  if (requests.value.length > 0) {
    items.push({
      id: 'opportunities',
      title: `${requests.value.length} permintaan terbuka dapat ditawar`,
      description: nearestRequest.value
        ? `Deadline terdekat ${formatDate(nearestRequest.value.deadline)} pada “${nearestRequest.value.title}”.`
        : 'Temukan RFQ yang sesuai kapasitas Anda.',
      to: '/app/supplier/requests',
      action: 'Cari permintaan',
      tone: 'info',
    })
  }
  return items.slice(0, 4)
})

function regionLabel(row: AvailableRequest): string {
  return (
    [row.districtName, row.regencyName, row.provinceName].filter(Boolean).join(', ') ||
    'Wilayah belum diisi'
  )
}

async function load() {
  loading.value = true
  errors.value = []
  const [requestResult, offerResult, batchResult] = await Promise.allSettled([
    apiFetch<{ data: AvailableRequest[] }>('/pools/requests'),
    apiFetch<{ data: MyOffer[] }>('/offers/my'),
    apiFetch<{ data: SupplyBatchDetailDto[] }>('/batches/my'),
  ])
  if (requestResult.status === 'fulfilled') requests.value = requestResult.value.data
  else errors.value.push('Peluang permintaan tidak dapat dimuat.')
  if (offerResult.status === 'fulfilled') offers.value = offerResult.value.data
  else errors.value.push('Penawaran Anda tidak dapat dimuat.')
  if (batchResult.status === 'fulfilled') batches.value = batchResult.value.data
  else errors.value.push('Batch Anda tidak dapat dimuat.')
  loading.value = false
}

onMounted(load)
</script>

<template>
  <section class="space-y-6">
    <PageHeader
      eyebrow="Area supplier"
      title="Dashboard Supplier"
      :description="`Halo${auth.user ? `, ${auth.user.name}` : ''}. Lihat peluang yang sesuai, status penawaran, dan pekerjaan yang perlu ditindaklanjuti.`"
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
        <RouterLink
          to="/app/supplier/contributions"
          class="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
        >
          Kontribusi saya
        </RouterLink>
      </template>
    </PageHeader>

    <div v-if="errors.length" class="space-y-2">
      <AppAlert v-for="message in errors" :key="message" tone="warning" :title="message">
        Sebagian data tidak tersedia. Muat ulang halaman untuk mencoba lagi.
      </AppAlert>
    </div>

    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatTile
        label="Peluang terbuka"
        :value="requests.length"
        hint="RFQ yang masih menerima penawaran"
        :icon="Search"
        to="/app/supplier/requests"
      />
      <StatTile
        label="Penawaran aktif"
        :value="activeOffers.length"
        hint="Dari seluruh kontribusi Anda"
        :icon="Truck"
        to="/app/supplier/contributions"
      />
      <StatTile
        label="Perlu konfirmasi komitmen"
        :value="acceptedOffers.length"
        hint="Penawaran diterima buyer"
        :icon="PackageCheck"
        :tone="acceptedOffers.length > 0 ? 'warning' : 'neutral'"
        to="/app/supplier/contributions"
      />
      <StatTile
        label="Batch perlu perhatian"
        :value="pendingBatches.length"
        hint="Menunggu penerimaan atau QC"
        :icon="PackageCheck"
        :tone="pendingBatches.length > 0 ? 'warning' : 'neutral'"
        to="/app/supplier/batches"
      />
    </div>

    <div class="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
      <SectionCard
        title="Perlu tindakan Anda"
        description="Hal yang paling berdampak pada penawaran dan pengiriman."
      >
        <div v-if="loading" class="text-sm text-muted-strong">Memuat tindakan...</div>
        <div
          v-else-if="attentionItems.length === 0"
          class="rounded-lg border border-dashed border-border p-5 text-sm text-muted-strong"
        >
          Belum ada tindakan. Cari permintaan terbuka untuk mengirim penawaran.
        </div>
        <ul v-else class="space-y-2.5">
          <li v-for="item in attentionItems" :key="item.id">
            <RouterLink
              :to="item.to"
              class="group block rounded-lg border border-border p-3.5 transition-colors hover:border-primary"
            >
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-sm font-semibold">{{ item.title }}</p>
                  <p class="mt-1 text-sm leading-relaxed text-muted-strong">
                    {{ item.description }}
                  </p>
                </div>
                <span
                  class="mt-0.5 inline-flex shrink-0 items-center gap-1 text-sm font-semibold"
                  :class="item.tone === 'warning' ? 'text-harvest' : 'text-primary'"
                >
                  {{ item.action }}
                  <ArrowRight class="size-4" aria-hidden="true" />
                </span>
              </div>
            </RouterLink>
          </li>
        </ul>
      </SectionCard>

      <SectionCard
        title="Penawaran saya"
        description="Status terbaru kontribusi Anda."
        padding="none"
      >
        <template #actions>
          <RouterLink to="/app/supplier/contributions" class="text-sm font-semibold text-primary hover:underline">
            Semua kontribusi
          </RouterLink>
        </template>
        <div v-if="loading" class="p-4 text-sm text-muted-strong">Memuat penawaran...</div>
        <EmptyState
          v-else-if="offers.length === 0"
          class="m-4"
          title="Belum ada penawaran"
          description="Kirim offer dari permintaan terbuka yang sesuai kapasitas Anda."
        >
          <RouterLink
            to="/app/supplier/requests"
            class="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
          >
            Cari permintaan
          </RouterLink>
        </EmptyState>
        <ul v-else class="divide-y divide-border">
          <li v-for="offer in offers.slice(0, 4)" :key="offer.id">
            <RouterLink
              :to="`/app/supplier/contributions/${offer.id}`"
              class="block p-4 transition-colors hover:bg-bg"
            >
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-sm font-semibold">{{ offer.title }}</p>
                  <p class="mt-1 text-xs text-muted-strong">
                    {{ offer.commodity }} · {{ formatNumber(offer.offeredQuantity) }} {{ offer.unit }}
                    · committed {{ formatNumber(offer.committedQuantity) }} {{ offer.unit }}
                  </p>
                </div>
                <StatusBadge v-bind="statusMeta('offer', offer.status)" />
              </div>
            </RouterLink>
          </li>
        </ul>
      </SectionCard>
    </div>

    <SectionCard
      title="Peluang permintaan terbaru"
      description="RFQ terbuka yang dapat Anda tawar."
      padding="none"
    >
      <template #actions>
        <RouterLink to="/app/supplier/requests" class="text-sm font-semibold text-primary hover:underline">
          Semua permintaan
        </RouterLink>
      </template>
      <div v-if="loading" class="p-4 text-sm text-muted-strong">Memuat peluang...</div>
      <EmptyState
        v-else-if="requests.length === 0"
        class="m-4"
        title="Belum ada permintaan terbuka"
        description="Permintaan baru akan tampil saat buyer membuka RFQ."
      />
      <ul v-else class="divide-y divide-border">
        <li v-for="row in requests.slice(0, 4)" :key="row.id">
          <RouterLink
            :to="`/app/supplier/requests/${row.id}`"
            class="flex flex-wrap items-start justify-between gap-3 p-4 transition-colors hover:bg-bg"
          >
            <div class="min-w-0">
              <p class="font-semibold">{{ row.title }}</p>
              <p class="mt-1 text-sm text-muted-strong">
                {{ row.commodity }} · {{ formatNumber(row.targetQuantity) }} {{ row.unit }} ·
                {{ row.destination }}
              </p>
              <p class="mt-1 text-xs text-muted-strong">
                Minimum offer {{ row.minRequestQuantity ?? '-' }} {{ row.unit }} · {{ regionLabel(row) }}
              </p>
            </div>
            <div class="flex shrink-0 flex-col items-end gap-1">
              <StatusBadge v-bind="statusMeta('rfq', row.status)" />
              <span class="text-xs text-muted-strong">
                Deadline {{ formatDate(row.deadline) }}
              </span>
            </div>
          </RouterLink>
        </li>
      </ul>
    </SectionCard>
  </section>
</template>
