<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost'
    size?: 'md' | 'lg'
    href?: string
    type?: 'button' | 'submit'
    disabled?: boolean
  }>(),
  { variant: 'primary', size: 'md', href: '', type: 'button', disabled: false },
)

const classes = computed(() => {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-60'

  const sizes = {
    md: 'h-11 px-5 text-sm',
    lg: 'h-13 px-6 text-base',
  }

  const variants = {
    primary: 'bg-primary text-on-primary hover:bg-primary-hover',
    secondary: 'border border-primary text-primary hover:bg-primary-soft',
    ghost: 'h-auto px-0 text-primary underline-offset-4 hover:text-primary-hover hover:underline',
  }

  if (props.variant === 'ghost') {
    return `${base} ${variants.ghost}`
  }

  return `${base} ${sizes[props.size]} ${variants[props.variant]}`
})
</script>

<template>
  <component
    :is="href ? 'a' : 'button'"
    :href="href || undefined"
    :type="href ? undefined : type"
    :disabled="href ? undefined : disabled"
    :class="classes"
  >
    <slot />
  </component>
</template>
