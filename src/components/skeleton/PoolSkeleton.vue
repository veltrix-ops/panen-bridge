<script setup lang="ts">
/** Skeleton halaman-halaman PanenPool; tiap variant ngikutin layout halaman aslinya. */
import PageHeader from '../ui/PageHeader.vue'
import Skeleton from './Skeleton.vue'
import SkeletonText from './SkeletonText.vue'

defineProps<{ variant: 'detail' | 'requests' | 'search' | 'contributions' }>()
</script>

<template>
  <div role="status" aria-label="Memuat data PanenPool">
    <!-- detail pool buyer: header, tiga progress bar, kartu kontribusi -->
    <div v-if="variant === 'detail'" class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <PageHeader title="Kontribusi pemasok" />
          <SkeletonText class="mt-1" width="w-64" />
        </div>
        <Skeleton variant="button" class="!w-28" />
      </div>
      <div class="card grid gap-4 p-5 sm:grid-cols-3">
        <div v-for="n in 3" :key="n">
          <SkeletonText width="w-40" />
          <Skeleton class="mt-1 h-1.5 w-full !rounded-full" />
        </div>
      </div>
      <div class="grid gap-3 md:grid-cols-2">
        <div v-for="n in 2" :key="n" class="rounded-xl border border-border bg-surface p-4">
          <div class="flex items-start justify-between gap-3">
            <SkeletonText size="base" width="w-40" />
            <Skeleton variant="badge" />
          </div>
          <SkeletonText class="mt-2" size="xl" width="w-24" />
          <SkeletonText width="w-28" />
        </div>
      </div>
    </div>

    <!-- daftar permintaan buyer: tab + RequestCard -->
    <div v-else-if="variant === 'requests'" class="space-y-4">
      <div class="flex gap-1 overflow-hidden shadow-[inset_0_-1px_0_var(--color-border)]">
        <div v-for="width in ['w-16', 'w-28', 'w-14', 'w-16']" :key="width" class="shrink-0 px-3 py-[11px]">
          <Skeleton class="h-5" :class="width" />
        </div>
      </div>
      <div class="grid gap-3 md:grid-cols-2">
        <div v-for="n in 4" :key="n" class="rounded-xl border border-border bg-surface p-4">
          <div class="flex items-start justify-between gap-3">
            <SkeletonText size="base" width="w-52" />
            <Skeleton variant="badge" />
          </div>
          <SkeletonText class="mt-1" width="w-3/4" />
          <SkeletonText class="mt-3" width="w-44" />
          <Skeleton class="mt-1 h-1.5 w-full !rounded-full" />
        </div>
      </div>
    </div>

    <!-- cari permintaan (supplier): angka target besar + metadata 2 kolom -->
    <div v-else-if="variant === 'search'" class="grid gap-3 lg:grid-cols-2">
      <div v-for="n in 4" :key="n" class="card p-4">
        <SkeletonText size="base" width="w-3/5" />
        <SkeletonText size="xs" width="w-36" />
        <SkeletonText class="mt-2" size="xl" width="w-28" />
        <div class="mt-2 grid grid-cols-2 gap-x-4 gap-y-2">
          <div v-for="m in 3" :key="m" :class="m === 3 ? 'col-span-2' : ''">
            <SkeletonText width="w-28" />
            <SkeletonText width="w-20" />
          </div>
        </div>
      </div>
    </div>

    <!-- kontribusi saya: kartu satu kolom + baris tautan -->
    <div v-else class="space-y-3">
      <div v-for="n in 3" :key="n" class="rounded-xl border border-border bg-surface p-4">
        <div class="flex items-start justify-between gap-3">
          <SkeletonText size="base" width="w-56" />
          <Skeleton variant="badge" />
        </div>
        <SkeletonText class="mt-2" size="xl" width="w-48" />
        <div class="mt-3 flex flex-wrap gap-4 border-t border-text/10 pt-2">
          <SkeletonText v-for="m in 3" :key="m" class="py-1 !h-7" width="w-24" />
        </div>
      </div>
    </div>
  </div>
</template>
