<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { SupplyBatchDetailDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { formatDate, formatDateTime, formatNumber, formatPercent } from '../../lib/format'
import DemoTag from '../ui/DemoTag.vue'
import StatusBadge from '../ui/StatusBadge.vue'
import RatingSummary from '../rating/RatingSummary.vue'

const props = defineProps<{ batch: SupplyBatchDetailDto }>()

const photos = computed(() => [
  ...(props.batch.photos ?? []).map((src) => ({ src, label: 'Foto penerimaan batch' })),
  ...(props.batch.inspectionPhotos ?? []).map((src) => ({ src, label: 'Foto hasil inspeksi' })),
])

const snapshotEntries = computed(() => Object.entries(props.batch.standardSnapshot ?? {}))
</script>

<template>
  <article class="rounded-lg border border-border bg-surface p-4 md:p-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <h3 class="font-display text-lg font-bold">Batch {{ batch.code }}</h3>
          <StatusBadge v-bind="statusMeta('batch', batch.status)" />
          <StatusBadge
            v-if="batch.result"
            v-bind="statusMeta('inspectionResult', batch.result)"
          />
        </div>
        <p class="mt-1 text-sm text-muted-strong">
          Supplier: <span class="font-semibold text-text">{{ batch.supplierName }}</span>
        </p>
        <div v-if="batch.supplierProfile" class="mt-1.5 flex flex-wrap items-center gap-2">
          <RatingSummary :rating="batch.supplierProfile.rating" />
          <RouterLink
            :to="`/app/profile/${batch.supplierUserId}`"
            class="text-sm font-semibold text-primary hover:underline"
          >
            Lihat profil
          </RouterLink>
        </div>
        <p class="text-xs text-muted-strong">
          ID batch: <span class="font-mono">{{ batch.id }}</span>
        </p>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <dl class="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
      <div class="rounded-md border border-border p-3">
        <dt class="text-xs text-muted-strong">Asal / lokasi</dt>
        <dd class="mt-1 font-semibold">
          {{ batch.location || batch.supplierLocation || '-' }}
        </dd>
      </div>
      <div class="rounded-md border border-border p-3">
        <dt class="text-xs text-muted-strong">Diterima</dt>
        <dd class="mt-1 font-semibold">
          {{ formatNumber(batch.receivedQuantity) }} {{ batch.unit }}
        </dd>
        <dd class="text-xs text-muted-strong">
          {{ formatDate(batch.receivedAt) }}
        </dd>
      </div>
      <div class="rounded-md border border-border p-3">
        <dt class="text-xs text-muted-strong">Lolos QC</dt>
        <dd class="mt-1 font-semibold text-primary">
          {{ formatNumber(batch.passedQuantity) }} {{ batch.unit }}
        </dd>
      </div>
      <div class="rounded-md border border-border p-3">
        <dt class="text-xs text-muted-strong">Ditolak</dt>
        <dd class="mt-1 font-semibold text-danger">
          {{ formatNumber(batch.rejectedQuantity) }} {{ batch.unit }}
        </dd>
      </div>
    </dl>

    <div class="mt-4 grid gap-3 text-sm md:grid-cols-2">
      <div class="rounded-md border border-border p-3">
        <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">
          Hasil pemeriksaan
        </p>
        <dl class="mt-2 grid gap-1.5">
          <div class="flex justify-between gap-3">
            <dt class="text-muted-strong">Pass rate</dt>
            <dd class="font-semibold">{{ formatPercent(batch.passRate) }}</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="text-muted-strong">Grade</dt>
            <dd class="font-semibold">{{ batch.grade ?? '-' }}</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="text-muted-strong">Tanggal inspeksi</dt>
            <dd class="font-semibold">{{ formatDateTime(batch.inspectionDate) }}</dd>
          </div>
          <div class="flex justify-between gap-3">
        <dt class="text-muted-strong">Inspector / provider</dt>
        <dd class="mt-1 font-semibold">
          {{ batch.inspectorName ?? '-' }}
          <span v-if="batch.inspectorCompany" class="block text-xs font-normal text-muted-strong">
            {{ batch.inspectorCompany }}
          </span>
          <span v-if="batch.inspectorProfile" class="mt-1 flex flex-wrap items-center gap-2">
            <RatingSummary :rating="batch.inspectorProfile.rating" />
            <RouterLink
              v-if="batch.inspectorUserId"
              :to="`/app/profile/${batch.inspectorUserId}`"
              class="text-xs font-semibold text-primary hover:underline"
            >
              Lihat profil
            </RouterLink>
          </span>
        </dd>
          </div>
        </dl>
      </div>

      <div class="rounded-md border border-border p-3">
        <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">
          Catatan & standar acuan
        </p>
        <p class="mt-2 text-sm">{{ batch.notes || 'Belum ada catatan inspeksi.' }}</p>
        <dl v-if="snapshotEntries.length" class="mt-2 grid gap-1 text-xs text-muted-strong">
          <div v-for="[key, value] in snapshotEntries" :key="key" class="flex gap-2">
            <dt class="font-semibold">{{ key }}:</dt>
            <dd>{{ value }}</dd>
          </div>
        </dl>
        <p class="mt-2 text-xs text-muted-strong">
          Expected: {{ batch.expectedQuantity !== null ? `${formatNumber(batch.expectedQuantity)} ${batch.unit}` : '-' }}
          · Offer: {{ batch.offerStatus }} · Komitmen offer:
          {{ formatNumber(batch.offerCommittedQuantity) }} {{ batch.unit }}
        </p>
      </div>
    </div>

    <div class="mt-4">
      <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">
        Foto bukti
      </p>
      <div v-if="photos.length" class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <figure
          v-for="(photo, index) in photos"
          :key="`${photo.src}-${index}`"
          class="overflow-hidden rounded-md border border-border"
        >
          <img
            :src="photo.src"
            :alt="`${photo.label} ${batch.code} ${index + 1}`"
            class="h-28 w-full object-cover"
          />
          <figcaption class="flex items-center justify-between gap-1 p-2 text-xs text-muted-strong">
            <span>{{ photo.label }}</span>
            <DemoTag label="Demo" />
          </figcaption>
        </figure>
      </div>
      <div v-else class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div
          v-for="slot in 2"
          :key="slot"
          class="flex h-28 flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-border bg-bg p-3 text-center text-xs text-muted-strong"
        >
          <span>Placeholder foto bukti {{ slot }}</span>
          <DemoTag label="Demo data" />
        </div>
      </div>
    </div>

    <details
      v-if="batch.inspections.length > 1"
      class="mt-4 rounded-md border border-border p-3 text-sm"
    >
      <summary class="cursor-pointer font-semibold">
        Riwayat inspeksi ({{ batch.inspections.length }})
      </summary>
      <ul class="mt-3 grid gap-2">
        <li
          v-for="inspection in batch.inspections"
          :key="inspection.id"
          class="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2"
        >
          <span>
            {{ formatDateTime(inspection.inspectionDate) }} · {{ inspection.inspectorName }}
            ({{ inspection.inspectorCompany || '-' }})
          </span>
          <span class="flex items-center gap-2">
            <span>{{ inspection.passedQuantity }} lolos / {{ inspection.rejectedQuantity }} ditolak</span>
            <StatusBadge
              v-if="inspection.result"
              v-bind="statusMeta('inspectionResult', inspection.result)"
            />
            <StatusBadge v-bind="statusMeta('inspection', inspection.status)" />
          </span>
        </li>
      </ul>
    </details>
  </article>
</template>
