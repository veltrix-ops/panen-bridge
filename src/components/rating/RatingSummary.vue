<script setup lang="ts">
import { computed } from 'vue'
import type { RatingSummaryDto } from '../../../shared/dto'
import RatingStars from './RatingStars.vue'

const props = defineProps<{ rating: RatingSummaryDto }>()

const text = computed(() =>
  props.rating.count > 0 && props.rating.average !== null
    ? `${props.rating.average} (${props.rating.count} rating)`
    : 'Belum ada rating',
)
</script>

<template>
  <span class="inline-flex flex-wrap items-center gap-2">
    <RatingStars :score="rating.average" label="Rating rata-rata" />
    <span class="text-sm font-semibold text-text">{{ text }}</span>
  </span>
</template>
