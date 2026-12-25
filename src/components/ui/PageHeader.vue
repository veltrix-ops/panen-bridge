<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ArrowLeft } from '@lucide/vue'

withDefaults(
  defineProps<{
    title: string
    eyebrow?: string
    description?: string
    backTo?: string
    backLabel?: string
    compact?: boolean
  }>(),
  { eyebrow: '', description: '', backTo: '', backLabel: 'Kembali', compact: false },
)
</script>

<template>
  <header class="flex flex-wrap items-start justify-between gap-4">
    <div class="min-w-0 max-w-3xl">
      <RouterLink
        v-if="backTo"
        :to="backTo"
        class="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-muted-strong transition-colors hover:text-primary"
      >
        <ArrowLeft class="size-4" aria-hidden="true" />
        {{ backLabel }}
      </RouterLink>
      <p v-if="eyebrow" class="text-sm font-semibold text-primary">{{ eyebrow }}</p>
      <h1
        class="font-display font-bold tracking-tight text-text"
        :class="compact ? 'mt-0.5 text-xl md:text-2xl' : 'mt-1 text-2xl md:text-[1.75rem] md:leading-tight'"
      >
        {{ title }}
      </h1>
      <p v-if="description" class="mt-1.5 text-sm leading-relaxed text-muted-strong">
        {{ description }}
      </p>
    </div>
    <div v-if="$slots.meta || $slots.actions" class="flex flex-col items-start gap-2 sm:items-end">
      <div v-if="$slots.meta" class="flex flex-wrap items-center gap-2 sm:justify-end">
        <slot name="meta" />
      </div>
      <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2 sm:justify-end">
        <slot name="actions" />
      </div>
    </div>
  </header>
</template>
