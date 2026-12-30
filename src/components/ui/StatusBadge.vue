<script setup lang="ts">
/** Badge status; warnanya ditentukan oleh tone. */
const props = defineProps<{
  tone: 'success' | 'warning' | 'danger' | 'neutral'
  label: string
}>()

const toneClasses = {
  success: 'bg-primary-soft text-primary',
  warning: 'bg-warning-soft text-harvest',
  danger: 'bg-danger-soft text-danger',
  neutral: 'bg-surface-muted text-muted-strong',
}
</script>

<template>
  <span
    class="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap"
    :class="toneClasses[props.tone]"
  >
    {{ label }}
  </span>
</template>
