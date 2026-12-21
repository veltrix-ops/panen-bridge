<script setup lang="ts">
import { Info } from '@lucide/vue'
import { content } from '../../content/landing'

withDefaults(defineProps<{ label?: string }>(), { label: content.demo.tag })
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-medium text-muted-strong"
  >
    <Info class="size-3.5 shrink-0" aria-hidden="true" />
    {{ label }}
  </span>
</template>
