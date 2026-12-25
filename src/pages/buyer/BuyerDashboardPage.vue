<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ArrowRight,
  CalendarCheck2,
  ClipboardList,
  Inbox,
  MessageSquare,
  Store,
} from '@lucide/vue'
import type {
  BuyerRequestCountsDto,
  ServiceBookingSummaryDto,
  ServiceRequestSummaryDto,
} from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch } from '../../lib/http'
import { formatDate, formatMoney, formatNumber } from '../../lib/format'
import { useAuthStore } from '../../stores/auth'
import AppAlert from '../../components/ui/AppAlert.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import SectionCard from '../../components/ui/SectionCard.vue'
import StatTile from '../../components/ui/StatTile.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

interface RequestItem extends BuyerRequestCountsDto {
  id: string
  title: string
  commodity: string
  targetQuantity: number
  minRequestQuantity: number | null
  unit: string
  destination: string
  deadline: string
  status: string
  provinceName: string | null
  regencyName: string | null
  districtName: string | null
  poolId: string
  poolStatus: string
  intakeOpen: boolean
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
const requests = ref<RequestItem[]>([])
const bookings = ref<ServiceBookingSummaryDto[]>([])
const services = ref<ServiceRequestSummaryDto[]>([])
const loading = ref(true)
const errors = ref<string[]>([])

const activeRequests = computed(() =>
  requests.value.filter((row) => row.status === 'open' || row.status === 'partially_fulfilled'),
)
const pendingOffers = computed(() =>
  requests.value.reduce((total, row) => total + row.pendingOfferCount, 0),
)
const pendingQuotations = computed(() =>
  requests.value.reduce((total, row) => total + row.pendingQuotationCount, 0),
)
const activeBookings = computed(() =>
  bookings.value.filter((row) =>
    ['scheduled', 'in_progress', 'report_submitted', 'accepted_by_client'].includes(row.status),
  ),
)
const activeServices = computed(() =>
  services.value.filter(
    (row) => !row.booking && ['requested', 'quoted', 'accepted'].includes(row.status),
  ),
)

const attentionItems = computed<AttentionItem[]>(() => {
  const items: AttentionItem[] = []
  const offerTarget = requests.value.find((row) => row.pendingOfferCount > 0)
  if (offerTarget) {
    items.push({
      id: `offers-${offerTarget.id}`,
      title: `${pendingOffers.value} penawaran supplier menunggu keputusan`,
      description: `Tinjau penawaran pada “${offerTarget.title}” dan pilih supplier yang sesuai.`,
      to: `/app/buyer/requests/${offerTarget.id}`,
      action: 'Tinjau penawaran',
      tone: 'warning',
    })
  }
  const quotationTarget = requests.value.find((row) => row.pendingQuotationCount > 0)
  if (quotationTarget) {
    items.push({
      id: `quotations-${quotationTarget.id}`,
      title: `${pendingQuotations.value} quotation layanan menunggu persetujuan`,
      description: 'Setujui quotation agar booking layanan dapat dijadwalkan.',
      to: `/app/buyer/requests/${quotationTarget.id}`,
      action: 'Buka transaksi',
      tone: 'warning',
    })
  }
  if (activeServices.value.length > 0) {
    items.push({
      id: 'service-waiting',
      title: `${activeServices.value.length} kebutuhan layanan belum memiliki booking`,
      description: 'Pantau quotation provider dan selesaikan keputusan pada transaksi terkait.',
      to: '/app/buyer/requests',
      action: 'Lihat permintaan',
      tone: 'info',
    })
  }
  if (items.length === 0 && activeRequests.value.length > 0) {
    items.push({
      id: 'waiting-offers',
      title: 'Menunggu penawaran supplier',
      description:
        'Permintaan Anda aktif. Gunakan waktu ini untuk melengkapi chat atau meninjau mitra layanan.',
      to: `/app/buyer/requests/${activeRequests.value[0]?.id ?? ''}`,
      action: 'Buka permintaan',
      tone: 'info',
    })
  }
  return items.slice(0, 3)
})

async function load() {
  loading.value = true
  errors.value = []
  const [requestResult, bookingResult, serviceResult] = await Promise.allSettled([
    apiFetch<{ data: RequestItem[] }>('/buyer/requests'),
    apiFetch<{ data: ServiceBookingSummaryDto[] }>('/bookings'),
    apiFetch<{ data: ServiceRequestSummaryDto[] }>('/service-requests'),
  ])
  if (requestResult.status === 'fulfilled') requests.value = requestResult.value.data
  else errors.value.push('Permintaan tidak dapat dimuat.')
  if (bookingResult.status === 'fulfilled') bookings.value = bookingResult.value.data
  else errors.value.push('Booking layanan tidak dapat dimuat.')
  if (serviceResult.status === 'fulfilled') services.value = serviceResult.value.data
  loading.value = false
}

onMounted(load)
</script>

<template>
  <section class="space-y-6">
    <PageHeader
      eyebrow="Ringkasan transaksi"
      title="Dashboard Buyer"
      :description="`Selamat datang${auth.user ? `, ${auth.user.name}` : ''}. Fokus pada penawaran yang perlu diputuskan dan layanan yang sedang berjalan.`"
    >
      <template #meta>
        <DemoTag label="Demo data" />
      </template>
      <template #actions>
        <RouterLink
          to="/app/buyer/requests/create"
          class="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover"
        >
          Buat permintaan
        </RouterLink>
        <RouterLink
          to="/app/buyer/requests"
          class="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
        >
          Semua permintaan
        </RouterLink>
      </template>
    </PageHeader>

