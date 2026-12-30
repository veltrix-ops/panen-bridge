<script setup lang="ts">
/** Kartu ringkas yang seluruhnya bisa diklik untuk daftar kerjaan provider; warnanya ikut tone status. */
import { RouterLink } from 'vue-router'
import type { StatusMeta } from '../../../shared/status'
import { TONE_CARD } from '../../lib/tone'
import StatusBadge from '../ui/StatusBadge.vue'

withDefaults(
  defineProps<{ to: string; meta: StatusMeta; title: string; subtitle: string; value?: string; note?: string }>(),
  { value: '', note: '' },
)
</script>

<template>
  <RouterLink :to="to" class="flex flex-col rounded-xl border p-4 transition-colors hover:border-primary" :class="TONE_CARD[meta.tone]">
    <div class="flex items-start justify-between gap-3">
      <h3 class="font-display text-base font-bold">{{ title }}</h3>
      <StatusBadge v-bind="meta" />
    </div>
    <p class="text-sm text-muted-strong">{{ subtitle }}</p>
    <!-- mt-auto: angka selalu nempel di bawah walau tinggi kartu beda -->
    <div class="mt-auto flex flex-wrap items-baseline justify-between gap-x-3 pt-3">
      <p class="font-display text-lg font-bold tabular-nums">{{ value }}</p>
      <p class="text-sm text-muted">{{ note }}</p>
    </div>
  </RouterLink>
</template>
