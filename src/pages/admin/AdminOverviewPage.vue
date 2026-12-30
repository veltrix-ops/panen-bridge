<script setup lang="ts">
/* Dashboard admin read-only: statistik, permintaan, pengguna, dan booking. */
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  CalendarCheck2,
  FileText,
  Inbox,
  ShieldCheck,
} from '@lucide/vue'
import type { AdminOverviewDto } from '../../../shared/dto'
import { ROLE_LABELS } from '../../../shared/roles'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatNumber } from '../../lib/format'
import AppAlert from '../../components/ui/AppAlert.vue'
import AppTabs from '../../components/ui/AppTabs.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import SectionCard from '../../components/ui/SectionCard.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

type AdminTab = 'overview' | 'requests' | 'users' | 'bookings'
const ADMIN_TABS: AdminTab[] = ['overview', 'requests', 'users', 'bookings']

const route = useRoute()
const router = useRouter()
const summary = ref<AdminOverviewDto | null>(null)
const loading = ref(true)
const error = ref('')
const tab = ref<AdminTab>('overview')

/* tab disimpan di query URL biar bisa di-refresh/share */
function applyTab(next: AdminTab) {
  tab.value = next
  const query = { ...route.query }
  if (next === 'overview') delete query.tab
  else query.tab = next
  void router.replace({ query })
}

/* tab dari URL divalidasi dulu, ngaco balik ke overview */
function initialTab(): AdminTab {
  const value = route.query.tab
  return typeof value === 'string' && (ADMIN_TABS as string[]).includes(value)
    ? (value as AdminTab)
    : 'overview'
}

/* total user dari hitungan per role */
const totalUsers = computed(() => {
  const counts = summary.value?.counts.usersByRole ?? {}
  return Object.values(counts).reduce((total, value) => total + value, 0)
})
/* empat angka utama */
const cards = computed(() => {
  const counts = summary.value?.counts
  if (!counts) return []
  return [
    { label: 'Pengguna demo', value: totalUsers.value },
    { label: 'RFQ', value: counts.requests },
    { label: 'PanenPool', value: counts.pools },
    { label: 'Penawaran supplier', value: counts.offers },
  ]
})
/* angka detail tambahan */
const details = computed(() => {
  const counts = summary.value?.counts
  if (!counts) return []
  return [
    { label: 'Service Provider', value: counts.providers },
    { label: 'Layanan aktif', value: counts.offerings },
    { label: 'Penugasan layanan', value: counts.requestServiceAssignments },
    { label: 'Service request', value: counts.serviceRequests },
    { label: 'Quotation layanan', value: counts.quotations },
    { label: 'Booking layanan', value: counts.bookings },
    { label: 'Batch pasokan', value: counts.batches },
    { label: 'Inspeksi mutu', value: counts.inspections },
    { label: 'Group Chat', value: counts.groupChats },
    { label: 'Rating', value: counts.ratings },
    { label: 'Pool tertutup', value: counts.closedPools },
    { label: 'Booking tertutup', value: counts.closedBookings },
  ]
})
/* tile "perlu perhatian", klik lompat ke tab terkait */
const attentionTiles = computed(() => {
  const attention = summary.value?.attention
  if (!attention) return []
  return [
    {
      label: 'Penawaran menunggu keputusan',
      value: attention.pendingOffers,
      hint: 'Offer supplier berstatus terbuka',
      icon: Inbox,
      tone: attention.pendingOffers > 0 ? ('warning' as const) : ('neutral' as const),
      tab: 'requests',
    },
    {
      label: 'Quotation menunggu Buyer',
      value: attention.waitingQuotations,
      hint: 'Quotation layanan berstatus diajukan',
      icon: FileText,
      tone: attention.waitingQuotations > 0 ? ('warning' as const) : ('neutral' as const),
      tab: 'bookings',
    },
    {
      label: 'Booking aktif',
      value: attention.activeBookings,
      hint: 'Terjadwal, berjalan, atau perlu laporan',
      icon: CalendarCheck2,
      tone: 'neutral' as const,
      tab: 'bookings',
    },
    {
      label: 'Provider perlu verifikasi',
      value: attention.pendingProviders,
      hint: 'Status unverified atau pending',
      icon: ShieldCheck,
      tone: attention.pendingProviders > 0 ? ('warning' as const) : ('neutral' as const),
      tab: 'users',
    },
  ]
})
/* definisi tab + badge jumlah */
const tabs = computed(() => [
  { id: 'overview', label: 'Ringkasan' },
  {
    id: 'requests',
    label: 'Permintaan',
    count: summary.value?.recentRequests.length ?? 0,
    tone: (summary.value?.attention.pendingOffers ?? 0) > 0 ? ('warning' as const) : undefined,
  },
  { id: 'users', label: 'Pengguna & perusahaan', count: summary.value?.users.length ?? 0 },
  { id: 'bookings', label: 'Booking', count: summary.value?.recentBookings.length ?? 0 },
])