    <div v-if="errors.length" class="space-y-2">
      <AppAlert v-for="message in errors" :key="message" tone="warning" :title="message">
        Sebagian ringkasan tidak tersedia. Muat ulang halaman untuk mencoba lagi.
      </AppAlert>
    </div>

    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatTile
        label="Permintaan aktif"
        :value="activeRequests.length"
        hint="RFQ terbuka atau terpenuhi sebagian"
        :icon="ClipboardList"
        to="/app/buyer/requests"
      />
      <StatTile
        label="Penawaran perlu keputusan"
        :value="pendingOffers"
        hint="Dari supplier pada seluruh RFQ"
        :icon="Inbox"
        :tone="pendingOffers > 0 ? 'warning' : 'neutral'"
      />
      <StatTile
        label="Quotation layanan"
        :value="pendingQuotations"
        hint="Menunggu persetujuan Anda"
        :icon="Store"
        :tone="pendingQuotations > 0 ? 'warning' : 'neutral'"
      />
      <StatTile
        label="Booking berjalan"
        :value="activeBookings.length"
        hint="Layanan terjadwal atau dalam proses"
        :icon="CalendarCheck2"
        to="/app/buyer/bookings"
      />
    </div>

    <div class="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
      <SectionCard
        title="Perlu tindakan Anda"
        description="Urutan berdasarkan dampak terhadap transaksi yang sedang berjalan."
      >
        <div v-if="loading" class="text-sm text-muted-strong">Memuat tindakan...</div>
        <div v-else-if="attentionItems.length === 0" class="rounded-lg border border-dashed border-border p-5">
          <p class="text-sm font-semibold">Tidak ada keputusan tertunda</p>
          <p class="mt-1 text-sm text-muted-strong">
            Mulai permintaan baru atau tinjau mitra layanan untuk kebutuhan berikutnya.
          </p>
          <RouterLink
            to="/app/buyer/requests/create"
            class="mt-3 inline-flex text-sm font-semibold text-primary hover:underline"
          >
            Buat permintaan baru
          </RouterLink>
        </div>
        <ul v-else class="space-y-2.5">
          <li v-for="item in attentionItems" :key="item.id">
            <RouterLink
              :to="item.to"
              class="group block rounded-lg border border-border p-3.5 transition-colors hover:border-primary"
            >
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-sm font-semibold text-text">{{ item.title }}</p>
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
        title="Pintasan"
        description="Akses cepat ke area kerja yang sering dipakai."
      >
        <div class="grid gap-2">
          <RouterLink
            to="/app/buyer/partners"
            class="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-sm font-semibold hover:border-primary"
          >
            Cari mitra layanan
            <Store class="size-4 text-primary" aria-hidden="true" />
          </RouterLink>
          <RouterLink
            to="/app/buyer/bookings"
            class="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-sm font-semibold hover:border-primary"
          >
            Monitor booking layanan
            <CalendarCheck2 class="size-4 text-primary" aria-hidden="true" />
          </RouterLink>
          <RouterLink
            to="/app/buyer/chats"
            class="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-sm font-semibold hover:border-primary"
          >
            Buka percakapan transaksi
            <MessageSquare class="size-4 text-primary" aria-hidden="true" />
          </RouterLink>
        </div>
        <p class="mt-4 rounded-lg bg-surface-muted p-3 text-xs leading-relaxed text-muted-strong">
          Satu permintaan menghubungkan penawaran supplier, provider layanan, booking, dan chat.
          Tidak ada pencatatan ulang.
        </p>
      </SectionCard>
    </div>

