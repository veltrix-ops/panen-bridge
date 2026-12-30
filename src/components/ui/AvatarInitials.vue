<script setup lang="ts">
import { computed } from 'vue'

/** Pengganti foto profil: inisial di atas salah satu warna hijau, tetap per nama. */
const props = withDefaults(defineProps<{ name: string; size?: 'sm' | 'md' | 'lg' }>(), { size: 'md' })

const COLORS = ['bg-[#166534]', 'bg-[#15803d]', 'bg-[#047857]', 'bg-[#0f766e]', 'bg-[#4d7c0f]', 'bg-[#14532d]']
const SIZES = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-24 text-3xl' }

const initials = computed(() =>
  props.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join(''),
)
/* jumlahkan char code nama biar warnanya konsisten */
const color = computed(
  () => COLORS[[...props.name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % COLORS.length],
)
</script>

<template>
  <span
    class="flex shrink-0 items-center justify-center rounded-full font-bold text-white"
    :class="[color, SIZES[size]]"
    aria-hidden="true"
  >
    {{ initials }}
  </span>
</template>
