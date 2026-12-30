<script setup lang="ts">
/** Satu blok shimmer. Ukuran diatur lewat class dari pemakai, bentuknya lewat variant. */
withDefaults(defineProps<{ variant?: 'bar' | 'avatar' | 'badge' | 'button' | 'image' }>(), { variant: 'bar' })

const SHAPES = {
  bar: 'rounded-sm',
  avatar: 'size-10 shrink-0 rounded-full',
  badge: 'h-6 w-20 shrink-0 rounded-full',
  button: 'h-10 w-36 shrink-0 rounded-md',
  image: 'h-28 w-full rounded-md',
}
</script>

<template>
  <div class="skeleton" :class="SHAPES[variant]" aria-hidden="true" />
</template>
