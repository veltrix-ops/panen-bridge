<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import DemoTag from '../../components/ui/DemoTag.vue'

interface Summary {
  request: { title: string; targetQuantity: number; unit: string }
  totals: { committedQuantity: number; receivedQuantity: number; passedQuantity: number; rejectedQuantity: number; passRate: number; commitmentProgress: number; receivedProgress: number; passedProgress: number }
  offers: { id: string; supplierName: string; status: string; offeredQuantity: number; committedQuantity: number }[]
  batches: { id: string; code: string; supplierName: string; receivedQuantity: number; passedQuantity: number; rejectedQuantity: number }[]
}
const route = useRoute()
const data = ref<Summary | null>(null)
const error = ref('')
onMounted(async () => {
  try {
    const result = await apiFetch<{ data: Summary }>(`/pools/${String(route.params.id)}`)
    data.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'PanenPool gagal dimuat.'
  }
})
</script>

<template>
  <section class="space-y-5">
    <header class="flex items-start justify-between"><div><p class="text-sm font-semibold text-primary">PanenPool</p><h1 class="mt-1 font-display text-2xl font-bold">{{ data?.request.title || 'Detail pool' }}</h1></div><DemoTag label="Demo data" /></header>
    <p v-if="error" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
    <template v-else-if="data">
      <div class="grid gap-3 sm:grid-cols-3">
        <article class="rounded-lg border border-border bg-surface p-4"><p class="text-sm text-muted-strong">Committed</p><p class="mt-2 font-display text-2xl font-bold">{{ data.totals.committedQuantity }} kg</p><p class="mt-1 text-xs">{{ data.totals.commitmentProgress }}%</p></article>
        <article class="rounded-lg border border-border bg-surface p-4"><p class="text-sm text-muted-strong">Received</p><p class="mt-2 font-display text-2xl font-bold">{{ data.totals.receivedQuantity }} kg</p><p class="mt-1 text-xs">{{ data.totals.receivedProgress }}%</p></article>
        <article class="rounded-lg border border-border bg-surface p-4"><p class="text-sm text-muted-strong">QC-Passed</p><p class="mt-2 font-display text-2xl font-bold">{{ data.totals.passedQuantity }} kg</p><p class="mt-1 text-xs">{{ data.totals.passRate }}% pass rate</p></article>
      </div>
      <div class="rounded-lg border border-border bg-surface p-4">
        <h2 class="font-display font-bold">Kontribusi supplier</h2>
        <div v-for="offer in data.offers" :key="offer.id" class="mt-3 flex justify-between border-t border-border pt-3 text-sm"><span>{{ offer.supplierName }}</span><span>{{ offer.committedQuantity }} kg · {{ offer.status }}</span></div>
      </div>
    </template>
  </section>
</template>
