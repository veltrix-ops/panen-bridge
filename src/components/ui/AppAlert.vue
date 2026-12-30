<!-- Kotak notifikasi inline dengan 4 tone, ada slot untuk tombol aksi. -->
<script setup lang="ts">
import { computed } from 'vue'
import { CircleAlert, CircleCheck, CircleX, Info } from '@lucide/vue'

const props = withDefaults(
  defineProps<{
    tone?: 'info' | 'success' | 'warning' | 'danger'
    title?: string
  }>(),
  { tone: 'info', title: '' },
)

// Warna dan ikon mengikuti tone.
const styles = computed(() => {
  const map = {
    info: 'border-info-soft bg-info-soft/50 text-info',
    success: 'border-primary-soft bg-primary-soft/50 text-primary',
    warning: 'border-warning-soft bg-warning-soft/60 text-harvest',
    danger: 'border-danger-soft bg-danger-soft/70 text-danger',
  }
  return map[props.tone]
})

const icons = { info: Info, success: CircleCheck, warning: CircleAlert, danger: CircleX }
const icon = computed(() => icons[props.tone])
</script>

<template>
  <div
    class="flex flex-wrap items-start gap-3 rounded-lg border px-4 py-3 text-sm"
    :class="styles"
    :role="tone === 'danger' ? 'alert' : 'status'"
  >
    <component :is="icon" class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
    <div class="min-w-0 flex-1">
      <p v-if="title" class="font-semibold">{{ title }}</p>
      <div class="leading-relaxed" :class="title ? 'mt-0.5' : ''">
        <slot />
      </div>
    </div>
    <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-2">
      <slot name="actions" />
    </div>
  </div>
</template>
