<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import DemoTag from '../../components/ui/DemoTag.vue'

const route = useRoute()
const offer = ref<{ id: string; title: string; status: string; offeredQuantity: number; acceptedQuantity: number | null; committedQuantity: number; unit: string } | null>(null)
const error = ref('')
onMounted(async () => {
  try {
    const result = await apiFetch<{ data: typeof offer.value[] }>('/offers/my')
    offer.value = result.data.find((row: { id: string } | null) => row?.id === String(route.params.id)) ?? null
    if (!offer.value) error.value = 'Kontribusi tidak ditemukan.'
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Kontribusi gagal dimuat.'
  }
})
</script>
<template>
  <section class="space-y-5">
    <header class="flex items-start justify-between"><div><p class="text-sm font-semibold text-primary">Kontribusi</p><h1 class="mt-1 font-display text-2xl font-bold">{{ offer?.title || 'Detail kontribusi' }}</h1></div><DemoTag label="Demo data" /></header>
    <p v-if="error" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
    <article v-else-if="offer" class="rounded-lg border border-border bg-surface p-5">
      <p class="text-sm text-muted-strong">Status: <strong class="text-text">{{ offer.status }}</strong></p>
      <p class="mt-3 text-lg font-bold">{{ offer.offeredQuantity }} {{ offer.unit }} ditawarkan</p>
      <p class="mt-1 text-sm">Committed: {{ offer.committedQuantity }} {{ offer.unit }}</p>
    </article>
  </section>
</template>
