<!-- Header halaman standar: judul, deskripsi, slot meta dan actions. -->
<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    description?: string
  }>(),
  { description: '' },
)
</script>

<template>
  <header class="flex flex-wrap items-center justify-between gap-3">
    <div class="min-w-0 max-w-3xl">
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 class="font-display text-2xl font-bold tracking-tight text-text">{{ title }}</h1>
        <slot name="meta" />
      </div>
      <p v-if="description" class="mt-1 text-sm text-muted-strong">{{ description }}</p>
    </div>
    <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2">
      <slot name="actions" />
    </div>
  </header>
</template>
