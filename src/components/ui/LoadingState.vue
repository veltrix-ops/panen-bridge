<script setup lang="ts">
withDefaults(defineProps<{ rows?: number; label?: string }>(), { rows: 3, label: 'Memuat data' })
</script>

<template>
  <div class="space-y-3" role="status" :aria-label="label">
    <div v-for="row in rows" :key="row" class="h-24 animate-pulse rounded-xl bg-surface-muted" />
  </div>
</template>
