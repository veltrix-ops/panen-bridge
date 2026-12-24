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

const rounded = computed(() => Math.max(0, Math.min(5, Math.round(props.score ?? 0))))
const ariaLabel = computed(() =>
  props.score === null ? `${props.label}: belum ada rating` : `${props.label}: ${props.score} dari 5`,
)
</script>

<template>
  <span class="inline-flex items-center gap-0.5 align-middle" :aria-label="ariaLabel">
    <template v-for="star in 5" :key="star">
      <button
        v-if="interactive"
        type="button"
        class="rounded-sm p-0.5 text-warning hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        :aria-label="`Beri ${star} bintang`"
        @click="emit('update:score', star)"
      >
        <Star
          class="size-5"
          :class="star <= (score ?? 0) ? 'fill-warning text-warning' : 'text-border'"
          aria-hidden="true"
        />
      </button>
      <Star
        v-else
        class="size-4"
        :class="star <= rounded ? 'fill-warning text-warning' : 'text-border'"
        aria-hidden="true"
      />
    </template>
  </span>
</template>
