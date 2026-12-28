<script setup lang="ts">
import { computed } from 'vue'
import type { Component } from 'vue'
import { RouterLink } from 'vue-router'

const props = withDefaults(
  defineProps<{
    label: string
    value: string | number
    hint?: string
    tone?: 'neutral' | 'primary' | 'warning' | 'danger' | 'info'
    icon?: Component
    to?: string
  }>(),
  { hint: '', tone: 'neutral', to: '' },
)

const valueClass = computed(() => {
  if (props.tone === 'danger') return 'text-danger'
  if (props.tone === 'warning') return 'text-harvest'
  return 'text-text'
})
</script>

<template>
  <component
    :is="to ? RouterLink : 'article'"
    :to="to || undefined"
    class="group flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-4 transition-colors"
    :class="to ? 'hover:border-primary' : ''"
  >
    <div class="flex items-start justify-between gap-2">
      <p class="text-sm font-medium text-muted-strong">{{ label }}</p>
    </div>
    <div>
      <p class="font-display text-2xl font-bold tabular-nums" :class="valueClass">{{ value }}</p>
      <p v-if="hint" class="mt-1 text-xs leading-relaxed text-muted-strong">{{ hint }}</p>
    </div>
  </component>
</template>
