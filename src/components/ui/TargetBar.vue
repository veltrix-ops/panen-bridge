<script setup lang="ts">
/** Progress bar pemenuhan target (kg). */
import { computed } from 'vue'
import { formatNumber } from '../../lib/format'

const props = defineProps<{ value: number; target: number; label: string }>()
// mentok 100%, aman kalau target 0.
const percent = computed(() =>
  props.target > 0 ? Math.min(100, (props.value / props.target) * 100) : 0,
)
</script>

<template>
  <div>
    <p class="text-sm text-muted-strong">
      <span class="font-semibold text-text tabular-nums">{{ formatNumber(value) }}</span>
      / {{ formatNumber(target) }} kg {{ label }}
    </p>
    <div
      class="mt-1 h-1.5 overflow-hidden rounded-full bg-text/10"
      role="progressbar"
      :aria-label="label"
      :aria-valuenow="Math.round(percent)"
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <div class="h-full rounded-full bg-primary" :style="{ width: `${percent}%` }" />
    </div>
  </div>
</template>
