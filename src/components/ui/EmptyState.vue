<script setup lang="ts">
/** Placeholder kalau list kosong, slot default buat tombol aksi. */
withDefaults(
  defineProps<{
    title: string
    description?: string
  }>(),
  { description: '' },
)
</script>

<template>
  <div class="rounded-xl border border-dashed border-border-strong px-6 py-10 text-center">
    <p class="font-semibold text-text">{{ title }}</p>
    <p v-if="description" class="mx-auto mt-1 max-w-md text-sm text-muted-strong">{{ description }}</p>
    <div v-if="$slots.default" class="mt-4 flex justify-center gap-2">
      <slot />
    </div>
  </div>
</template>
