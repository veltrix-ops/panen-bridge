<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type {
  HistoryContributionItemDto,
  HistoryResponseDto,
  PendingReviewDto,
} from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatNumber, formatPercent } from '../../lib/format'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import RatingStars from '../../components/rating/RatingStars.vue'
import RatingSummary from '../../components/rating/RatingSummary.vue'
import ReviewQueue from '../../components/rating/ReviewQueue.vue'

const contributions = ref<HistoryContributionItemDto[]>([])
const pending = ref<PendingReviewDto[]>([])
const status = ref('')
const search = ref('')
const searchInput = ref('')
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
    contributions.value = historyResult.data.contributions ?? []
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

onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-primary">Riwayat transaksi</p>
        <h1 class="mt-1 font-display text-2xl font-bold">Riwayat Pemasok</h1>
        <p class="mt-1 max-w-2xl text-sm text-muted-strong">
          Kontribusi pada transaksi tertutup, hasil batch/QC milik Anda, dan rating yang
          diberikan/diterima.
        </p>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <ReviewQueue :items="pending" @rated="load" />

    <div class="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-surface p-4">
      <label class="space-y-1 text-sm">
        <span class="block font-semibold">Status</span>
        <select v-model="status" class="h-11 rounded-md border border-border px-3 text-sm" @change="load">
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

    <p v-if="loading" class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong">
      Memuat riwayat...
    </p>
    <p
      v-else-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
    >
      {{ error }}
    </p>
    <EmptyState
      v-else-if="contributions.length === 0"
      title="Belum ada riwayat kontribusi"
      description="Kontribusi yang transaksinya sudah ditutup akan tampil di sini."
    />
    <div v-else class="grid gap-4">
      <article
        v-for="item in contributions"
        :key="item.id"
        class="rounded-lg border border-border bg-surface p-4 md:p-5"
      >
        <header class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 class="font-display text-lg font-bold">{{ item.title }}</h2>
            <p class="mt-1 text-sm text-muted-strong">
              {{ item.commodity }} · {{ formatNumber(item.committedQuantity) }} {{ item.unit }} ·
              Ditutup {{ formatDate(item.closedAt) }}
            </p>
            <p class="mt-1 text-xs text-muted-strong">
              Buyer:
              <RouterLink :to="`/app/profile/${item.buyer.userId}`" class="font-semibold text-primary hover:underline">
                {{ item.buyer.name }}
              </RouterLink>
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <StatusBadge v-bind="statusMeta('pool', item.poolStatus)" />
            <StatusBadge v-bind="statusMeta('offer', item.offerStatus)" />
          </div>
        </header>

        <div class="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <RatingSummary :rating="item.buyer.rating" />
          <RouterLink :to="`/app/profile/${item.buyer.userId}`" class="font-semibold text-primary hover:underline">
            Lihat profil Buyer
          </RouterLink>
        </div>

        <dl class="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">Committed</dt>
            <dd class="mt-1 font-semibold">{{ formatNumber(item.committedQuantity) }} {{ item.unit }}</dd>
          </div>
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">Diterima</dt>
            <dd class="mt-1 font-semibold">{{ formatNumber(item.receivedQuantity) }} {{ item.unit }}</dd>
          </div>
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">QC lolos / ditolak</dt>
            <dd class="mt-1 font-semibold">
              {{ formatNumber(item.passedQuantity) }} / {{ formatNumber(item.rejectedQuantity) }}
            </dd>
          </div>
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">Pass rate</dt>
            <dd class="mt-1 font-semibold">{{ formatPercent(item.passRate) }}</dd>
          </div>
        </dl>

        <div v-if="item.batches.length" class="mt-3 rounded-md border border-border p-3">
          <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">Batch milik saya</p>
          <ul class="mt-2 grid gap-2 text-sm">
            <li
              v-for="batch in item.batches"
              :key="batch.id"
              class="flex flex-wrap items-center justify-between gap-2"
            >
              <span class="font-semibold">{{ batch.code }}</span>
              <StatusBadge v-bind="statusMeta('batch', batch.status)" />
              <span class="text-muted-strong">
                Diterima {{ formatNumber(batch.receivedQuantity) }} · lolos
                {{ formatNumber(batch.passedQuantity) }} · ditolak
                {{ formatNumber(batch.rejectedQuantity) }}
              </span>
            </li>
          </ul>
        </div>

        <div class="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <div class="rounded-md border border-border p-3">
            <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">
              Rating saya ke Buyer
            </p>
            <p v-if="item.myRating" class="mt-1.5 inline-flex items-center gap-2">
              <RatingStars :score="item.myRating.score" />
              {{ item.myRating.score }}/5
            </p>
            <p v-else-if="item.poolStatus === 'completed'" class="mt-1.5 text-muted-strong">
              Belum dinilai (opsional)
            </p>
            <p v-else class="mt-1.5 text-muted-strong">Dibatalkan — read-only</p>
          </div>
          <div class="rounded-md border border-border p-3">
            <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">
              Rating diterima
            </p>
            <p v-if="item.receivedRating" class="mt-1.5 inline-flex items-center gap-2">
              <RatingStars :score="item.receivedRating.score" />
              {{ item.receivedRating.score }}/5
            </p>
            <p v-else class="mt-1.5 text-muted-strong">Belum ada rating</p>
          </div>
        </div>

        <RouterLink
          :to="`/app/supplier/contributions/${item.id}`"
          class="mt-4 inline-flex text-sm font-semibold text-primary hover:underline"
        >
          Lihat kontribusi
        </RouterLink>
      </article>
    </div>
  </section>
</template>
