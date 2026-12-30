<script setup lang="ts">
/** Ikon tanda tanya dengan tooltip pengingat kalau semua data itu demo. */
import { CircleHelp } from '@lucide/vue'
</script>

<template>
  <div class="group relative">
    <button
      type="button"
      class="rounded-full p-1.5 text-muted transition-colors hover:bg-surface-muted hover:text-primary active:bg-border"
      aria-label="Informasi data"
      aria-describedby="demo-hint"
    >
      <CircleHelp class="size-5" aria-hidden="true" />
    </button>
    <!-- Tooltip murni CSS, muncul pas hover atau fokus keyboard. -->
    <p
      id="demo-hint"
      role="tooltip"
      class="invisible absolute right-0 top-full z-40 w-60 rounded-lg bg-text p-3 text-xs text-white group-focus-within:visible group-hover:visible"
    >
      Semua data di aplikasi ini fiktif, hanya untuk kebutuhan demo.
    </p>
  </div>
</template>
