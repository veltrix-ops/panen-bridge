<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { ServiceBookingSummaryDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch } from '../../lib/http'
import { formatDate, formatMoney, formatNumber } from '../../lib/format'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

interface DemoSummary {
  summary: {
    request: { title: string }
    totals: {
      committedQuantity: number
      receivedQuantity: number
      passedQuantity: number
    }
  } | null
}

const summary = ref<DemoSummary | null>(null)
const bookings = ref<ServiceBookingSummaryDto[]>([])
const bookingsLoading = ref(true)
const bookingsError = ref('')

onMounted(async () => {
  try {
    const result = await apiFetch<{ data: DemoSummary }>('/demo/summary')
    summary.value = result.data
  } catch {
    summary.value = null
  }
  try {
    const result = await apiFetch<{ data: ServiceBookingSummaryDto[] }>('/bookings')
    bookings.value = result.data
  } catch {
    bookingsError.value = 'Booking layanan gagal dimuat.'
  } finally {
    bookingsLoading.value = false
  }
})
</script>

<template>
  <section class="space-y-5">
    <header class="flex items-start justify-between gap-4">
      <div>
        <p class="text-sm font-semibold text-primary">Ringkasan transaksi</p>
        <h1 class="mt-1 font-display text-2xl font-bold">Dashboard Buyer</h1>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <div v-if="summary?.summary" class="grid gap-3 sm:grid-cols-3">
      <article class="rounded-lg border border-border bg-surface p-4">
        <p class="text-sm text-muted-strong">Committed</p>
        <p class="mt-2 font-display text-2xl font-bold">
          {{ formatNumber(summary.summary.totals.committedQuantity) }} kg
        </p>
      </article>
      <article class="rounded-lg border border-border bg-surface p-4">
        <p class="text-sm text-muted-strong">Received</p>
        <p class="mt-2 font-display text-2xl font-bold">
          {{ formatNumber(summary.summary.totals.receivedQuantity) }} kg
        </p>
      </article>
      <article class="rounded-lg border border-border bg-surface p-4">
        <p class="text-sm text-muted-strong">QC-Passed</p>
        <p class="mt-2 font-display text-2xl font-bold">
          {{ formatNumber(summary.summary.totals.passedQuantity) }} kg
        </p>
      </article>
    </div>

    <div class="flex flex-wrap gap-3">
      <RouterLink
        to="/app/buyer/requests"
        class="rounded-md border border-border px-4 py-2.5 text-sm font-semibold"
      >
        Permintaan saya
      </RouterLink>
      <RouterLink
        to="/app/buyer/requests/create"
        class="rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary"
      >
        Buat RFQ
      </RouterLink>
      <RouterLink
        to="/app/buyer/partners"
        class="rounded-md border border-border px-4 py-2.5 text-sm font-semibold"
      >
        Mitra layanan
      </RouterLink>
      <RouterLink
        to="/app/buyer/bookings"
        class="rounded-md border border-border px-4 py-2.5 text-sm font-semibold"
      >
        Booking layanan
      </RouterLink>
    </div>

    <div class="rounded-lg border border-border bg-surface p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="font-display font-bold">Booking layanan terbaru</h2>
          <p class="mt-1 text-sm text-muted-strong">
            Booking dari Service Provider yang quotation-nya Anda terima. Biaya layanan terpisah
            dari harga hasil panen.
          </p>
        </div>
        <RouterLink to="/app/buyer/bookings" class="text-sm font-semibold text-primary">
          Semua booking
        </RouterLink>
      </div>
      <p
        v-if="bookingsLoading"
        class="mt-3 rounded-md border border-border p-4 text-sm text-muted-strong"
      >
        Memuat booking...
      </p>
      <p
        v-else-if="bookingsError"
        class="mt-3 rounded-md border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
      >
        {{ bookingsError }}
      </p>
      <EmptyState
        v-else-if="bookings.length === 0"
        class="mt-3"
        title="Belum ada booking"
        description="Pilih mitra layanan lalu terima quotation untuk membuat booking."
      >
        <RouterLink
          to="/app/buyer/partners"
          class="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
        >
          Cari mitra layanan
        </RouterLink>
      </EmptyState>
      <div v-else class="mt-3 grid gap-2">
        <RouterLink
          v-for="booking in bookings.slice(0, 5)"
          :key="booking.id"
          :to="`/app/buyer/bookings/${booking.id}`"
          class="flex flex-wrap items-start justify-between gap-2 rounded-md border border-border p-3 hover:border-primary"
        >
          <div>
            <p class="text-xs font-semibold tracking-wide text-primary uppercase">
              {{ booking.serviceType }}
            </p>
            <p class="mt-1 font-semibold">{{ booking.providerName }}</p>
            <p class="mt-1 text-sm text-muted-strong">
              {{ booking.requestTitle }} · Jadwal {{ formatDate(booking.schedule) }} ·
              {{ formatMoney(booking.quotationPrice, booking.currency) }}
            </p>
          </div>
          <StatusBadge v-bind="statusMeta('booking', booking.status)" />
        </RouterLink>
      </div>
    </div>
  </section>
</template>
