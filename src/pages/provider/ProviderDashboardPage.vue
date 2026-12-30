<!-- Dashboard Mitra Layanan: angka ringkas, yang perlu ditindak, booking jalan, dan kalender. -->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { ServiceBookingSummaryDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney } from '../../lib/format'
import { fetchWorkItems, type WorkItem } from '../../lib/providerWork'
import { scheduleEvents } from '../../lib/schedule'
import ProviderCard from '../../components/provider/ProviderCard.vue'
import WorkCard from '../../components/provider/WorkCard.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import DashboardSkeleton from '../../components/skeleton/DashboardSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'
import ScheduleCalendar from '../../components/ui/ScheduleCalendar.vue'

const items = ref<WorkItem[]>([])
const bookings = ref<ServiceBookingSummaryDto[]>([])
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')

// Status booking yang masih dianggap berjalan.
const RUNNING = ['scheduled', 'in_progress', 'report_submitted', 'accepted_by_client']
const actions = computed(() => items.value.filter((item) => item.stage === 'action'))
const activeBookings = computed(() => bookings.value.filter((row) => RUNNING.includes(row.status)))
const stats = computed(() => [
  { label: 'Perlu tindakan', value: actions.value.length, to: '/app/provider/requests' },
  { label: 'Menunggu pembeli', value: items.value.filter((item) => item.stage === 'waiting').length, to: '/app/provider/requests' },
  { label: 'Booking berjalan', value: activeBookings.value.length, to: '/app/provider/bookings' },
  { label: 'Booking selesai', value: bookings.value.filter((row) => row.status === 'completed').length, to: '/app/provider/history' },
])
// Event kalender: tenggat pekerjaan yang masih open + jadwal booking.
const agenda = computed(() =>
  scheduleEvents([
    ...items.value
      .filter((item) => item.stage === 'action' || item.stage === 'waiting')
      .map((item) => ({ date: item.deadline, kind: 'deadline' as const, title: item.title, to: item.to })),
    ...activeBookings.value.map((row) => ({
      date: row.schedule,
      kind: 'service' as const,
      title: `${row.serviceType}, ${row.requestTitle}`,
      to: `/app/provider/bookings/${row.id}`,
    })),
  ]),
)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [work, bookingResult] = await Promise.all([
      fetchWorkItems(),
      apiFetch<{ data: ServiceBookingSummaryDto[] }>('/bookings'),
    ])
    items.value = work
    bookings.value = bookingResult.data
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
    <PageHeader title="Dashboard" />

    <DashboardSkeleton v-if="skeleton" variant="provider" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <template v-else>
            <!-- Kartu statistik, sekaligus shortcut -->
      <ul class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <li v-for="stat in stats" :key="stat.label">
          <RouterLink :to="stat.to" class="card block p-4 transition-colors hover:border-primary active:bg-surface-muted">
            <span class="block font-display text-3xl font-bold text-primary tabular-nums">{{ stat.value }}</span>
            <span class="text-sm text-muted-strong">{{ stat.label }}</span>
          </RouterLink>
        </li>
      </ul>

            <!-- Kiri daftar kerja, kanan kalender -->
      <div class="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div class="min-w-0 space-y-4">
          <div class="space-y-3">
            <h2 class="font-display text-lg font-bold">Perlu tindakan</h2>
            <EmptyState v-if="actions.length === 0" title="Tidak ada yang menunggu Anda" />
            <WorkCard v-for="item in actions.slice(0, 3)" :key="item.key" :item="item" />
          </div>

          <div v-if="activeBookings.length" class="space-y-3">
            <h2 class="font-display text-lg font-bold">Booking berjalan</h2>
            <div class="grid gap-3 md:grid-cols-2">
              <ProviderCard
                v-for="booking in activeBookings.slice(0, 4)"
                :key="booking.id"
                :to="`/app/provider/bookings/${booking.id}`"
                :meta="statusMeta('booking', booking.status)"
                :title="booking.requestTitle"
                :subtitle="`${booking.serviceType}, ${booking.buyerCompanyName}`"
                :value="formatMoney(booking.quotationPrice, booking.currency)"
                :note="`Jadwal ${formatDate(booking.schedule)}`"
              />
            </div>
          </div>
        </div>

        <ScheduleCalendar :events="agenda" />
      </div>
    </template>
  </section>
</template>
