<script setup lang="ts">
import { CircleCheck, CircleX, CircleAlert, Circle } from '@lucide/vue'

const props = defineProps<{
  tone: 'success' | 'warning' | 'danger' | 'neutral'
  label: string
}>()

const toneClasses = {
  success: 'bg-primary-soft text-primary',
  warning: 'bg-warning-soft text-text',
  danger: 'bg-danger-soft text-danger',
  neutral: 'border border-border bg-surface text-muted-strong',
}

const icons = {
  success: CircleCheck,
  warning: CircleAlert,
  danger: CircleX,
  neutral: Circle,
}

const icon = icons[props.tone]
</script>

<template>
  <span
    :class="[
      'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
      toneClasses[props.tone],
    ]"
  >
    <component :is="icon" class="size-3.5 shrink-0" aria-hidden="true" />
    {{ label }}
  </span>
</template>
