<script setup lang="ts">
withDefaults(
  defineProps<{
    eyebrow?: string
    title: string
    lead?: string
    align?: 'left' | 'center'
  }>(),
  { eyebrow: '', lead: '', align: 'left' },
)
</script>

<template>
  <div :class="align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-3xl'">
    <p
      v-if="eyebrow"
      class="mb-3 text-xs font-semibold tracking-[0.06em] text-primary uppercase"
    >
      {{ eyebrow }}
    </p>
    <h2 class="text-3xl leading-tight font-bold md:text-4xl">{{ title }}</h2>
    <p v-if="lead" class="mt-4 text-base leading-relaxed text-muted-strong md:text-lg">
      {{ lead }}
    </p>
  </div>
</template>
