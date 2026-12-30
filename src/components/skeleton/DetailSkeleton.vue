<script setup lang="ts">
/** Skeleton halaman detail: permintaan, kontribusi, penugasan, dan booking. */
import { computed } from 'vue'
import Skeleton from './Skeleton.vue'
import SkeletonText from './SkeletonText.vue'

const props = defineProps<{
  variant: 'request' | 'contribution' | 'supplier-request' | 'assignment' | 'provider-request' | 'booking' | 'provider-booking'
}>()

const isBooking = computed(() => props.variant === 'booking' || props.variant === 'provider-booking')
// jumlah item di daftar "label: nilai" untuk halaman yang isinya cuma satu kartu fakta
const facts = computed(() => (props.variant === 'assignment' ? 3 : 6))
</script>

<template>
  <div class="space-y-4" role="status" aria-label="Memuat detail">
    <!-- header: judul + badge di kiri, tombol aksi di kanan -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-3">
        <SkeletonText size="title" width="w-64" />
        <Skeleton v-if="variant !== 'assignment'" variant="badge" />
      </div>
      <div v-if="variant !== 'contribution' && variant !== 'supplier-request'" class="flex gap-2">
        <Skeleton variant="button" class="!w-32" />
        <Skeleton v-if="variant === 'request' || variant === 'assignment'" variant="button" class="!w-32" />
      </div>
    </div>

    <!-- permintaan buyer: tab, progress, fakta -->
    <template v-if="variant === 'request'">
      <div class="flex gap-6 overflow-hidden px-3 py-[11px] shadow-[inset_0_-1px_0_var(--color-border)]">
        <Skeleton v-for="width in ['w-20', 'w-24', 'w-28', 'w-10']" :key="width" class="h-5 shrink-0" :class="width" />
      </div>
      <div class="card divide-y divide-border">
        <div class="grid gap-4 p-5 sm:grid-cols-3">
          <div v-for="n in 3" :key="n">
            <SkeletonText width="w-40" />
            <Skeleton class="mt-1 h-1.5 w-full !rounded-full" />
          </div>
        </div>
        <div class="grid gap-4 p-5 sm:grid-cols-2">
          <div v-for="n in 6" :key="n">
            <SkeletonText width="w-28" />
            <SkeletonText width="w-48" />
          </div>
        </div>
      </div>
    </template>

    <!-- kontribusi: empat angka besar + baris tautan -->
    <div v-else-if="variant === 'contribution'" class="card divide-y divide-border">
      <div class="grid grid-cols-2 gap-4 p-5 lg:grid-cols-4">
        <div v-for="n in 4" :key="n">
          <SkeletonText width="w-24" />
          <SkeletonText size="xl" width="w-28" />
        </div>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-3 p-5">
        <SkeletonText width="w-64" />
        <Skeleton variant="button" />
      </div>
    </div>

    <!-- permintaan dari sisi pemasok: info di kiri, form kontribusi di kanan -->
    <template v-else-if="variant === 'supplier-request'">
      <SkeletonText class="-mt-2" width="w-44" />
      <div class="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div class="card divide-y divide-border">
          <div class="space-y-4 p-5">
            <SkeletonText width="w-48" />
            <Skeleton class="h-1.5 w-full !rounded-full" />
            <div class="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div v-for="n in 3" :key="n">
                <SkeletonText width="w-28" />
                <SkeletonText size="xl" width="w-24" />
              </div>
            </div>
          </div>
          <div v-for="n in 3" :key="n" class="p-5">
            <SkeletonText size="base" width="w-40" />
            <SkeletonText class="mt-2" width="w-3/4" />
            <SkeletonText width="w-1/2" />
          </div>
        </div>
        <div class="card space-y-3 p-5">
          <SkeletonText size="base" width="w-36" />
          <div v-for="n in 3" :key="n">
            <SkeletonText class="mb-1.5" width="w-28" />
            <Skeleton class="h-11 w-full !rounded-md" />
          </div>
          <SkeletonText width="w-24" />
          <Skeleton class="h-20 w-full !rounded-md" />
          <Skeleton variant="button" class="!w-full" />
        </div>
      </div>
    </template>

    <!-- booking: pihak + harga besar, fakta, lalu laporan -->
    <template v-else-if="isBooking">
      <div class="card divide-y divide-border">
        <div class="flex flex-wrap items-end justify-between gap-3 p-5">
          <div>
            <SkeletonText width="w-44" />
            <SkeletonText width="w-56" />
          </div>
          <SkeletonText size="title" width="w-36" />
        </div>
        <div class="grid gap-4 p-5 sm:grid-cols-2">
          <div v-for="n in 4" :key="n" :class="n > 2 ? 'sm:col-span-2' : ''">
            <SkeletonText width="w-24" />
            <SkeletonText width="w-56" />
          </div>
        </div>
      </div>
      <SkeletonText class="pt-2 !h-9" size="xl" width="w-44" />
      <SkeletonText width="w-56" />
    </template>

    <!-- penugasan / permintaan provider: satu kartu fakta, plus form harga -->
    <template v-else>
      <div class="card grid gap-4 p-5 sm:grid-cols-2">
        <div v-for="n in facts" :key="n">
          <SkeletonText width="w-28" />
          <SkeletonText width="w-48" />
        </div>
      </div>
      <div v-if="variant === 'provider-request'" class="card grid gap-4 p-5 md:grid-cols-3">
        <SkeletonText class="md:col-span-3" size="xl" width="w-56" />
        <div v-for="n in 3" :key="n">
          <SkeletonText class="mb-1.5" width="w-32" />
          <Skeleton class="h-11 w-full !rounded-md" />
        </div>
        <div v-for="n in 2" :key="n" class="md:col-span-3">
          <SkeletonText class="mb-1.5" width="w-40" />
          <Skeleton class="h-20 w-full !rounded-md" />
        </div>
        <div class="flex justify-end md:col-span-3"><Skeleton variant="button" /></div>
      </div>
    </template>
  </div>
</template>
