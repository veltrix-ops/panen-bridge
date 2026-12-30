<script setup lang="ts">
/** Skeleton halaman PanenProof: rekap pool, daftar batch, dan detail batch. */
import PageHeader from '../ui/PageHeader.vue'
import BatchSkeleton from './BatchSkeleton.vue'
import Skeleton from './Skeleton.vue'
import SkeletonText from './SkeletonText.vue'

defineProps<{ variant: 'proof' | 'batches' | 'batch' }>()
</script>

<template>
  <div role="status" aria-label="Memuat data PanenProof">
    <div v-if="variant === 'proof'" class="space-y-4">
      <div>
        <PageHeader title="Bukti mutu" />
        <SkeletonText class="mt-1" width="w-64" />
      </div>
      <SkeletonText width="w-[32rem]" />
      <div class="card grid grid-cols-2 gap-4 p-5 lg:grid-cols-4">
        <div v-for="n in 4" :key="n">
          <SkeletonText width="w-20" />
          <SkeletonText size="xl" width="w-24" />
        </div>
      </div>
      <SkeletonText width="w-3/5" />
      <BatchSkeleton />
    </div>

    <div v-else-if="variant === 'batches'" class="space-y-3">
      <div v-for="n in 3" :key="n" class="rounded-xl border border-border bg-surface p-4">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0 flex-1">
            <SkeletonText size="base" width="w-36" />
            <SkeletonText width="w-56" />
          </div>
          <Skeleton variant="badge" />
        </div>
        <div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div v-for="m in 4" :key="m">
            <SkeletonText width="w-20" />
            <SkeletonText width="w-14" />
          </div>
        </div>
      </div>
    </div>

    <BatchSkeleton v-else hide-title />
  </div>
</template>
