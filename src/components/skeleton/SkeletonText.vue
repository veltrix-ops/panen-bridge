<script setup lang="ts">
/** Placeholder satu baris teks: tinggi baris sama persis dengan teks aslinya, jadi layout nggak loncat. */
import Skeleton from './Skeleton.vue'

withDefaults(defineProps<{ size?: 'xs' | 'sm' | 'base' | 'xl' | 'title'; width?: string }>(), {
  size: 'sm',
  width: 'w-2/3',
})

// [tinggi baris, tinggi bar]
const SIZES = {
  xs: ['h-4', 'h-2.5'],
  sm: ['h-5', 'h-3'],
  base: ['h-6', 'h-4'],
  xl: ['h-7', 'h-5'],
  title: ['h-8', 'h-6'],
}
</script>

<template>
  <div class="flex items-center" :class="SIZES[size][0]">
    <Skeleton :class="[SIZES[size][1], width]" class="max-w-full" />
  </div>
</template>
