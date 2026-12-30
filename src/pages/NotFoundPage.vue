<!-- Halaman 404 dengan beberapa link jalan pulang. -->
<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { MapPinOff } from '@lucide/vue'
import AuthLayout from '../layouts/AuthLayout.vue'

const suggestions = [
  { label: 'Beranda', to: '/' },
  { label: 'Masuk demo', to: '/login' },
  { label: 'Cara kerja PanenBridge', to: '/#how-it-works' },
]
</script>

<template>
  <AuthLayout>
    <div class="mx-auto max-w-lg rounded-lg border border-border bg-surface p-6 text-center shadow-card md:p-8">
      <span class="mx-auto flex size-12 items-center justify-center rounded-full bg-bg text-muted-strong">
        <MapPinOff class="size-6" aria-hidden="true" />
      </span>
      <p class="mt-4 text-xs font-semibold tracking-wide text-muted-strong uppercase">404</p>
      <h1 class="mt-1 font-display text-2xl font-bold">Halaman tidak ditemukan</h1>
      <p class="mt-2 text-sm leading-relaxed text-muted-strong">
        Alamat yang Anda buka tidak tersedia pada versi demo ini. Gunakan tautan berikut.
      </p>

      <ul class="mt-6 space-y-2 text-left">
        <li v-for="item in suggestions" :key="item.to">
          <RouterLink
            :to="item.to"
            class="flex h-11 items-center justify-between rounded-md border border-border px-4 text-sm font-medium text-text hover:bg-bg"
          >
            {{ item.label }}
            <span aria-hidden="true">→</span>
          </RouterLink>
        </li>
      </ul>
    </div>
  </AuthLayout>
</template>
