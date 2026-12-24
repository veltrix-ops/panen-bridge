<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { HistoryBookingItemDto, HistoryResponseDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatDateTime, formatMoney } from '../../lib/format'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import RatingStars from '../../components/rating/RatingStars.vue'
import RatingSummary from '../../components/rating/RatingSummary.vue'

const bookings = ref<HistoryBookingItemDto[]>([])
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
    const historyResult = await apiFetch<{ data: HistoryResponseDto }>(`/history${query}`)
    bookings.value = historyResult.data.bookings ?? []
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
        <h1 class="mt-1 font-display text-2xl font-bold">Riwayat Mitra Layanan</h1>
        <p class="mt-1 max-w-2xl text-sm text-muted-strong">
          Booking layanan tertutup, status laporan, dan rating yang diterima dari Buyer. Provider
          tidak menilai Buyer pada MVP.
        </p>
      </div>
      <DemoTag label="Demo data" />
    </header>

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
      v-else-if="bookings.length === 0"
      title="Belum ada riwayat booking"
      description="Booking yang sudah selesai atau dibatalkan akan tampil di sini."
    />
    <div v-else class="grid gap-4">
      <article
        v-for="booking in bookings"
        :key="booking.id"
        class="rounded-lg border border-border bg-surface p-4 md:p-5"
      >
        <header class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="text-xs font-semibold tracking-wide text-primary uppercase">
              {{ booking.serviceType }}
            </p>
            <h2 class="mt-1 font-display text-lg font-bold">{{ booking.requestTitle }}</h2>
            <p class="mt-1 text-sm text-muted-strong">
              {{ booking.commodity }} · {{ formatDate(booking.schedule) }} · Ditutup
              {{ formatDate(booking.closedAt) }}
            </p>
          </div>
          <StatusBadge v-bind="statusMeta('booking', booking.status)" />
        </header>

        <dl class="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">Nilai layanan</dt>
            <dd class="mt-1 font-semibold">{{ formatMoney(booking.quotationPrice, booking.currency) }}</dd>
          </div>
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">Laporan</dt>
            <dd class="mt-1 font-semibold">{{ booking.reportStatus ?? '-' }}</dd>
            <dd class="text-xs text-muted-strong">{{ formatDateTime(booking.reportSubmittedAt) }}</dd>
          </div>
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">Buyer</dt>
            <dd class="mt-1">
              <RouterLink :to="`/app/profile/${booking.buyerUserId}`" class="font-semibold text-primary hover:underline">
                {{ booking.buyerName }}
              </RouterLink>
            </dd>
            <dd class="mt-1"><RatingSummary :rating="booking.buyerRating" /></dd>
          </div>
          <div class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">Rating diterima</dt>
            <dd v-if="booking.receivedRating" class="mt-1.5 inline-flex items-center gap-2">
              <RatingStars :score="booking.receivedRating.score" />
              <span class="font-semibold">{{ booking.receivedRating.score }}/5</span>
            </dd>
            <dd v-else class="mt-1.5 text-muted-strong">Belum ada rating</dd>
          </div>
        </dl>

        <p v-if="booking.receivedRating?.message" class="mt-3 rounded-md border border-border p-3 text-sm text-muted-strong">
          “{{ booking.receivedRating.message }}”
        </p>

        <RouterLink
          :to="`/app/provider/bookings/${booking.id}`"
          class="mt-4 inline-flex text-sm font-semibold text-primary hover:underline"
        >
          Lihat booking
        </RouterLink>
      </article>
    </div>
  </section>
</template>
