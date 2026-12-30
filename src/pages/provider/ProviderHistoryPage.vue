<script setup lang="ts">
/* Riwayat booking mitra layanan yang selesai/dibatalkan, plus rating dari buyer. */
import { onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import type { HistoryBookingItemDto, HistoryResponseDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney } from '../../lib/format'
import { TONE_CARD } from '../../lib/tone'
import ErrorState from '../../components/ui/ErrorState.vue'
import ListSkeleton from '../../components/skeleton/ListSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import RatingStars from '../../components/rating/RatingStars.vue'
import RatingSummary from '../../components/rating/RatingSummary.vue'
import SearchInput from '../../components/ui/SearchInput.vue'

const bookings = ref<HistoryBookingItemDto[]>([])
const status = ref('')
const search = ref('')
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')

/* penanda request terbaru, respons lama yang telat diabaikan */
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
    const historyResult = await apiFetch<{ data: HistoryResponseDto }>(`/history${query}`)
    if (request !== latest) return
    bookings.value = historyResult.data.bookings ?? []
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

    <!-- filter pencarian dan status -->
    <form role="search" class="flex flex-wrap gap-2" @submit.prevent>
      <SearchInput v-model="search" label="Cari judul" placeholder="Cari judul" class="min-w-52 flex-1" />
      <select v-model="status" aria-label="Status" class="field-select !w-auto" @change="load">
        <option value="">Semua status</option>
        <option value="completed">Selesai</option>
        <option value="cancelled">Dibatalkan</option>
      </select>
    </form>

    <ListSkeleton v-if="skeleton" variant="provider-history" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <EmptyState
      v-else-if="bookings.length === 0"
      title="Belum ada riwayat"
      description="Booking yang selesai atau dibatalkan akan tampil di sini."
    />
    <!-- kartu per booking -->
    <div v-else class="grid gap-3 md:grid-cols-2">
      <article
        v-for="booking in bookings"
        :key="booking.id"
        class="rounded-xl border p-4"
        :class="TONE_CARD[statusMeta('booking', booking.status).tone]"
      >
        <div class="flex items-start justify-between gap-3">
          <h2 class="font-display text-base font-bold">
            <RouterLink :to="`/app/provider/bookings/${booking.id}`" class="hover:text-primary hover:underline">
              {{ booking.requestTitle }}
            </RouterLink>
          </h2>
          <StatusBadge v-bind="statusMeta('booking', booking.status)" />
        </div>
        <p class="text-sm text-muted-strong">{{ booking.serviceType }}, {{ formatDate(booking.schedule) }}</p>
        <p class="mt-3 font-display text-lg font-bold tabular-nums">
          {{ formatMoney(booking.quotationPrice, booking.currency) }}
        </p>
        <p class="flex flex-wrap items-center gap-2 text-sm">
          <RouterLink :to="`/app/profile/${booking.buyerUserId}`" class="font-semibold text-primary hover:underline">
            {{ booking.buyerName }}
          </RouterLink>
          <RatingSummary :rating="booking.buyerRating" />
        </p>
        <p v-if="booking.receivedRating" class="mt-2 flex items-center gap-1.5 text-sm text-muted-strong">
          Nilai untuk Anda <RatingStars :score="booking.receivedRating.score" />
        </p>
        <p v-if="booking.receivedRating?.message" class="text-sm text-muted">“{{ booking.receivedRating.message }}”</p>
      </article>
    </div>
  </section>
</template>
