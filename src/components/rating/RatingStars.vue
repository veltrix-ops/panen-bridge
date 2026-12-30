<!-- Bintang rating 1-5: mode tampil saja, atau interactive buat input nilai. -->
<script setup lang="ts">
import { computed } from 'vue'
import { Star } from '@lucide/vue'

const props = withDefaults(
  defineProps<{
    score?: number | null
    interactive?: boolean
    label?: string
  }>(),
  { score: null, interactive: false, label: 'Rating' },
)

const emit = defineEmits<{ 'update:score': [value: number] }>()

/** bulatkan dan jepit ke 0-5 buat jumlah bintang terisi */
const rounded = computed(() => Math.max(0, Math.min(5, Math.round(props.score ?? 0))))
const ariaLabel = computed(() =>
  props.score === null ? `${props.label}: belum ada rating` : `${props.label}: ${props.score} dari 5`,
)
const FILLED = 'fill-warning text-warning'
const EMPTY = 'fill-border-strong text-border-strong'
</script>

<template>
  <span class="inline-flex items-center gap-0.5 align-middle" :aria-label="ariaLabel">
    <template v-for="star in 5" :key="star">
      <!-- mode input: tiap bintang jadi tombol -->
      <button
        v-if="interactive"
        type="button"
        class="rounded-sm p-1"
        :aria-label="`Beri ${star} bintang`"
        :aria-pressed="star <= rounded"
        @click="emit('update:score', star)"
      >
        <Star class="size-7" :class="star <= rounded ? FILLED : EMPTY" aria-hidden="true" />
      </button>
      <Star v-else class="size-3.5" :class="star <= rounded ? FILLED : EMPTY" aria-hidden="true" />
    </template>
  </span>
</template>
