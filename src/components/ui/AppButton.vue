<script setup lang="ts">
/** Tombol standar; otomatis jadi <a> kalau dikasih href. */
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary'
    size?: 'md' | 'lg'
    href?: string
    type?: 'button' | 'submit'
    disabled?: boolean
  }>(),
  { variant: 'primary', size: 'md', href: '', type: 'button', disabled: false },
)

// rakit class Tailwind dari size + variant.
const classes = computed(() => {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl transition-[color,background-color,transform] duration-150 ease-out active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60'
  const sizes = { md: 'h-11 px-5 text-sm', lg: 'h-12 px-7 text-base' }
  const variants = {
    primary: 'bg-primary font-bold text-on-primary hover:bg-primary-hover',
    secondary: 'border-2 border-primary bg-transparent font-medium text-primary hover:bg-primary-soft',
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
