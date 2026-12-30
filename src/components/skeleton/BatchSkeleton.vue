<script setup lang="ts">
/** Bayangan BatchDetailCard: header pemasok, empat angka, pemeriksaan, catatan, foto. */
import Skeleton from './Skeleton.vue'
import SkeletonText from './SkeletonText.vue'

defineProps<{ hideTitle?: boolean }>()
</script>

<template>
  <div class="card p-4 md:p-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <SkeletonText v-if="!hideTitle" size="xl" width="w-28" />
      <div class="flex items-center gap-3">
        <Skeleton variant="avatar" />
        <div>
          <SkeletonText width="w-16" />
          <SkeletonText width="w-32" />
          <SkeletonText width="w-24" />
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <Skeleton variant="badge" />
        <Skeleton variant="button" class="!w-40" />
      </div>
    </div>

    <div class="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4 lg:grid-cols-4">
      <div v-for="n in 4" :key="n">
        <SkeletonText width="w-24" />
        <SkeletonText size="xl" width="w-20" />
      </div>
    </div>

    <div class="mt-4 border-t border-border pt-4">
      <SkeletonText size="base" width="w-40" />
      <div class="mt-3 grid gap-4 sm:grid-cols-3">
        <div v-for="n in 3" :key="n">
          <SkeletonText width="w-24" />
          <SkeletonText width="w-32" />
        </div>
      </div>
      <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <Skeleton variant="avatar" />
          <div>
            <SkeletonText width="w-20" />
            <SkeletonText width="w-36" />
          </div>
        </div>
        <Skeleton variant="button" class="!w-40" />
      </div>
    </div>

    <div class="mt-4 border-t border-border pt-4">
      <SkeletonText size="base" width="w-48" />
      <SkeletonText class="mt-2" width="w-3/4" />
      <div class="mt-3 grid gap-4 sm:grid-cols-3">
        <div v-for="n in 3" :key="n">
          <SkeletonText width="w-20" />
          <SkeletonText width="w-24" />
        </div>
      </div>
    </div>

    <div class="mt-4">
      <SkeletonText width="w-20" />
      <div class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Skeleton v-for="n in 2" :key="n" variant="image" />
      </div>
    </div>
  </div>
</template>
