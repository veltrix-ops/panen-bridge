<script setup lang="ts">
import { RouterLink } from 'vue-router'
import DemoTag from '../../components/ui/DemoTag.vue'
</script>
<template>
  <section class="space-y-5">
    <header class="flex items-start justify-between"><div><p class="text-sm font-semibold text-primary">Area supplier</p><h1 class="mt-1 font-display text-2xl font-bold">Dashboard Supplier</h1></div><DemoTag label="Demo data" /></header>
    <div class="grid gap-3 sm:grid-cols-2">
      <RouterLink to="/app/supplier/requests" class="rounded-lg border border-border bg-surface p-5 hover:border-primary"><p class="font-display font-bold">Cari permintaan</p><p class="mt-2 text-sm text-muted-strong">Filter RFQ berdasarkan wilayah dan quantity.</p></RouterLink>
      <RouterLink to="/app/supplier/contributions" class="rounded-lg border border-border bg-surface p-5 hover:border-primary"><p class="font-display font-bold">Kontribusi saya</p><p class="mt-2 text-sm text-muted-strong">Pantau status offer dan konfirmasi komitmen.</p></RouterLink>
    </div>
  </section>
</template>
