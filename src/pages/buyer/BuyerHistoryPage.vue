<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type {
  HistoryBookingItemDto,
  HistoryPoolItemDto,
  HistoryResponseDto,
  PendingReviewDto,
} from '../../../shared/dto'
import { ROLE_LABELS } from '../../../shared/roles'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney, formatNumber, formatPercent } from '../../lib/format'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import RatingSummary from '../../components/rating/RatingSummary.vue'
import RatingStars from '../../components/rating/RatingStars.vue'
import ReviewQueue from '../../components/rating/ReviewQueue.vue'
import ProfilePreviewCard from '../../components/profile/ProfilePreviewCard.vue'

const tab = ref<'pools' | 'bookings'>('pools')
const status = ref('')
const search = ref('')
const searchInput = ref('')
const pools = ref<HistoryPoolItemDto[]>([])
const bookings = ref<HistoryBookingItemDto[]>([])
const pending = ref<PendingReviewDto[]>([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const params = new URLSearchParams()
    if (status.value) params.set('status', status.value)
    if (search.value) params.set('q', search.value)
    const query = params.size ? `?${params.toString()}` : ''
    const [historyResult, pendingResult] = await Promise.all([
      apiFetch<{ data: HistoryResponseDto }>(`/history${query}`),
      apiFetch<{ data: PendingReviewDto[] }>('/reviews/pending'),
    ])
    pools.value = historyResult.data.pools ?? []
    bookings.value = historyResult.data.bookings ?? []
    pending.value = pendingResult.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Riwayat gagal dimuat.'
  } finally {
    loading.value = false
  }
}

function applySearch() {
  search.value = searchInput.value.trim()
  load()
}

async function refreshAfterRating() {
  await load()
}

onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-primary">Riwayat transaksi</p>
        <h1 class="mt-1 font-display text-2xl font-bold">Riwayat Pembeli</h1>
        <p class="mt-1 max-w-2xl text-sm text-muted-strong">
          Transaksi tertutup (selesai atau dibatalkan) beserta hasil akhir dan rating opsional.
        </p>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <ReviewQueue :items="pending" @rated="refreshAfterRating" />

    <div class="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-surface p-4">
      <label class="space-y-1 text-sm">
        <span class="block font-semibold">Status</span>
        <select
          v-model="status"
          class="h-11 rounded-md border border-border px-3 text-sm"
          @change="load"
        >
          <option value="">Semua</option>
          <option value="completed">Selesai</option>
          <option value="cancelled">Dibatalkan</option>
        </select>
      </label>
      <form class="flex flex-1 flex-wrap items-end gap-2" @submit.prevent="applySearch">
        <label class="min-w-48 flex-1 space-y-1 text-sm">
          <span class="block font-semibold">Cari judul/komoditas</span>
          <input
            v-model="searchInput"
            type="search"
            placeholder="Cabai merah..."
            class="h-11 w-full rounded-md border border-border px-3 text-sm"
          />
        </label>
        <button
          type="submit"
          class="h-11 rounded-md border border-primary px-4 text-sm font-semibold text-primary"
        >
          Cari
        </button>
      </form>
    </div>

    <div class="flex gap-2 border-b border-border">
      <button
        type="button"
        class="px-4 py-2 text-sm font-semibold"
        :class="tab === 'pools' ? 'border-b-2 border-primary text-primary' : 'text-muted-strong'"
        @click="tab = 'pools'"
      >
        PanenPool ({{ pools.length }})
      </button>
      <button
        type="button"
        class="px-4 py-2 text-sm font-semibold"
        :class="tab === 'bookings' ? 'border-b-2 border-primary text-primary' : 'text-muted-strong'"
        @click="tab = 'bookings'"
      >
        Layanan ({{ bookings.length }})
      </button>
    </div>

    <p v-if="loading" class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong">
      Memuat riwayat...
    </p>
    <p
      v-else-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
    >
      {{ error }}
    </p>
    <template v-else>
      <div v-if="tab === 'pools'" class="grid gap-4">
        <EmptyState
          v-if="pools.length === 0"
          title="Belum ada riwayat PanenPool"
          description="Riwayat muncul setelah transaksi ditutup sebagai selesai atau dibatalkan."
        />
        <article
          v-for="pool in pools"
          :key="pool.id"
          class="rounded-lg border border-border bg-surface p-4 md:p-5"
        >
          <header class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="font-display text-lg font-bold">{{ pool.title }}</h2>
              <p class="mt-1 text-sm text-muted-strong">
                {{ pool.commodity }} · {{ formatNumber(pool.targetQuantity) }} {{ pool.unit }} ·
                Ditutup {{ formatDate(pool.closedAt) }}
              </p>
            </div>
            <StatusBadge v-bind="statusMeta('pool', pool.status)" />
          </header>

          <dl class="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-5">
            <div class="rounded-md border border-border p-3">
              <dt class="text-xs text-muted-strong">Committed</dt>
              <dd class="mt-1 font-semibold">{{ formatNumber(pool.totals.committedQuantity) }} {{ pool.unit }}</dd>
            </div>
            <div class="rounded-md border border-border p-3">
              <dt class="text-xs text-muted-strong">Diterima</dt>
              <dd class="mt-1 font-semibold">{{ formatNumber(pool.totals.receivedQuantity) }} {{ pool.unit }}</dd>
            </div>
            <div class="rounded-md border border-border p-3">
              <dt class="text-xs text-muted-strong">QC lolos</dt>
              <dd class="mt-1 font-semibold text-primary">{{ formatNumber(pool.totals.passedQuantity) }} {{ pool.unit }}</dd>
            </div>
            <div class="rounded-md border border-border p-3">
              <dt class="text-xs text-muted-strong">Ditolak</dt>
              <dd class="mt-1 font-semibold text-danger">{{ formatNumber(pool.totals.rejectedQuantity) }} {{ pool.unit }}</dd>
            </div>
            <div class="rounded-md border border-border p-3">
              <dt class="text-xs text-muted-strong">Pass rate</dt>
              <dd class="mt-1 font-semibold">{{ formatPercent(pool.totals.passRate) }}</dd>
            </div>
          </dl>

          <div v-if="pool.counterparties.length" class="mt-4">
            <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">
              Counterparty
            </p>
            <div class="mt-2 grid gap-3 md:grid-cols-2">
              <div v-for="counterparty in pool.counterparties" :key="`${counterparty.userId}-${counterparty.role}`" class="space-y-2">
                <ProfilePreviewCard
                  :profile="{
                    userId: counterparty.userId,
                    name: counterparty.name,
                    role: counterparty.role,
                    verificationStatus: 'unverified',
                    rating: counterparty.rating,
                    subtitle: ROLE_LABELS[counterparty.role],
                  }"
                  compact
                />
                <div v-if="pool.status === 'completed'" class="flex flex-wrap items-center gap-2 px-1 text-xs">
                  <span v-if="counterparty.myRating" class="inline-flex items-center gap-1 text-primary">
                    <RatingStars :score="counterparty.myRating.score" />
                    Sudah dinilai ({{ counterparty.myRating.score }}/5)
                  </span>
                  <span v-else class="text-muted-strong">Belum dinilai</span>
                </div>
              </div>
            </div>
            <p v-if="pool.status === 'completed'" class="mt-2 text-xs text-muted-strong">
              Progres rating: {{ pool.ratingProgress.ratedCount }}/{{ pool.ratingProgress.counterpartyCount }}
              counterparty dinilai, {{ pool.ratingProgress.pendingCount }} opsional belum dinilai.
            </p>
            <p v-else class="mt-2 text-xs text-muted-strong">
              Transaksi dibatalkan bersifat read-only dan tidak dapat dinilai.
            </p>
          </div>

          <RouterLink
            :to="`/app/buyer/requests/${pool.requestId}`"
            class="mt-4 inline-flex text-sm font-semibold text-primary hover:underline"
          >
            Lihat permintaan
          </RouterLink>
        </article>
      </div>

      <div v-else class="grid gap-4">
        <EmptyState
          v-if="bookings.length === 0"
          title="Belum ada riwayat layanan"
          description="Booking layanan yang selesai atau dibatalkan akan tampil di sini."
        />
        <article
          v-for="booking in bookings"
          :key="booking.id"
          class="rounded-lg border border-border bg-surface p-4 md:p-5"
        >
          <header class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="text-xs font-semibold tracking-wide text-primary uppercase">
                {{ booking.serviceType }}
              </p>
              <h2 class="mt-1 font-display text-lg font-bold">{{ booking.providerName }}</h2>
              <p class="mt-1 text-sm text-muted-strong">
                {{ booking.requestTitle }} · {{ booking.commodity }} · Ditutup
                {{ formatDate(booking.closedAt) }}
              </p>
            </div>
            <StatusBadge v-bind="statusMeta('booking', booking.status)" />
          </header>

          <dl class="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt class="text-xs text-muted-strong">Jadwal</dt>
              <dd class="font-semibold">{{ formatDate(booking.schedule) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-strong">Nilai layanan</dt>
              <dd class="font-semibold">{{ formatMoney(booking.quotationPrice, booking.currency) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-strong">Laporan</dt>
              <dd class="font-semibold">{{ booking.reportStatus ?? '-' }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-strong">Rating Provider</dt>
              <dd><RatingSummary :rating="booking.providerRating" /></dd>
            </div>
          </dl>

          <div class="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <RouterLink
              :to="`/app/profile/${booking.providerUserId}`"
              class="font-semibold text-primary hover:underline"
            >
              Lihat profil provider
            </RouterLink>
            <span v-if="booking.status === 'completed' && booking.myRating" class="inline-flex items-center gap-1 text-primary">
              <RatingStars :score="booking.myRating.score" />
              Rating Anda: {{ booking.myRating.score }}/5
            </span>
            <span v-else-if="booking.status === 'completed'" class="text-muted-strong">
              Belum dinilai (opsional)
            </span>
            <span v-else class="text-muted-strong">Dibatalkan — read-only</span>
          </div>
        </article>
      </div>
    </template>
  </section>
</template>
