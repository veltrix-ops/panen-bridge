<script setup lang="ts">
import { computed } from 'vue'
import { ratioPercent } from '../../data/demoData'
import { formatKg, formatPercent } from '../../lib/format'

const props = withDefaults(
  defineProps<{
    label: string
    value: number
    target: number
    tone?: 'primary' | 'accent' | 'warning'
    caption?: string
  }>(),
  { tone: 'primary', caption: '' },
)

const percent = computed(() => ratioPercent(props.value, props.target))
const width = computed(() => Math.min(Math.max(percent.value, 0), 100))

const barClasses = {
  primary: 'bg-primary',
  accent: 'bg-accent',
  warning: 'bg-warning',
}
</script>

<template>
  <div>
    <div class="flex items-baseline justify-between gap-3">
      <span class="text-xs font-semibold tracking-wide text-muted-strong uppercase">{{ label }}</span>
      <span class="text-sm font-semibold text-text">{{ formatKg(value) }}</span>
    </div>
    <div
      class="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-border"
      role="img"
      :aria-label="`${label}: ${formatKg(value)}, ${formatPercent(percent)} dari target ${formatKg(target)}`"
    >
      <div
        v-if="value > 0"
        :class="['h-full rounded-full transition-[width] duration-200 ease-out', barClasses[tone]]"
        :style="{ width: `${width}%` }"
      />
    </div>
    <p class="mt-1 text-xs text-muted-strong">
      {{ formatPercent(percent) }} dari target {{ formatKg(target) }}
      <span v-if="caption"> · {{ caption }}</span>
    </p>
  </div>
</template>
