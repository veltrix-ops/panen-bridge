<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ArrowLeft, Sprout } from '@lucide/vue'
</script>

<template>
  <div class="flex min-h-screen flex-col bg-bg">
    <header class="border-b border-border bg-surface">
      <div class="mx-auto flex h-16 w-full max-w-[1100px] items-center justify-between px-4 md:px-6">
        <RouterLink to="/" class="flex items-center gap-2.5">
          <span class="flex size-9 items-center justify-center rounded-md bg-primary-soft text-primary">
            <Sprout class="size-5" aria-hidden="true" />
          </span>
          <span class="font-display text-lg font-bold">PanenBridge</span>
        </RouterLink>
        <RouterLink
          to="/"
          class="inline-flex items-center gap-1.5 text-sm font-medium text-muted-strong hover:text-primary"
        >
          <ArrowLeft class="size-4" aria-hidden="true" />
          Kembali ke beranda
        </RouterLink>
      </div>
    </header>

    <main id="main" class="flex flex-1 items-center justify-center px-4 py-10 md:px-6">
      <div class="w-full max-w-[1100px]">
        <slot />
      </div>
    </main>

    <footer class="border-t border-border bg-surface py-4">
      <p class="text-center text-xs text-muted-strong">
        Konsep tahap awal — akun dan data pada halaman ini adalah demo.
      </p>
    </footer>
  </div>
</template>
