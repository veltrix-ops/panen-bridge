<script setup lang="ts">
withDefaults(
  defineProps<{
    as?: 'div' | 'article' | 'li'
    padding?: 'none' | 'md' | 'lg'
    tone?: 'surface' | 'soft'
  }>(),
  { as: 'div', padding: 'md', tone: 'surface' },
)
</script>

<template>
  <component
    :is="as"
    :class="[
      'rounded-lg border border-border',
      tone === 'surface' ? 'bg-surface' : 'bg-primary-soft/40',
      padding === 'md' ? 'p-5' : padding === 'lg' ? 'p-6 md:p-8' : '',
    ]"
  >
    <slot />
  </component>
</template>
