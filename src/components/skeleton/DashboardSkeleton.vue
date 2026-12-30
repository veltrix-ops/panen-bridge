<script setup lang="ts">
/** Skeleton dashboard per peran: kartu angka, kolom utama, dan sidebar (tindakan, kalender). */
import Skeleton from './Skeleton.vue'
import SkeletonText from './SkeletonText.vue'

defineProps<{ variant: 'buyer' | 'supplier' | 'provider' }>()
</script>

<template>
  <div class="space-y-4" role="status" aria-label="Memuat dashboard">
    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div v-for="n in 4" :key="n" class="card p-4">
        <Skeleton class="h-7 w-10" />
        <SkeletonText class="mt-2" width="w-28" />
      </div>
    </div>

    <div v-if="variant === 'supplier'" class="space-y-2">
      <SkeletonText size="xl" width="w-44" />
      <div class="grid gap-3 md:grid-cols-2">
        <div v-for="n in 2" :key="n" class="card px-4 py-3">
          <SkeletonText width="w-48" />
          <SkeletonText width="w-3/4" />
        </div>
      </div>
    </div>

    <div
      class="grid grid-cols-1 items-start gap-4"
      :class="variant === 'supplier' ? 'lg:grid-cols-[minmax(0,1fr)_22rem]' : 'lg:grid-cols-[minmax(0,1fr)_20rem]'"
    >
      <div class="min-w-0 space-y-4">
        <div v-if="variant === 'buyer'" class="card p-5">
          <SkeletonText class="mb-2" size="base" width="w-52" />
          <SkeletonText width="w-44" />
          <Skeleton class="mt-1 h-1.5 w-full !rounded-full" />
        </div>
        <div class="space-y-3">
          <SkeletonText size="xl" width="w-44" />
          <div v-for="n in 3" :key="n" class="rounded-xl border border-border bg-surface p-4">
            <div class="flex items-start justify-between gap-3">
              <SkeletonText size="base" width="w-52" />
              <Skeleton variant="badge" />
            </div>
            <SkeletonText class="mt-1" width="w-3/5" />
            <template v-if="variant === 'buyer'">
              <SkeletonText class="mt-3" width="w-44" />
              <Skeleton class="mt-1 h-1.5 w-full !rounded-full" />
            </template>
            <SkeletonText v-else width="w-2/5" />
          </div>
        </div>
      </div>

      <div class="space-y-4">
        <div v-if="variant === 'buyer'" class="card overflow-hidden">
          <div class="border-b border-border px-4 py-3"><SkeletonText size="base" width="w-32" /></div>
          <div v-for="n in 3" :key="n" class="px-4 py-3">
            <SkeletonText width="w-40" />
            <SkeletonText width="w-3/4" />
          </div>
        </div>

        <!-- kalender agenda: navigasi bulan, 7 kolom tanggal, lalu daftar agenda -->
        <div class="card overflow-hidden">
          <div class="p-4">
            <div class="flex items-center justify-between">
              <Skeleton class="size-7 !rounded-md" />
              <SkeletonText size="base" width="w-32" />
              <Skeleton class="size-7 !rounded-md" />
            </div>
            <div class="mt-3 grid grid-cols-7 gap-y-1">
              <Skeleton v-for="n in 7" :key="`d${n}`" class="mx-auto mb-1 h-3 w-6" />
              <Skeleton v-for="n in 35" :key="n" class="mx-auto size-9 !rounded-full" />
            </div>
          </div>
          <div class="border-t border-border px-4 py-3">
            <SkeletonText size="xs" width="w-28" />
            <SkeletonText class="mt-2" width="w-3/4" />
            <SkeletonText size="xs" width="w-1/2" />
          </div>
        </div>

        <template v-if="variant === 'supplier'">
          <SkeletonText size="xl" width="w-44" />
          <div class="card divide-y divide-border">
            <div v-for="n in 3" :key="n" class="px-4 py-3">
              <SkeletonText width="w-3/4" />
              <div class="mt-1 flex justify-between"><SkeletonText width="w-16" /><Skeleton variant="badge" /></div>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
