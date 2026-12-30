<script setup lang="ts">
/** Tooltip kecil murni CSS (hover/focus), tanpa state JS. */
import { useId } from 'vue'
import { Info } from '@lucide/vue'

/** Catatan pendek di balik ikon "i": muncul saat diarahkan, difokus, atau diketuk. */
defineProps<{ text: string; label: string }>()
// id unik biar aria-describedby nggak bentrok kalau dipakai berkali-kali
const id = useId()
</script>

<template>
  <span class="group relative inline-flex">
    <button
      type="button"
      class="rounded-full p-1 text-muted hover:bg-surface-muted hover:text-primary"
      :aria-label="label"
      :aria-describedby="id"
    >
      <Info class="size-5" aria-hidden="true" />
    </button>
    <span
      :id="id"
      role="tooltip"
      class="invisible absolute left-1/2 top-full z-30 mt-1 w-64 -translate-x-1/2 rounded-lg border border-border bg-surface p-3 text-left text-sm font-normal tracking-normal text-muted-strong opacity-0 shadow-lift transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
    >
      {{ text }}
    </span>
  </span>
</template>
