<script setup lang="ts">
import { Inbox } from '@lucide/vue'

withDefaults(
  defineProps<{
    title: string
    description?: string
  }>(),
  { description: '' },
)
</script>

<template>
  <div class="rounded-lg border border-dashed border-border bg-surface px-6 py-10 text-center">
    <span class="mx-auto flex size-10 items-center justify-center rounded-full bg-bg text-muted-strong">
      <Inbox class="size-5" aria-hidden="true" />
    </span>
    <p class="mt-3 text-sm font-semibold text-text">{{ title }}</p>
    <p v-if="description" class="mx-auto mt-1 max-w-md text-sm leading-relaxed text-muted-strong">
      {{ description }}
    </p>
    <div v-if="$slots.default" class="mt-4">
      <slot />
    </div>
  </div>
</template>
