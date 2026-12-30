<script setup lang="ts">
/** Skeleton daftar alamat: label + badge, empat baris alamat, tombol Ubah dan ikon hapus. */
import Skeleton from './Skeleton.vue'
import SkeletonText from './SkeletonText.vue'
</script>

<template>
  <div class="card p-4" role="status" aria-label="Memuat alamat">
    <div class="flex items-center gap-2">
      <SkeletonText width="w-40" />
      <Skeleton class="h-5 w-14 !rounded-md" />
    </div>
    <div class="mt-1">
      <SkeletonText v-for="width in ['w-72', 'w-[30rem]', 'w-[34rem]', 'w-36']" :key="width" :width="width" />
    </div>
    <div class="mt-3 flex items-center justify-between">
      <Skeleton variant="button" class="!w-20" />
      <Skeleton class="size-8 !rounded-md" />
    </div>
  </div>
</template>
