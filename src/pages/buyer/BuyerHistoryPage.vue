<script setup lang="ts">
/* Riwayat buyer: permintaan dan layanan yang sudah ditutup, plus pengingat ulasan. */
import { onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { CircleAlert } from '@lucide/vue'
import type {
  HistoryBookingItemDto,
  HistoryPoolItemDto,
  HistoryResponseDto,
  PendingReviewDto,
} from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney, formatNumber, formatPercent } from '../../lib/format'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import ListSkeleton from '../../components/skeleton/ListSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'
import AppTabs from '../../components/ui/AppTabs.vue'
import SearchInput from '../../components/ui/SearchInput.vue'
import { TONE_CARD } from '../../lib/tone'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import RatingSummary from '../../components/rating/RatingSummary.vue'
import RatingStars from '../../components/rating/RatingStars.vue'

const tab = ref<'pools' | 'bookings'>('pools')
const status = ref('')
const search = ref('')
const pools = ref<HistoryPoolItemDto[]>([])
const bookings = ref<HistoryBookingItemDto[]>([])
const pending = ref<PendingReviewDto[]>([])
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')

/* penanda request terbaru, respons lama yang telat diabaikan */
let latest = 0

/* filter status + kata kunci lewat query string */
async function load() {
  const request = ++latest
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
    if (request !== latest) return
    pools.value = historyResult.data.pools ?? []
    bookings.value = historyResult.data.bookings ?? []
    pending.value = pendingResult.data
  } catch (caught) {
    if (request !== latest) return
    error.value = caught instanceof ApiError ? caught.message : 'Riwayat gagal dimuat.'
  } finally {
    if (request === latest) loading.value = false
  }
}

watch(search, load)
onMounted(load)
</script>

<template>
  <section class="space-y-4">
    <PageHeader title="Riwayat" />

    <!-- banner ulasan yang belum diisi -->
    <RouterLink
      v-if="pending.length"
      to="/app/buyer/history/reviews"
      class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 px-4 py-3 text-sm text-harvest hover:border-warning"
    >
      <span class="flex items-center gap-2 font-semibold">
        <CircleAlert class="size-4 shrink-0" aria-hidden="true" />
        Anda memiliki {{ pending.length }} riwayat yang perlu diulas
      </span>
      <span class="font-semibold underline underline-offset-4">Tinjau ulasan</span>
    </RouterLink>

    <!-- filter pencarian -->
    <form role="search" class="flex flex-wrap gap-2" @submit.prevent>
      <SearchInput v-model="search" label="Cari judul" placeholder="Cari judul" class="min-w-52 flex-1" />
      <select v-model="status" aria-label="Status" class="field-select !w-auto" @change="load">
        <option value="">Semua status</option>
        <option value="completed">Selesai</option>
        <option value="cancelled">Dibatalkan</option>
      </select>
    </form>

    <AppTabs
      :model-value="tab"
      :tabs="[
        { id: 'pools', label: 'Permintaan', count: pools.length },
        { id: 'bookings', label: 'Layanan', count: bookings.length },
      ]"
      label="Jenis riwayat"
      id-base="buyer-history"
      @update:model-value="tab = $event as 'pools' | 'bookings'"
    />

    <ListSkeleton v-if="skeleton" variant="buyer-history" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <div
      v-else
      :id="`buyer-history-panel-${tab}`"
      role="tabpanel"
      :aria-labelledby="`buyer-history-tab-${tab}`"
      class="space-y-3"
    >
      <!-- tab riwayat permintaan/pool -->
      <template v-if="tab === 'pools'">
        <EmptyState
          v-if="pools.length === 0"
          title="Belum ada riwayat"
          description="Transaksi yang selesai atau dibatalkan akan tampil di sini."
        />
        <article
          v-for="pool in pools"
          :key="pool.id"
          class="rounded-xl border p-4"
          :class="TONE_CARD[statusMeta('pool', pool.status).tone]"
        >
          <div class="flex items-start justify-between gap-3">
            <div>
              <h2 class="font-display text-base font-bold">
                <RouterLink :to="`/app/buyer/requests/${pool.requestId}`" class="hover:text-primary hover:underline">
                  {{ pool.title }}
                </RouterLink>
              </h2>
              <p class="text-sm text-muted-strong">Ditutup {{ formatDate(pool.closedAt) }}</p>
            </div>
            <StatusBadge v-bind="statusMeta('pool', pool.status)" />
          </div>

          <dl class="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <div>
              <dt class="text-muted">Lolos mutu</dt>
              <dd class="font-semibold tabular-nums">
                {{ formatNumber(pool.totals.passedQuantity) }} / {{ formatNumber(pool.targetQuantity) }} kg
              </dd>
            </div>
            <div>
              <dt class="text-muted">Ditolak</dt>
              <dd class="font-semibold tabular-nums">{{ formatNumber(pool.totals.rejectedQuantity) }} kg</dd>
            </div>
            <div>
              <dt class="text-muted">Tingkat lolos</dt>
              <dd class="font-semibold tabular-nums">{{ formatPercent(pool.totals.passRate) }}</dd>
            </div>
          </dl>

          <ul v-if="pool.counterparties.length" class="mt-3 divide-y divide-text/10 border-t border-text/10 text-sm">
            <li
              v-for="counterparty in pool.counterparties"
              :key="`${counterparty.userId}-${counterparty.role}`"
              class="flex flex-wrap items-center justify-between gap-2 py-2 last:pb-0"
            >
              <span class="flex flex-wrap items-center gap-2">
                <RouterLink
                  :to="`/app/profile/${counterparty.userId}`"
                  class="font-semibold hover:text-primary hover:underline"
                >
                  {{ counterparty.name }}
                </RouterLink>
                <RatingSummary :rating="counterparty.rating" />
              </span>
              <span v-if="pool.status === 'completed'" class="text-muted-strong">
                {{ counterparty.myRating ? `Nilai Anda ${counterparty.myRating.score}/5` : 'Belum dinilai' }}
              </span>
            </li>
          </ul>
        </article>
      </template>

      <!-- tab riwayat layanan -->
      <template v-else>
        <EmptyState v-if="bookings.length === 0" title="Belum ada riwayat layanan" />
        <article
          v-for="booking in bookings"
          :key="booking.id"
          class="rounded-xl border p-4"
          :class="TONE_CARD[statusMeta('booking', booking.status).tone]"
        >
          <div class="flex items-start justify-between gap-3">
            <div>
              <h2 class="flex flex-wrap items-center gap-2 font-display text-base font-bold">
                <RouterLink :to="`/app/profile/${booking.providerUserId}`" class="hover:text-primary hover:underline">
                  {{ booking.providerName }}
                </RouterLink>
                <RatingSummary :rating="booking.providerRating" />
              </h2>
              <p class="text-sm text-muted-strong">{{ booking.serviceType }}, {{ formatDate(booking.schedule) }}</p>
            </div>
            <StatusBadge v-bind="statusMeta('booking', booking.status)" />
          </div>
          <p class="mt-3 font-display text-lg font-bold tabular-nums">
            {{ formatMoney(booking.quotationPrice, booking.currency) }}
          </p>
          <p class="text-sm text-muted">{{ booking.requestTitle }}</p>
          <p v-if="booking.status === 'completed'" class="mt-1 flex items-center gap-1.5 text-sm text-muted-strong">
            <template v-if="booking.myRating">
              Nilai Anda <RatingStars :score="booking.myRating.score" />
            </template>
            <template v-else>Belum dinilai</template>
          </p>
        </article>
      </template>
    </div>
  </section>
</template>
