<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { DemoSummaryDto } from '../../../shared/dto'
import { apiFetch, ApiError } from '../../lib/http'
import { formatNumber } from '../../lib/format'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'

const summary = ref<DemoSummaryDto | null>(null)
const loading = ref(true)
const error = ref('')

const totalUsers = computed(() => {
  const counts = summary.value?.counts.usersByRole ?? {}
  return Object.values(counts).reduce((total, value) => total + value, 0)
})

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

onMounted(async () => {
  try {
    const result = await apiFetch<{ data: DemoSummaryDto }>('/demo/summary')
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
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-primary">Area pengelolaan</p>
        <h1 class="mt-1 font-display text-2xl font-bold">Ringkasan admin</h1>
        <p class="mt-1 max-w-2xl text-sm text-muted-strong">
          Ringkasan data demo lintas entitas. Admin bukan fokus alur demo utama dan tidak memiliki
          profil publik.
        </p>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <p class="rounded-lg border border-warning-soft bg-warning-soft/50 p-4 text-sm">
      Halaman ringkasan sederhana. Moderasi, verifikasi akun, dan notifikasi tetap berada pada
      prioritas P1 dan belum diaktifkan pada MVP.
    </p>

    <p
      v-if="loading"
      class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong"
    >
      Memuat ringkasan...
    </p>
    <p
      v-else-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
    >
      {{ error }}
    </p>
    <EmptyState
      v-else-if="!summary"
      title="Ringkasan belum tersedia"
      description="Data demo belum dapat dimuat."
    />
    <template v-else>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <article
          v-for="card in cards"
          :key="card.label"
          class="rounded-lg border border-border bg-surface p-4"
        >
          <p class="text-sm text-muted-strong">{{ card.label }}</p>
          <p class="mt-2 font-display text-2xl font-bold">{{ formatNumber(card.value) }}</p>
        </article>
      </div>

      <div class="rounded-lg border border-border bg-surface p-4">
        <h2 class="font-display font-bold">Aktivitas data demo</h2>
        <dl class="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="item in details"
            :key="item.label"
            class="rounded-md border border-border p-3"
          >
            <dt class="text-xs text-muted-strong">{{ item.label }}</dt>
            <dd class="mt-1 font-semibold">{{ formatNumber(item.value) }}</dd>
          </div>
        </dl>
      </div>

      <RouterLink to="/" class="inline-flex text-sm font-semibold text-primary">
        Kembali ke beranda
      </RouterLink>
    </template>
  </section>
</template>
