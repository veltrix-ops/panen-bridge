<script setup lang="ts">
/** Skeleton halaman daftar: riwayat (tiap peran), booking buyer, antrean ulasan, dan chat. */
import Skeleton from './Skeleton.vue'
import SkeletonText from './SkeletonText.vue'

defineProps<{ variant: 'buyer-history' | 'supplier-history' | 'provider-history' | 'bookings' | 'reviews' | 'chats' }>()
</script>

<template>
  <div role="status" aria-label="Memuat daftar">
    <!-- riwayat pool: judul + status, angka mutu, daftar rekan transaksi -->
    <div v-if="variant === 'buyer-history' || variant === 'supplier-history'" class="space-y-3">
      <div v-for="n in 3" :key="n" class="rounded-xl border border-border bg-surface p-4">
        <div class="flex items-start justify-between gap-3">
          <div>
            <SkeletonText size="base" width="w-56" />
            <SkeletonText width="w-36" />
          </div>
          <Skeleton variant="badge" />
        </div>
        <SkeletonText v-if="variant === 'supplier-history'" class="mt-2" width="w-48" />
        <div class="mt-3 flex flex-wrap gap-x-8 gap-y-2">
          <div v-for="m in variant === 'supplier-history' ? 4 : 3" :key="m">
            <SkeletonText width="w-20" />
            <SkeletonText width="w-24" />
          </div>
        </div>
        <div class="mt-3 flex justify-between gap-2 border-t border-text/10 pt-2">
          <SkeletonText width="w-48" />
          <SkeletonText width="w-24" />
        </div>
      </div>
    </div>

    <!-- kartu booking dua kolom -->
    <div v-else-if="variant === 'bookings' || variant === 'provider-history'" class="grid gap-3 md:grid-cols-2">
      <div v-for="n in 4" :key="n" class="rounded-xl border border-border bg-surface p-4">
        <div class="flex items-start justify-between gap-3">
          <SkeletonText size="base" width="w-48" />
          <Skeleton variant="badge" />
        </div>
        <SkeletonText width="w-3/5" />
        <SkeletonText class="mt-3" size="xl" width="w-32" />
        <SkeletonText width="w-3/4" />
      </div>
    </div>

    <!-- form rating: nama, bintang, textarea, dua tombol -->
    <div v-else-if="variant === 'reviews'" class="grid gap-3">
      <div v-for="n in 2" :key="n" class="card flex flex-col gap-3 p-4">
        <div>
          <SkeletonText size="base" width="w-44" />
          <SkeletonText width="w-56" />
        </div>
        <Skeleton class="h-9 w-48" />
        <div>
          <SkeletonText class="mb-1.5" width="w-28" />
          <Skeleton class="h-20 w-full !rounded-md" />
        </div>
        <div class="flex justify-end gap-2">
          <Skeleton variant="button" class="!w-24" />
          <Skeleton variant="button" class="!w-28" />
        </div>
      </div>
    </div>

    <!-- baris chat: judul, subjudul, waktu, pesan terakhir -->
    <div v-else class="card divide-y divide-border">
      <div v-for="n in 4" :key="n" class="p-4">
        <div class="flex items-start justify-between gap-3">
          <div>
            <SkeletonText size="base" width="w-48" />
            <SkeletonText width="w-36" />
          </div>
          <SkeletonText size="xs" width="w-24" />
        </div>
        <SkeletonText width="w-3/5" />
      </div>
    </div>
  </div>
</template>
