<script setup lang="ts">
/** Dashboard pemasok: statistik, to-do, peluang, agenda, kontribusi terbaru. */
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { PendingReviewDto, SupplyBatchDetailDto } from '../../../shared/dto'
import { apiFetch, ApiError } from '../../lib/http'
import { formatAge, formatDate, formatNumber } from '../../lib/format'
import { daysUntil } from '../../lib/deadline'
import { contributionStatus, hasPendingChange, type MyContribution } from '../../lib/contribution'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import DashboardSkeleton from '../../components/skeleton/DashboardSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import ScheduleCalendar from '../../components/ui/ScheduleCalendar.vue'
import { scheduleEvents } from '../../lib/schedule'

interface OpenRequest {
  id: string
  title: string
  targetQuantity: number
  minRequestQuantity: number | null
  deadline: string
  createdAt: string
  regencyName: string | null
  provinceName: string | null
}

const requests = ref<OpenRequest[]>([])
const offers = ref<MyContribution[]>([])
const batches = ref<SupplyBatchDetailDto[]>([])
const reviews = ref<PendingReviewDto[]>([])
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')

// status kontribusi yang masih berjalan.
const LIVE = ['submitted', 'pending_approval', 'accepted', 'committed', 'harvesting', 'ready_for_pickup', 'partially_received']
const active = computed(() => offers.value.filter((row) => LIVE.includes(row.status)))
const committed = computed(() => offers.value.reduce((total, row) => total + row.committedQuantity, 0))
/** Permintaan yang belum Anda beri kontribusi, tenggat terdekat dulu. */
const opportunities = computed(() => {
  const offered = new Set(offers.value.map((row) => row.requestId))
  return requests.value
    .filter((row) => !offered.has(row.id))
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
})

// event kalender: tenggat request + jadwal pasokan.
const agenda = computed(() =>
  scheduleEvents([
    ...opportunities.value.map((row) => ({
      date: row.deadline,
      kind: 'deadline' as const,
      title: row.title,
      to: `/app/supplier/requests/${row.id}`,
    })),
    ...active.value.flatMap((row) => {
      const to = `/app/supplier/contributions/${row.id}`
      return [
        { date: row.deadline, kind: 'deadline' as const, title: row.title, to },
        { date: row.availabilityDate, kind: 'supply' as const, title: row.title, to },
      ]
    }),
  ]),
)

// kartu angka di atas.
const stats = computed(() => [
  { label: 'Permintaan terbuka', value: formatNumber(opportunities.value.length), to: '/app/supplier/requests' },
  { label: 'Kontribusi aktif', value: formatNumber(active.value.length), to: '/app/supplier/contributions' },
  { label: 'Kg terkonfirmasi', value: formatNumber(committed.value), to: '/app/supplier/contributions' },
  { label: 'Batch', value: formatNumber(batches.value.length), to: '/app/supplier/batches' },
])

/** Merah: harus Anda kerjakan. Kuning: perlu dipantau. */
const todos = computed(() => [
  ...offers.value
    .filter((row) => row.status === 'accepted')
    .map((row) => ({
      id: row.id,
      title: 'Konfirmasi komitmen',
      body: row.title,
      to: `/app/supplier/contributions/${row.id}`,
      urgent: true,
    })),
  ...(reviews.value.length
    ? [{
        id: 'reviews',
        title: `${reviews.value.length} riwayat perlu diulas`,
        body: reviews.value[0]!.title,
        to: '/app/supplier/history',
        urgent: false,
      }]
    : []),
  ...offers.value.filter(hasPendingChange).map((row) => ({
    id: `change-${row.id}`,
    title: 'Perubahan menunggu buyer',
    body: row.title,
    to: `/app/supplier/contributions/${row.id}`,
    urgent: false,
  })),
])

