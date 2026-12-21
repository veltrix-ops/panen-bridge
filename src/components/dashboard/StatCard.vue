<script setup lang="ts">
defineProps<{
  label: string
  value: string
  hint?: string
}>()
</script>

<template>
  <div class="rounded-lg border border-border bg-surface p-4">
    <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">{{ label }}</p>
    <p class="mt-2 font-display text-2xl font-bold">{{ value }}</p>
    <p v-if="hint" class="mt-1 text-xs text-muted-strong">{{ hint }}</p>
  </div>
</template>