/* AppTabs kirim string, dipersempit ke AdminTab */
function onTabChange(value: string) {
  if (value === 'overview' || value === 'requests' || value === 'users' || value === 'bookings') {
    applyTab(value)
  }
}

function openTileTab(value: string) {
  onTabChange(value)
}

/* data cukup di-fetch sekali, pindah tab tidak reload */
onMounted(async () => {
  tab.value = initialTab()
  try {
    const result = await apiFetch<{ data: AdminOverviewDto }>('/admin/overview')
    summary.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Ringkasan admin gagal dimuat.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="space-y-5">
    <PageHeader
      title="Ringkasan admin"
      description="Monitoring pengguna, perusahaan, permintaan, layanan, dan transaksi lintas peran."
    >
      <template #actions>
        <RouterLink
          to="/"
          class="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
        >
          Kembali ke beranda
        </RouterLink>
      </template>
    </PageHeader>

    <AppAlert
      tone="warning"
      title="Catatan cakupan MVP"
    >
      Moderasi, verifikasi akun, dan notifikasi tetap berada pada prioritas P1 dan belum diaktifkan.
      Halaman ini menyediakan monitoring operasional dari data yang ada.
    </AppAlert>

    <p v-if="loading" class="app-panel p-5 text-sm text-muted-strong">Memuat ringkasan...</p>
    <AppAlert v-else-if="error" tone="danger" title="Ringkasan tidak dapat dimuat">{{ error }}</AppAlert>
    <EmptyState
      v-else-if="!summary"
      title="Ringkasan belum tersedia"
      description="Data demo belum dapat dimuat."
    />

    <template v-else>
      <!-- kartu statistik utama -->
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article
          v-for="card in cards"
          :key="card.label"
          class="rounded-xl border border-border bg-surface p-4"
        >
          <p class="text-sm font-medium text-muted-strong">{{ card.label }}</p>
          <p class="mt-2 font-display text-2xl font-bold tabular-nums">
            {{ formatNumber(card.value) }}
          </p>
        </article>
      </div>

      <!-- tile perhatian operasional -->
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <button
          v-for="tile in attentionTiles"
          :key="tile.label"
          type="button"
          class="rounded-xl border border-border bg-surface p-4 text-left transition-colors hover:border-primary"
          @click="openTileTab(tile.tab)"
        >
          <span class="flex items-start justify-between gap-2">
            <span class="text-sm font-medium text-muted-strong">{{ tile.label }}</span>
            <span
              class="flex size-8 shrink-0 items-center justify-center rounded-lg"
              :class="
                tile.tone === 'warning'
                  ? 'bg-harvest-soft text-harvest'
                  : 'bg-surface-muted text-muted-strong'
              "
            >
              <component :is="tile.icon" class="size-4" aria-hidden="true" />
            </span>
          </span>
          <span
            class="mt-2 block font-display text-2xl font-bold tabular-nums"
            :class="tile.tone === 'warning' ? 'text-harvest' : 'text-text'"
          >
            {{ tile.value }}
          </span>
          <span class="mt-1 block text-xs text-muted-strong">{{ tile.hint }}</span>
        </button>
      </div>

      <AppTabs
        :model-value="tab"
        :tabs="tabs"
        label="Bagian monitoring admin"
        id-base="admin-overview"
        @update:model-value="onTabChange"
      />

      <!-- tab Ringkasan -->
      <div
        v-if="tab === 'overview'"
        id="admin-overview-panel-overview"
        role="tabpanel"
        aria-labelledby="admin-overview-tab-overview"
        class="space-y-4"
      >
        <SectionCard title="Aktivitas data demo">
          <dl class="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div
              v-for="item in details"
              :key="item.label"
              class="rounded-lg border border-border p-3"
            >
              <dt class="text-xs text-muted-strong">{{ item.label }}</dt>
              <dd class="mt-1 font-semibold tabular-nums">{{ formatNumber(item.value) }}</dd>
            </div>
          </dl>
        </SectionCard>

        <SectionCard
          title="Permintaan terbaru"
          description="Pantau aktivitas RFQ yang masuk."
          padding="none"
        >
          <template #actions>
            <button
              type="button"
              class="text-sm font-semibold text-primary hover:underline"
              @click="applyTab('requests')"
            >
              Semua permintaan
            </button>
          </template>
          <EmptyState
            v-if="summary.recentRequests.length === 0"
            class="m-4"
            title="Belum ada permintaan"
            description="RFQ buyer akan muncul di sini."
          />
          <ul v-else class="divide-y divide-border">
            <li
              v-for="request in summary.recentRequests.slice(0, 5)"
              :key="request.id"
              class="flex flex-wrap items-start justify-between gap-3 p-4"
            >
              <div class="min-w-0">
                <p class="font-semibold">{{ request.title }}</p>
                <p class="mt-1 text-sm text-muted-strong">
                  {{ request.buyerCompanyName }} · tenggat
                  {{ formatDate(request.deadline) }}
                </p>
              </div>
              <div class="flex shrink-0 flex-col items-end gap-1">
                <StatusBadge v-bind="statusMeta('rfq', request.status)" />
                <span v-if="request.pendingOfferCount > 0" class="text-xs font-semibold text-harvest">
                  {{ request.pendingOfferCount }} penawaran menunggu
                </span>
              </div>
            </li>
          </ul>
        </SectionCard>
      </div>

      <!-- tab Permintaan -->
      <div
        v-else-if="tab === 'requests'"
        id="admin-overview-panel-requests"
        role="tabpanel"
        aria-labelledby="admin-overview-tab-requests"
      >
        <SectionCard
          title="Monitoring permintaan"
          description="RFQ terbaru beserta status pool dan penawaran supplier."
          padding="none"
        >
          <EmptyState
            v-if="summary.recentRequests.length === 0"
            class="m-4"
            title="Belum ada permintaan"
            description="RFQ buyer akan muncul di sini."
          />
          <div v-else class="overflow-x-auto">
            <table class="w-full min-w-[720px] text-left text-sm">
              <thead class="border-b border-border bg-surface-muted text-xs text-muted-strong">
                <tr>
                  <th scope="col" class="px-4 py-2.5 font-semibold">Permintaan</th>
                  <th scope="col" class="px-4 py-2.5 font-semibold">Buyer</th>
                  <th scope="col" class="px-4 py-2.5 font-semibold">Status RFQ</th>
                  <th scope="col" class="px-4 py-2.5 font-semibold">Pool</th>
                  <th scope="col" class="px-4 py-2.5 font-semibold">Penawaran</th>
                  <th scope="col" class="px-4 py-2.5 font-semibold">tenggat</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                <tr v-for="request in summary.recentRequests" :key="request.id">
                  <td class="px-4 py-3">
                    <p class="font-semibold">{{ request.title }}</p>
                  </td>
                  <td class="px-4 py-3 text-muted-strong">{{ request.buyerCompanyName }}</td>
                  <td class="px-4 py-3">
                    <StatusBadge v-bind="statusMeta('rfq', request.status)" />
                  </td>
                  <td class="px-4 py-3">
                    <StatusBadge
                      v-if="request.poolStatus"
                      v-bind="statusMeta('pool', request.poolStatus)"
                    />
                    <span v-else class="text-muted-strong">-</span>
                  </td>
                  <td class="px-4 py-3">
                    {{ request.offerCount }}
                    <span
                      v-if="request.pendingOfferCount > 0"
                      class="ml-1 text-xs font-semibold text-harvest"
                    >
                      ({{ request.pendingOfferCount }} menunggu)
                    </span>
                  </td>
                  <td class="px-4 py-3 text-muted-strong">{{ formatDate(request.deadline) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>

      <!-- tab Pengguna -->
      <div
        v-else-if="tab === 'users'"
        id="admin-overview-panel-users"
        role="tabpanel"
        aria-labelledby="admin-overview-tab-users"
      >
        <SectionCard
          title="Pengguna & perusahaan"
          description="Status akun dan verifikasi profil per peran."
          padding="none"
        >
          <div class="overflow-x-auto">
            <table class="w-full min-w-[720px] text-left text-sm">
              <thead class="border-b border-border bg-surface-muted text-xs text-muted-strong">
                <tr>
                  <th scope="col" class="px-4 py-2.5 font-semibold">Nama</th>
                  <th scope="col" class="px-4 py-2.5 font-semibold">Peran</th>
                  <th scope="col" class="px-4 py-2.5 font-semibold">Perusahaan / aktor</th>
                  <th scope="col" class="px-4 py-2.5 font-semibold">Akun</th>
                  <th scope="col" class="px-4 py-2.5 font-semibold">Verifikasi</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                <tr v-for="user in summary.users" :key="user.id">
                  <td class="px-4 py-3">
                    <p class="font-semibold">{{ user.name }}</p>
                    <p class="mt-0.5 text-xs text-muted-strong">{{ user.email }}</p>
                  </td>
                  <td class="px-4 py-3 text-muted-strong">{{ ROLE_LABELS[user.role] }}</td>
                  <td class="px-4 py-3 text-muted-strong">{{ user.companyName || '-' }}</td>
                  <td class="px-4 py-3">
                    <span
                      class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      :class="
                        user.accountStatus === 'active'
                          ? 'bg-primary-soft text-primary'
                          : 'bg-danger-soft text-danger'
                      "
                    >
                      {{ user.accountStatus === 'active' ? 'Aktif' : 'Ditangguhkan' }}
                    </span>
                  </td>
                  <td class="px-4 py-3">
                    <StatusBadge
                      v-if="user.verificationStatus"
                      v-bind="statusMeta('verification', user.verificationStatus)"
                    />
                    <span v-else class="text-muted-strong">-</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>

      <!-- tab Booking -->
      <div
        v-else
        id="admin-overview-panel-bookings"
        role="tabpanel"
        aria-labelledby="admin-overview-tab-bookings"
      >
        <SectionCard
          title="Monitoring booking layanan"
          description="Booking terbaru lintas buyer dan provider."
          padding="none"
        >
          <EmptyState
            v-if="summary.recentBookings.length === 0"
            class="m-4"
            title="Belum ada booking"
            description="Booking layanan akan muncul setelah quotation diterima Buyer."
          />
          <ul v-else class="divide-y divide-border">
            <li
              v-for="booking in summary.recentBookings"
              :key="booking.id"
              class="flex flex-wrap items-start justify-between gap-3 p-4"
            >
              <div class="min-w-0">
                <p class="font-semibold">{{ booking.serviceType }} · {{ booking.requestTitle }}</p>
                <p class="mt-1 text-sm text-muted-strong">
                  Buyer {{ booking.buyerCompanyName }} · Provider {{ booking.providerName }} ·
                  jadwal {{ formatDate(booking.schedule) }}
                </p>
              </div>
              <StatusBadge v-bind="statusMeta('booking', booking.status)" />
            </li>
          </ul>
        </SectionCard>
      </div>
    </template>
  </section>
</template>
