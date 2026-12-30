<script setup lang="ts">
/* Card section serbaguna: header, slot actions, isi, dan footer. */
withDefaults(
  defineProps<{
    title?: string
    description?: string
    tone?: 'default' | 'muted' | 'warning'
    padding?: 'md' | 'sm' | 'none'
    as?: 'section' | 'div' | 'article'
  }>(),
  { title: '', description: '', tone: 'default', padding: 'md', as: 'section' },
)
</script>

<template>
  <component
    :is="as"
    class="rounded-xl border"
    :class="[
      tone === 'warning'
        ? 'border-warning-soft bg-warning-soft/40'
        : tone === 'muted'
          ? 'border-border bg-surface-muted'
          : 'border-border bg-surface',
      padding === 'md' ? 'p-4 md:p-5' : padding === 'sm' ? 'p-3.5' : '',
    ]"
  >
    <!-- header cuma muncul kalau ada judul, deskripsi, atau actions -->
    <header
      v-if="title || description || $slots.actions"
      class="flex flex-wrap items-start justify-between gap-3"
      :class="padding === 'none' ? 'border-b border-border p-4 md:px-5' : ''"
    >
      <div class="min-w-0">
        <h2 v-if="title" class="font-display text-base font-bold text-text">{{ title }}</h2>
        <p v-if="description" class="mt-1 text-sm leading-relaxed text-muted-strong">
          {{ description }}
        </p>
      </div>
      <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-2">
        <slot name="actions" />
      </div>
    </header>
    <!-- jarak isi menyesuaikan ada/tidaknya header -->
    <div :class="title || description || $slots.actions ? (padding === 'none' ? 'p-4 md:p-5' : 'mt-3') : ''">
      <slot />
    </div>
    <footer v-if="$slots.footer" class="mt-4 border-t border-border pt-3">
      <slot name="footer" />
    </footer>
  </component>
</template>