// empat API ditembak paralel.
async function load() {
  loading.value = true
  error.value = ''
  try {
    const [requestResult, offerResult, batchResult, reviewResult] = await Promise.all([
      apiFetch<{ data: OpenRequest[] }>('/pools/requests'),
      apiFetch<{ data: MyContribution[] }>('/offers/my'),
      apiFetch<{ data: SupplyBatchDetailDto[] }>('/batches/my'),
      apiFetch<{ data: PendingReviewDto[] }>('/reviews/pending'),
    ])
    requests.value = requestResult.data
    offers.value = offerResult.data
    batches.value = batchResult.data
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
        <RouterLink to="/app/supplier/requests" class="btn btn-primary">Cari permintaan</RouterLink>
      </template>
    </PageHeader>

    <DashboardSkeleton v-if="skeleton" variant="supplier" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <template v-else>
      <!-- kartu statistik. -->
      <ul class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <li v-for="stat in stats" :key="stat.label">
          <RouterLink :to="stat.to" class="card block p-4 transition-colors hover:border-primary active:bg-surface-muted">
            <span class="block font-display text-3xl font-bold text-primary tabular-nums">{{ stat.value }}</span>
            <span class="text-sm text-muted-strong">{{ stat.label }}</span>
          </RouterLink>
        </li>
      </ul>

      <!-- antrian tindakan, merah = urgent. -->
      <div v-if="todos.length" class="space-y-2">
        <h2 class="font-display text-lg font-bold">Perlu tindakan Anda</h2>
        <ul class="grid gap-3 md:grid-cols-2">
          <li v-for="todo in todos" :key="todo.id">
            <RouterLink
              :to="todo.to"
              class="block rounded-xl border border-l-4 px-4 py-3 text-sm"
              :class="
                todo.urgent
                  ? 'border-danger/30 border-l-danger bg-danger-soft/50 hover:bg-danger-soft'
                  : 'border-warning/40 border-l-warning bg-warning-soft/50 hover:bg-warning-soft'
              "
            >
              <span class="block font-semibold" :class="todo.urgent ? 'text-danger' : 'text-harvest'">
                {{ todo.title }}
              </span>
              <span class="block truncate text-muted-strong">{{ todo.body }}</span>
            </RouterLink>
          </li>
        </ul>
      </div>

      <!-- dua kolom: peluang di kiri, kalender & kontribusi di kanan. -->
      <div class="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div class="min-w-0 space-y-3">
          <h2 class="font-display text-lg font-bold">Peluang untuk Anda</h2>
          <EmptyState v-if="!opportunities.length" title="Belum ada permintaan baru" />
          <ul v-else class="space-y-3">
            <li v-for="row in opportunities.slice(0, 4)" :key="row.id">
              <RouterLink
                :to="`/app/supplier/requests/${row.id}`"
                class="block rounded-xl border p-4 transition-colors hover:border-primary"
                :class="daysUntil(row.deadline) <= 7 ? 'border-danger/30 bg-danger-soft/30' : 'border-border bg-surface'"
              >
                <div class="flex items-start justify-between gap-3">
                  <h3 class="min-w-0 font-display text-base font-bold">{{ row.title }}</h3>
                  <StatusBadge v-if="daysUntil(row.deadline) <= 7" tone="danger" label="Segera ditutup" />
                </div>
                <p class="mt-1 text-sm text-muted-strong">
                  <span class="font-semibold text-text">{{ formatNumber(row.targetQuantity) }} kg</span>,
                  tenggat {{ formatDate(row.deadline) }}
                </p>
                <p class="text-xs text-muted">Dipublikasikan {{ formatAge(row.createdAt) }}</p>
                <p class="text-sm text-muted">
                  {{ [row.regencyName, row.provinceName].filter(Boolean).join(', ') }}
                </p>
              </RouterLink>
            </li>
          </ul>
        </div>

        <div class="space-y-3">
          <ScheduleCalendar :events="agenda" />
          <h2 class="pt-1 font-display text-lg font-bold">Kontribusi terbaru</h2>
          <EmptyState v-if="!offers.length" title="Belum ada kontribusi" />
          <ul v-else class="card divide-y divide-border overflow-hidden text-sm">
            <li v-for="row in offers.slice(0, 5)" :key="row.id">
              <RouterLink
                :to="`/app/supplier/contributions/${row.id}`"
                class="block px-4 py-3 hover:bg-surface-muted active:bg-border"
              >
                <span class="block truncate font-semibold">{{ row.title }}</span>
                <span class="mt-1 flex items-center justify-between gap-2">
                  <span class="text-muted tabular-nums">{{ formatNumber(row.offeredQuantity) }} kg</span>
                  <StatusBadge v-bind="contributionStatus(row)" />
                </span>
              </RouterLink>
            </li>
          </ul>
        </div>
      </div>
    </template>
  </section>
</template>
