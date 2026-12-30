<script setup lang="ts">
/** Riwayat pemasok: kontribusi yang sudah ditutup, hasil mutu, dan rating. */
import { onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import type {
  HistoryContributionItemDto,
  HistoryResponseDto,
  PendingReviewDto,
} from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatNumber, formatPercent } from '../../lib/format'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import ListSkeleton from '../../components/skeleton/ListSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'
import { TONE_CARD } from '../../lib/tone'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import RatingStars from '../../components/rating/RatingStars.vue'
import RatingSummary from '../../components/rating/RatingSummary.vue'
import ReviewQueue from '../../components/rating/ReviewQueue.vue'
import SearchInput from '../../components/ui/SearchInput.vue'

const contributions = ref<HistoryContributionItemDto[]>([])
const pending = ref<PendingReviewDto[]>([])
const status = ref('')
const search = ref('')
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')

// nomor request terakhir, biar respons lama gak nimpa hasil filter baru.
let latest = 0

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
    contributions.value = historyResult.data.contributions ?? []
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

    <!-- tugas rating yang belum dikerjakan. -->
    <ReviewQueue :items="pending" @rated="load" />

    <!-- search & filter status. -->
    <form role="search" class="flex flex-wrap gap-2" @submit.prevent>
      <SearchInput v-model="search" label="Cari judul" placeholder="Cari judul" class="min-w-52 flex-1" />
      <select v-model="status" aria-label="Status" class="field-select !w-auto" @change="load">
        <option value="">Semua status</option>
        <option value="completed">Selesai</option>
        <option value="cancelled">Dibatalkan</option>
      </select>
    </form>

    <ListSkeleton v-if="skeleton" variant="supplier-history" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <EmptyState
      v-else-if="contributions.length === 0"
      title="Belum ada riwayat"
      description="Transaksi yang selesai atau dibatalkan akan tampil di sini."
    />
    <ul v-else class="space-y-3">
      <li
        v-for="item in contributions"
        :key="item.id"
        class="rounded-xl border p-4"
        :class="TONE_CARD[statusMeta('pool', item.poolStatus).tone]"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 class="font-display text-base font-bold">{{ item.title }}</h2>
            <p class="text-sm text-muted-strong">Ditutup {{ formatDate(item.closedAt) }}</p>
          </div>
          <StatusBadge v-bind="statusMeta('pool', item.poolStatus)" />
        </div>

        <p class="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <RouterLink :to="`/app/profile/${item.buyer.userId}`" class="font-semibold hover:text-primary hover:underline">
            {{ item.buyer.name }}
          </RouterLink>
          <RatingSummary :rating="item.buyer.rating" />
        </p>

        <!-- angka mutu per kontribusi. -->
        <dl class="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <div>
            <dt class="text-muted">Terkonfirmasi</dt>
            <dd class="font-semibold tabular-nums">{{ formatNumber(item.committedQuantity) }} kg</dd>
          </div>
          <div>
            <dt class="text-muted">Lolos mutu</dt>
            <dd class="font-semibold tabular-nums">{{ formatNumber(item.passedQuantity) }} kg</dd>
          </div>
          <div>
            <dt class="text-muted">Ditolak</dt>
            <dd class="font-semibold tabular-nums">{{ formatNumber(item.rejectedQuantity) }} kg</dd>
          </div>
          <div>
            <dt class="text-muted">Tingkat lolos</dt>
            <dd class="font-semibold tabular-nums">{{ formatPercent(item.passRate) }}</dd>
          </div>
        </dl>

        <ul v-if="item.batches.length" class="mt-3 divide-y divide-text/10 border-t border-text/10 text-sm">
          <li v-for="batch in item.batches" :key="batch.id" class="flex flex-wrap justify-between gap-2 py-2">
            <RouterLink :to="`/app/supplier/batches/${batch.id}`" class="font-semibold hover:text-primary hover:underline">
              Batch {{ batch.code }}
            </RouterLink>
            <span class="text-muted-strong">
              {{ formatNumber(batch.passedQuantity) }} dari {{ formatNumber(batch.receivedQuantity) }} kg lolos
            </span>
          </li>
        </ul>

        <div class="flex flex-wrap items-center justify-between gap-3 border-t border-text/10 pt-3 text-sm">
          <div class="space-y-1 text-muted-strong">
            <p v-if="item.myRating" class="flex items-center gap-2">
              Nilai Anda <RatingStars :score="item.myRating.score" />
            </p>
            <p v-else-if="item.poolStatus === 'completed'">Belum Anda nilai</p>
            <p v-if="item.receivedRating" class="flex items-center gap-2">
              Nilai dari buyer <RatingStars :score="item.receivedRating.score" />
            </p>
          </div>
          <RouterLink :to="`/app/supplier/contributions/${item.id}`" class="font-semibold text-primary hover:underline">Lihat kontribusi</RouterLink>
        </div>
      </li>
    </ul>
  </section>
</template>
