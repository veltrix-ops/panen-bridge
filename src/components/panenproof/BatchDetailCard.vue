<script setup lang="ts">
/** Kartu detail satu batch PanenProof: supplier, angka mutu, inspeksi, dan foto bukti. */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { SupplyBatchDetailDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { formatDate, formatDateTime, formatNumber, formatPercent } from '../../lib/format'
import AvatarInitials from '../ui/AvatarInitials.vue'
import StatusBadge from '../ui/StatusBadge.vue'
import RatingSummary from '../rating/RatingSummary.vue'

const props = defineProps<{ batch: SupplyBatchDetailDto; hideTitle?: boolean }>()

/* Gabung foto penerimaan dan foto inspeksi jadi satu galeri. */
const photos = computed(() => [
  ...(props.batch.photos ?? []).map((src) => ({ src, label: 'Foto penerimaan batch' })),
  ...(props.batch.inspectionPhotos ?? []).map((src) => ({ src, label: 'Foto hasil inspeksi' })),
])

const snapshotEntries = computed(() => Object.entries(props.batch.standardSnapshot ?? {}))
</script>

<template>
  <article class="card p-4 md:p-5">
    <!-- Header: kode batch, pemasok, status. -->
    <header class="flex flex-wrap items-center justify-between gap-3">
      <div v-if="!hideTitle" class="flex items-center gap-2">
        <h3 class="font-display text-lg font-bold">Batch {{ batch.code }}</h3>
      </div>
      <div class="flex min-w-0 items-center gap-3">
        <AvatarInitials :name="batch.supplierName" />
        <div class="min-w-0 text-sm">
          <p class="text-muted">Pemasok</p>
          <p class="font-semibold">{{ batch.supplierName }}</p>
          <RatingSummary v-if="batch.supplierProfile" :rating="batch.supplierProfile.rating" />
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <StatusBadge
          v-bind="batch.result ? statusMeta('inspectionResult', batch.result) : statusMeta('batch', batch.status)"
        />
        <RouterLink v-if="batch.supplierProfile" :to="`/app/profile/${batch.supplierUserId}`" class="btn btn-soft">
          Lihat profil pemasok
        </RouterLink>
      </div>
    </header>

    <!-- Empat angka utama batch. -->
    <dl class="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4 text-sm lg:grid-cols-4">
      <div>
        <dt class="text-muted">Diterima {{ formatDate(batch.receivedAt) }}</dt>
        <dd class="font-display text-xl font-bold tabular-nums">
          {{ formatNumber(batch.receivedQuantity) }} {{ batch.unit }}
        </dd>
      </div>
      <div>
        <dt class="text-muted">Lolos mutu</dt>
        <dd class="font-display text-xl font-bold text-primary tabular-nums">
          {{ formatNumber(batch.passedQuantity) }} {{ batch.unit }}
        </dd>
      </div>
      <div>
        <dt class="text-muted">Ditolak</dt>
        <dd class="font-display text-xl font-bold tabular-nums" :class="batch.rejectedQuantity ? 'text-danger' : ''">
          {{ formatNumber(batch.rejectedQuantity) }} {{ batch.unit }}
        </dd>
      </div>
      <div>
        <dt class="text-muted">Tingkat lolos</dt>
        <dd class="font-display text-xl font-bold tabular-nums">{{ formatPercent(batch.passRate) }}</dd>
      </div>
    </dl>

    <!-- Info inspeksi terakhir dan pemeriksanya. -->
    <section class="mt-4 border-t border-border pt-4 text-sm">
      <h4 class="font-display text-base font-bold">Hasil pemeriksaan</h4>
      <dl class="mt-3 grid gap-4 sm:grid-cols-3">
        <div>
          <dt class="text-muted">Tanggal inspeksi</dt>
          <dd class="font-semibold">{{ formatDateTime(batch.inspectionDate) }}</dd>
        </div>
        <div>
          <dt class="text-muted">Grade</dt>
          <dd class="font-semibold">{{ batch.grade ?? '-' }}</dd>
        </div>
        <div>
          <dt class="text-muted">Asal / lokasi</dt>
          <dd class="font-semibold">{{ batch.location || batch.supplierLocation || '-' }}</dd>
        </div>
      </dl>

      <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex min-w-0 items-center gap-3">
          <AvatarInitials :name="batch.inspectorName ?? '-'" />
          <div class="min-w-0">
            <p class="text-muted">Pemeriksa</p>
            <p class="font-semibold">{{ batch.inspectorName ?? 'Belum diperiksa' }}</p>
            <p v-if="batch.inspectorCompany && batch.inspectorCompany !== batch.inspectorName" class="text-muted-strong">
              {{ batch.inspectorCompany }}
            </p>
            <RatingSummary v-if="batch.inspectorProfile" :rating="batch.inspectorProfile.rating" />
          </div>
        </div>
        <RouterLink
          v-if="batch.inspectorProfile && batch.inspectorUserId"
          :to="`/app/profile/${batch.inspectorUserId}`"
          class="btn btn-soft"
        >
          Lihat profil pemeriksa
        </RouterLink>
      </div>
    </section>

    <!-- Catatan plus snapshot standar mutu yang berlaku saat diperiksa. -->
    <section class="mt-4 border-t border-border pt-4 text-sm">
      <h4 class="font-display text-base font-bold">Catatan dan standar acuan</h4>
      <p class="mt-2" :class="batch.notes ? '' : 'text-muted'">{{ batch.notes || 'Belum ada catatan inspeksi.' }}</p>
      <dl class="mt-3 grid gap-4 sm:grid-cols-3">
        <div v-for="[key, value] in snapshotEntries" :key="key">
          <dt class="text-muted first-letter:uppercase">{{ key }}</dt>
          <dd class="font-semibold">{{ value }}</dd>
        </div>
        <div v-if="batch.expectedQuantity !== null">
          <dt class="text-muted">Perkiraan</dt>
          <dd class="font-semibold">{{ formatNumber(batch.expectedQuantity) }} {{ batch.unit }}</dd>
        </div>
        <div>
          <dt class="text-muted">Terkonfirmasi</dt>
          <dd class="font-semibold">{{ formatNumber(batch.offerCommittedQuantity) }} {{ batch.unit }}</dd>
        </div>
      </dl>
    </section>

    <!-- Galeri foto bukti. -->
    <div class="mt-4">
      <p class="text-sm font-semibold">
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
          <figcaption class="p-2 text-xs text-muted-strong">{{ photo.label }}</figcaption>
        </figure>
      </div>
      <p v-else class="mt-1 text-sm text-muted">Belum ada foto.</p>
    </div>

    <!-- Riwayat inspeksi cuma muncul kalau pernah dicek ulang. -->
    <details
      v-if="batch.inspections.length > 1"
      class="mt-4 border-t border-border pt-3 text-sm"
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
