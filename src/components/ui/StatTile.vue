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

const toneClasses = computed(() => {
  const map = {
    neutral: 'bg-surface-muted text-muted-strong',
    primary: 'bg-primary-soft text-primary',
    warning: 'bg-harvest-soft text-harvest',
    danger: 'bg-danger-soft text-danger',
    info: 'bg-info-soft text-info',
  }
  return map[props.tone]
})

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
      <span
        v-if="icon"
        class="flex size-8 shrink-0 items-center justify-center rounded-lg"
        :class="toneClasses"
      >
        <component :is="icon" class="size-4" aria-hidden="true" />
      </span>
    </div>
    <div>
      <p class="font-display text-2xl font-bold tabular-nums" :class="valueClass">{{ value }}</p>
      <p v-if="hint" class="mt-1 text-xs leading-relaxed text-muted-strong">{{ hint }}</p>
    </div>
  </component>
</template>
