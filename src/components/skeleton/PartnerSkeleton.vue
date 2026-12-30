<script setup lang="ts">
/** Skeleton halaman PanenPartner: direktori mitra, detail mitra, dan daftar kerjaan provider. */
import Skeleton from './Skeleton.vue'
import SkeletonText from './SkeletonText.vue'

defineProps<{ variant: 'directory' | 'detail' | 'work' }>()
</script>

<template>
  <div role="status" aria-label="Memuat data PanenPartner">
    <!-- kartu direktori: nama, rating, layanan, area, harga -->
    <div v-if="variant === 'directory'" class="grid gap-3 md:grid-cols-2">
      <div v-for="n in 4" :key="n" class="card flex flex-col p-4">
        <SkeletonText size="base" width="w-48" />
        <SkeletonText class="mt-1" width="w-32" />
        <SkeletonText class="mt-3" width="w-3/5" />
        <SkeletonText width="w-2/5" />
        <SkeletonText class="mt-3" size="base" width="w-36" />
      </div>
    </div>

    <!-- detail mitra: avatar + nama, lalu layanan di kiri dan form di kanan -->
    <div v-else-if="variant === 'detail'" class="space-y-4">
      <div class="flex items-center gap-4">
        <Skeleton variant="avatar" />
        <div class="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-3">
            <SkeletonText size="title" width="w-56" />
            <SkeletonText width="w-28" />
          </div>
          <Skeleton variant="button" class="!w-28" />
        </div>
      </div>
      <SkeletonText width="w-[28rem]" />
      <div class="grid items-start gap-4 lg:grid-cols-[1fr_22rem]">
        <div class="space-y-3">
          <div v-for="n in 2" :key="n" class="rounded-xl border border-border bg-surface p-4">
            <div class="flex justify-between gap-2">
              <div>
                <SkeletonText size="base" width="w-44" />
                <SkeletonText width="w-28" />
              </div>
              <SkeletonText size="base" width="w-24" />
            </div>
            <SkeletonText class="mt-2" width="w-4/5" />
            <SkeletonText class="mt-2" width="w-3/5" />
            <Skeleton variant="button" class="mt-3 !w-32" />
          </div>
        </div>
        <div class="card space-y-4 p-4">
          <SkeletonText size="base" width="w-24" />
          <div v-for="n in 4" :key="n">
            <SkeletonText class="mb-1.5" width="w-32" />
            <Skeleton class="h-11 w-full !rounded-md" />
          </div>
          <Skeleton variant="button" class="!w-full" />
        </div>
      </div>
    </div>

    <!-- WorkCard / ProviderCard: judul + badge, subjudul, angka nempel bawah -->
    <div v-else class="grid gap-3 md:grid-cols-2">
      <div v-for="n in 4" :key="n" class="rounded-xl border border-border bg-surface p-4">
        <div class="flex items-start justify-between gap-3">
          <SkeletonText size="base" width="w-48" />
          <Skeleton variant="badge" />
        </div>
        <SkeletonText width="w-3/5" />
        <div class="flex items-center justify-between gap-3 pt-3">
          <SkeletonText size="xl" width="w-28" />
          <SkeletonText width="w-28" />
        </div>
      </div>
    </div>
  </div>
</template>
