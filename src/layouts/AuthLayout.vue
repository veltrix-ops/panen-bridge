<script setup lang="ts">
/** Layout halaman login dan error akses: header simpel plus area konten. */
import { RouterLink } from 'vue-router'
import BrandLogo from '../components/ui/BrandLogo.vue'
import DemoHint from '../components/ui/DemoHint.vue'
</script>

<template>
  <div class="flex min-h-dvh flex-col bg-bg lg:h-dvh">
    <header class="border-b border-border bg-surface">
      <div class="mx-auto flex h-16 w-full max-w-[1100px] items-center justify-between px-4 md:px-6">
        <RouterLink to="/">
          <BrandLogo />
        </RouterLink>
        <div class="flex items-center gap-2">
          <DemoHint />
          <RouterLink to="/" class="btn btn-danger">Keluar demo</RouterLink>
        </div>
      </div>
    </header>

    <!-- Di desktop yang scroll cuma main, header tetap diam. -->
    <main id="main" class="min-h-0 flex-1 px-4 py-6 md:px-6 lg:overflow-y-auto">
      <div class="mx-auto h-full w-full max-w-[1100px]">
        <slot />
      </div>
    </main>
  </div>
</template>