    <div class="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
      <SectionCard
        title="Permintaan aktif"
        description="Progress komitmen dan keputusan yang tersisa."
        padding="none"
      >
        <template #actions>
          <RouterLink to="/app/buyer/requests" class="text-sm font-semibold text-primary hover:underline">
            Semua permintaan
          </RouterLink>
        </template>
        <div v-if="loading" class="p-4 text-sm text-muted-strong">Memuat permintaan...</div>
        <EmptyState
          v-else-if="activeRequests.length === 0"
          class="m-4"
          title="Belum ada permintaan aktif"
          description="Buat RFQ pertama untuk membuka PanenPool dan mengundang supplier."
        >
          <RouterLink
            to="/app/buyer/requests/create"
            class="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
          >
            Buat permintaan
          </RouterLink>
        </EmptyState>
        <ul v-else class="divide-y divide-border">
          <li v-for="row in activeRequests.slice(0, 4)" :key="row.id">
            <RouterLink
              :to="`/app/buyer/requests/${row.id}`"
              class="flex flex-wrap items-start justify-between gap-3 p-4 transition-colors hover:bg-bg"
            >
              <div class="min-w-0">
                <p class="font-semibold text-text">{{ row.title }}</p>
                <p class="mt-1 text-sm text-muted-strong">
                  {{ row.commodity }} · {{ formatNumber(row.targetQuantity) }} {{ row.unit }} ·
                  {{ row.destination }}
                </p>
                <div class="mt-2 flex flex-wrap gap-1.5">
                  <StatusBadge v-bind="statusMeta('rfq', row.status)" />
                  <StatusBadge v-bind="statusMeta('pool', row.poolStatus)" />
                  <span
                    v-if="row.pendingOfferCount > 0"
                    class="inline-flex items-center rounded-full bg-harvest-soft px-2.5 py-0.5 text-xs font-semibold text-harvest"
                  >
                    {{ row.pendingOfferCount }} penawaran baru
                  </span>
                </div>
              </div>
              <div class="text-right text-xs text-muted-strong">
                <p>Deadline</p>
                <p class="mt-0.5 font-semibold text-text">{{ formatDate(row.deadline) }}</p>
              </div>
            </RouterLink>
          </li>
        </ul>
      </SectionCard>

      <SectionCard
        title="Layanan & booking"
        description="Status pekerjaan mitra layanan pada transaksi Anda."
        padding="none"
      >
        <template #actions>
          <RouterLink to="/app/buyer/bookings" class="text-sm font-semibold text-primary hover:underline">
            Semua booking
          </RouterLink>
        </template>
        <div v-if="loading" class="p-4 text-sm text-muted-strong">Memuat layanan...</div>
        <EmptyState
          v-else-if="bookings.length === 0"
          class="m-4"
          title="Belum ada booking"
          description="Terima quotation provider untuk membuat booking layanan otomatis."
        />
        <ul v-else class="divide-y divide-border">
          <li v-for="booking in bookings.slice(0, 4)" :key="booking.id">
            <RouterLink
              :to="`/app/buyer/bookings/${booking.id}`"
              class="block p-4 transition-colors hover:bg-bg"
            >
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-sm font-semibold">{{ booking.serviceType }}</p>
                  <p class="mt-1 text-sm text-muted-strong">{{ booking.providerName }}</p>
                  <p class="mt-1 text-xs text-muted-strong">
                    {{ booking.requestTitle }} · {{ formatDate(booking.schedule) }}
                  </p>
                </div>
                <div class="flex shrink-0 flex-col items-end gap-1">
                  <StatusBadge v-bind="statusMeta('booking', booking.status)" />
                  <span class="text-xs text-muted-strong">
                    {{ formatMoney(booking.quotationPrice, booking.currency) }}
                  </span>
                </div>
              </div>
            </RouterLink>
          </li>
        </ul>
      </SectionCard>
    </div>
  </section>
</template>
