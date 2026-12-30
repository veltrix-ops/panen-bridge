<script setup lang="ts">
/* Badge ringkas: bintang rata-rata + jumlah ulasan. */
import type { RatingSummaryDto } from '../../../shared/dto'
import RatingStars from './RatingStars.vue'

defineProps<{ rating: RatingSummaryDto }>()
</script>

<template>
  <span class="inline-flex items-center gap-1.5 text-sm">
    <RatingStars :score="rating.average" label="Rating rata-rata" />
    <span class="tabular-nums">
      <!-- angka rata-rata disembunyikan kalau belum ada ulasan -->
      <span v-if="rating.count > 0 && rating.average !== null" class="font-semibold text-text">
        {{ rating.average }}
      </span>
      <span class="text-muted">({{ rating.count }})</span>
    </span>
  </span>
</template>
