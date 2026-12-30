<script setup lang="ts">
/* Dashboard buyer: statistik, permintaan aktif, booking, to-do, dan kalender. */
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { PendingReviewDto, ServiceBookingSummaryDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { buildBuyerNotifications } from '../../lib/notifications'
import { formatDate } from '../../lib/format'
import { isOpenRequest, needsDecision, type BuyerRequestItem } from '../../lib/requestCard'
import { TONE_CARD } from '../../lib/tone'
import RequestCard from '../../components/buyer/RequestCard.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import DashboardSkeleton from '../../components/skeleton/DashboardSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import TargetBar from '../../components/ui/TargetBar.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import ScheduleCalendar from '../../components/ui/ScheduleCalendar.vue'
import { scheduleEvents } from '../../lib/schedule'

const requests = ref<BuyerRequestItem[]>([])
const bookings = ref<ServiceBookingSummaryDto[]>([])
const reviews = ref<PendingReviewDto[]>([])
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')

/* status booking yang masih berjalan */
const RUNNING = ['scheduled', 'in_progress', 'report_submitted', 'accepted_by_client']
const activeRequests = computed(() => requests.value.filter(isOpenRequest))
/** Yang butuh keputusan tampil lebih dulu. */
const shownRequests = computed(() =>
  [...activeRequests.value]
    .sort((a, b) => Number(needsDecision(b)) - Number(needsDecision(a)))
    .slice(0, 3),
)
/* total terkumpul vs target semua request aktif */
const supply = computed(() => ({
  collected: activeRequests.value.reduce((total, row) => total + row.committedQuantity, 0),
  target: activeRequests.value.reduce((total, row) => total + row.targetQuantity, 0),
}))
/** Booking berjalan sudah punya bagiannya sendiri, jadi di sini hanya yang butuh aksi. */
const todos = computed(() =>
  buildBuyerNotifications(requests.value, [], reviews.value).filter((item) => !item.id.startsWith('deadline-')),
)
const activeBookings = computed(() => bookings.value.filter((row) => RUNNING.includes(row.status)))
/* deadline request + jadwal booking digabung ke kalender */
const agenda = computed(() =>
  scheduleEvents([
    ...activeRequests.value.map((row) => ({
      date: row.deadline,
      kind: 'deadline' as const,
      title: row.title,
      to: `/app/buyer/requests/${row.id}`,
    })),
    ...activeBookings.value.map((row) => ({
      date: row.schedule,
      kind: 'service' as const,
      title: `${row.serviceType}, ${row.providerName}`,
      to: `/app/buyer/bookings/${row.id}`,
    })),
  ]),
)
/* jumlahkan counter dari semua request */
const sum = (key: 'pendingOfferCount' | 'pendingQuotationCount') =>
  requests.value.reduce((total, row) => total + row[key], 0)

const stats = computed(() => [
  { label: 'Permintaan aktif', value: activeRequests.value.length, to: '/app/buyer/requests?tab=active' },
  { label: 'Penawaran baru', value: sum('pendingOfferCount'), to: '/app/buyer/requests?tab=attention' },
  { label: 'Harga layanan baru', value: sum('pendingQuotationCount'), to: '/app/buyer/requests?tab=attention' },
  { label: 'Booking berjalan', value: activeBookings.value.length, to: '/app/buyer/bookings' },
])

/* fetch tiga endpoint paralel */
async function load() {
  loading.value = true
  error.value = ''
  try {
    const [requestResult, bookingResult, reviewResult] = await Promise.all([
      apiFetch<{ data: BuyerRequestItem[] }>('/buyer/requests'),
      apiFetch<{ data: ServiceBookingSummaryDto[] }>('/bookings'),
      apiFetch<{ data: PendingReviewDto[] }>('/reviews/pending'),
    ])
    requests.value = requestResult.data
    bookings.value = bookingResult.data
    reviews.value = reviewResult.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Dashboard gagal dimuat.'
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>

<template>
  <section class="space-y-4">
    <PageHeader title="Dashboard">
      <template #actions>
        <RouterLink to="/app/buyer/requests/create" class="btn btn-primary">Buat permintaan</RouterLink>
      </template>
    </PageHeader>

    <DashboardSkeleton v-if="skeleton" variant="buyer" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <template v-else>
      <!-- kartu angka yang bisa diklik -->
      <ul class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <li v-for="stat in stats" :key="stat.label">
          <RouterLink :to="stat.to" class="card block p-4 transition-colors hover:border-primary active:bg-surface-muted">
            <span class="block font-display text-3xl font-bold text-primary tabular-nums">{{ stat.value }}</span>
            <span class="text-sm text-muted-strong">{{ stat.label }}</span>
          </RouterLink>
        </li>
      </ul>

      <div class="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <!-- kolom utama -->
        <div class="min-w-0 space-y-4">
          <div v-if="supply.target" class="card p-5">
            <h2 class="mb-2 font-display text-base font-bold">Pasokan permintaan aktif</h2>
            <TargetBar :value="supply.collected" :target="supply.target" label="terkumpul" />
          </div>

          <div class="space-y-3">
            <h2 class="font-display text-lg font-bold">Permintaan aktif</h2>
            <EmptyState v-if="shownRequests.length === 0" title="Belum ada permintaan aktif" />
            <RequestCard v-for="row in shownRequests" :key="row.id" :row="row" />
          </div>

          <div v-if="activeBookings.length" class="space-y-3">
            <h2 class="font-display text-lg font-bold">Booking berjalan</h2>
            <div class="grid gap-3 md:grid-cols-2">
              <RouterLink
                v-for="booking in activeBookings.slice(0, 4)"
                :key="booking.id"
                :to="`/app/buyer/bookings/${booking.id}`"
                class="block rounded-xl border p-4 transition-colors hover:border-primary"
                :class="TONE_CARD[statusMeta('booking', booking.status).tone]"
              >
                <div class="flex items-start justify-between gap-3">
                  <p class="font-semibold">{{ booking.providerName }}</p>
                  <StatusBadge v-bind="statusMeta('booking', booking.status)" />
                </div>
                <p class="mt-1 text-sm text-muted-strong">
                  {{ booking.serviceType }}, {{ formatDate(booking.schedule) }}
                </p>
              </RouterLink>
            </div>
          </div>
        </div>

        <!-- sidebar: to-do dan jadwal -->
        <div class="space-y-4">
          <div class="card overflow-hidden text-sm">
            <h2 class="border-b border-border px-4 py-3 font-display text-base font-bold">Perlu tindakan</h2>
            <p v-if="!todos.length" class="px-4 py-5 text-muted">Tidak ada yang menunggu Anda.</p>
            <ul v-else class="divide-y divide-border">
              <li v-for="todo in todos" :key="todo.id">
                <RouterLink :to="todo.to" class="block px-4 py-3 hover:bg-surface-muted active:bg-border">
                  <span class="block font-semibold text-harvest">{{ todo.title }}</span>
                  <span class="block truncate text-muted">{{ todo.body }}</span>
                </RouterLink>
              </li>
            </ul>
          </div>

          <ScheduleCalendar :events="agenda" />
        </div>
      </div>
    </template>
  </section>
</template>
