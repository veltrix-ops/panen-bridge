<script setup lang="ts">
defineProps<{
  title: string
  description?: string
}>()
</script>

<template>
  <div class="mb-6">
    <h1 class="font-display text-2xl font-bold md:text-3xl">{{ title }}</h1>
    <p v-if="description" class="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-strong">
      {{ description }}
    </p>
  </div>
</template>
