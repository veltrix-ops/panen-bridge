<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { apiFetch } from '../../lib/http'
import DemoTag from '../../components/ui/DemoTag.vue'
const summary = ref<{ summary: { request: { title: string }; totals: { committedQuantity: number; receivedQuantity: number; passedQuantity: number } } | null } | null>(null)
onMounted(async () => {
  try {
    const result = await apiFetch<{ data: typeof summary.value }>('/demo/summary')
    summary.value = result.data
  } catch {
    summary.value = null
  }
})
</script>
<template>
  <section class="space-y-5">
    <header class="flex items-start justify-between"><div><p class="text-sm font-semibold text-primary">Ringkasan transaksi</p><h1 class="mt-1 font-display text-2xl font-bold">Dashboard Buyer</h1></div><DemoTag label="Demo data" /></header>
    <div v-if="summary?.summary" class="grid gap-3 sm:grid-cols-3">
      <article class="rounded-lg border border-border bg-surface p-4"><p class="text-sm text-muted-strong">Committed</p><p class="mt-2 font-display text-2xl font-bold">{{ summary.summary.totals.committedQuantity }} kg</p></article>
      <article class="rounded-lg border border-border bg-surface p-4"><p class="text-sm text-muted-strong">Received</p><p class="mt-2 font-display text-2xl font-bold">{{ summary.summary.totals.receivedQuantity }} kg</p></article>
      <article class="rounded-lg border border-border bg-surface p-4"><p class="text-sm text-muted-strong">QC-Passed</p><p class="mt-2 font-display text-2xl font-bold">{{ summary.summary.totals.passedQuantity }} kg</p></article>
    </div>
    <div class="flex gap-3"><RouterLink to="/app/buyer/requests" class="rounded-md border border-border px-4 py-2.5 text-sm font-semibold">Permintaan saya</RouterLink><RouterLink to="/app/buyer/requests/create" class="rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary">Buat RFQ</RouterLink></div>
  </section>
</template>
