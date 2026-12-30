<!-- Judul section landing, rata tengah, lead opsional. -->
<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    lead?: string
  }>(),
  { lead: '' },
)
</script>

<template>
  <div class="mx-auto max-w-2xl text-center">
    <h2 class="font-display text-3xl leading-tight font-semibold text-balance md:text-4xl">{{ title }}</h2>
    <p v-if="lead" class="mt-4 text-base leading-relaxed text-muted-strong md:text-lg">
      {{ lead }}
    </p>
  </div>
</template>
