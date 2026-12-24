<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import DemoTag from '../../components/ui/DemoTag.vue'

interface Summary {
  request: { id: string; title: string; commodity: string; targetQuantity: number; minRequestQuantity: number | null; unit: string; destination: string; deadline: string; useServiceProvider: boolean }
  pool: { id: string }
  totals: { committedQuantity: number; shortfallQuantity: number }
}

const route = useRoute()
const requestId = computed(() => String(route.params.id))
const summary = ref<Summary | null>(null)
const offeredQuantity = ref<number>(500)
const availabilityDate = ref('')
const proposedPrice = ref<number | undefined>()
const notes = ref('')
const loading = ref(true)
const submitting = ref(false)
const error = ref('')
const success = ref('')

async function load() {
  try {
    const result = await apiFetch<{ data: Summary }>(`/pools/requests/${requestId.value}`)
    summary.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Detail request gagal dimuat.'
  } finally {
    loading.value = false
  }
}

async function submitOffer() {
  if (!summary.value) return
  submitting.value = true
  error.value = ''
  success.value = ''
  try {
    await apiFetch(`/pools/${summary.value.pool.id}/offers`, {
      method: 'POST',
      body: JSON.stringify({
        offeredQuantity: offeredQuantity.value,
        proposedPrice: proposedPrice.value,
        availabilityDate: availabilityDate.value || undefined,
        notes: notes.value,
      }),
    })
    success.value = 'Penawaran berhasil dikirim.'
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Penawaran gagal dikirim.'
  } finally {
    submitting.value = false
  }
}

onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <p v-if="loading" class="text-sm text-muted-strong">Memuat detail...</p>
    <p v-else-if="error" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
    <template v-else-if="summary">
      <header class="flex items-start justify-between gap-4"><div><p class="text-sm font-semibold text-primary">Permintaan terbuka</p><h1 class="mt-1 font-display text-2xl font-bold">{{ summary.request.title }}</h1></div><DemoTag label="Demo data" /></header>
      <div class="grid gap-3 rounded-lg border border-border bg-surface p-4 sm:grid-cols-3">
        <div><p class="text-xs text-muted-strong">Komoditas</p><p class="mt-1 font-bold">{{ summary.request.commodity }}</p></div>
        <div><p class="text-xs text-muted-strong">Target</p><p class="mt-1 font-bold">{{ summary.request.targetQuantity }} {{ summary.request.unit }}</p></div>
        <div><p class="text-xs text-muted-strong">Minimum offer</p><p class="mt-1 font-bold">{{ summary.request.minRequestQuantity ?? '-' }} {{ summary.request.unit }}</p></div>
      </div>
      <p class="text-sm text-muted-strong">Tujuan pengiriman: {{ summary.request.destination }} · Deadline: {{ summary.request.deadline }}</p>
      <p v-if="summary.request.useServiceProvider" class="text-sm text-primary">Request menggunakan Service Provider. Pilihan layanan dicatat terpisah dari harga hasil panen.</p>
      <p v-if="success" class="rounded-lg border border-primary-soft bg-primary-soft p-4 text-sm text-primary">{{ success }}</p>
      <form class="grid gap-4 rounded-lg border border-border bg-surface p-5 md:grid-cols-2" @submit.prevent="submitOffer">
        <label class="space-y-1"><span class="text-sm font-semibold">Quantity penawaran ({{ summary.request.unit }})</span><input v-model.number="offeredQuantity" type="number" min="0.01" step="0.01" required class="h-11 w-full rounded-md border border-border px-3" /></label>
        <label class="space-y-1"><span class="text-sm font-semibold">Harga per unit</span><input v-model.number="proposedPrice" type="number" min="0" step="0.01" class="h-11 w-full rounded-md border border-border px-3" /></label>
        <label class="space-y-1"><span class="text-sm font-semibold">Tanggal tersedia</span><input v-model="availabilityDate" type="date" class="h-11 w-full rounded-md border border-border px-3" /></label>
        <label class="space-y-1"><span class="text-sm font-semibold">Catatan</span><input v-model="notes" class="h-11 w-full rounded-md border border-border px-3" /></label>
        <div class="md:col-span-2"><button type="submit" :disabled="submitting" class="h-11 rounded-md bg-primary px-5 text-sm font-semibold text-on-primary disabled:opacity-50">{{ submitting ? 'Mengirim...' : 'Kirim offer' }}</button></div>
      </form>
    </template>
  </section>
</template>
