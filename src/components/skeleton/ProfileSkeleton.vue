<script setup lang="ts">
/** Skeleton profil: kartu identitas di kiri; statistik, Tentang, alamat, dan ulasan di kanan. */
import AddressSkeleton from './AddressSkeleton.vue'
import Skeleton from './Skeleton.vue'
import SkeletonText from './SkeletonText.vue'

defineProps<{ address?: boolean }>()
</script>

<template>
  <div class="grid grid-cols-1 items-start gap-4 lg:grid-cols-[19rem_minmax(0,1fr)]" role="status" aria-label="Memuat profil">
    <div class="card overflow-hidden">
      <div class="h-20 bg-primary-soft" />
      <div class="-mt-12 flex flex-col items-center px-5 pb-5">
        <!-- ring putih di luar lingkaran, sama seperti avatar asli -->
        <Skeleton class="size-24 !rounded-full ring-4 ring-surface" />
        <SkeletonText class="mt-3" size="xl" width="w-52" />
        <SkeletonText width="w-20" />
        <SkeletonText width="w-40" />
        <SkeletonText class="mt-2" width="w-32" />
        <Skeleton variant="button" class="mt-4 !w-full" />
      </div>
      <div class="border-t border-border p-5">
        <SkeletonText class="mb-3" size="base" width="w-20" />
        <div class="space-y-3">
          <div v-for="width in ['w-48', 'w-24', 'w-36', 'w-28']" :key="width">
            <SkeletonText width="w-20" />
            <SkeletonText :width="width" />
          </div>
        </div>
      </div>
    </div>

    <div class="min-w-0 space-y-4">
      <div class="card flex flex-wrap gap-x-12 gap-y-3 p-5">
        <div v-for="width in ['w-20', 'w-36']" :key="width">
          <SkeletonText size="title" width="w-6" />
          <SkeletonText :width="width" />
        </div>
      </div>

      <div class="card p-5">
        <SkeletonText class="mb-3" size="base" width="w-20" />
        <div class="grid gap-4 sm:grid-cols-2">
          <div v-for="(width, index) in ['w-48', 'w-24', 'w-24']" :key="index">
            <SkeletonText width="w-24" />
            <SkeletonText :width="width" />
          </div>
        </div>
      </div>

      <div v-if="address" class="space-y-3">
        <div class="flex items-center justify-between gap-2">
          <SkeletonText size="xl" width="w-48" />
          <Skeleton variant="button" />
        </div>
        <AddressSkeleton />
      </div>

      <SkeletonText class="pt-2 !h-9" size="xl" width="w-20" />
      <div class="card flex gap-3 p-4">
        <Skeleton variant="avatar" class="!size-8" />
        <div class="flex-1">
          <SkeletonText width="w-40" />
          <SkeletonText width="w-24" />
          <SkeletonText class="mt-1" width="w-3/4" />
        </div>
      </div>
    </div>
  </div>
</template>
