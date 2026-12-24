<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import DemoTag from '../../components/ui/DemoTag.vue'

interface RequestDetail {
  request: {
    id: string; title: string; targetQuantity: number; minRequestQuantity: number | null; unit: string;
    destination: string; deadline: string; status: string; useServiceProvider: boolean;
  }
  summary: {
    pool: { id: string }
    totals: { committedQuantity: number; receivedQuantity: number; passedQuantity: number; shortfallQuantity: number }
    offers: { id: string; supplierName: string; status: string; offeredQuantity: number; committedQuantity: number }[]
  } | null
  assignments: { serviceType: string; companyName: string; status: string }[]
}

const route = useRoute()
const detail = ref<RequestDetail | null>(null)
const loading = ref(true)
const error = ref('')
const actionError = ref('')
const chatId = ref('')

const requestId = computed(() => String(route.params.id))

async function load() {
  try {
    const result = await apiFetch<{ data: RequestDetail }>(`/buyer/requests/${requestId.value}`)
    detail.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Detail permintaan gagal dimuat.'
  } finally {
    loading.value = false
  }
}

async function act(offerId: string, action: 'accept' | 'reject') {
  actionError.value = ''
  try {
    await apiFetch(`/offers/${offerId}/${action}`, { method: 'POST' })
    await load()
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Aksi offer gagal.'
  }
}

async function createChat() {
  actionError.value = ''
  try {
    const result = await apiFetch<{ data: { id: string } }>(`/requests/${requestId.value}/group-chats`, { method: 'POST' })
    chatId.value = result.data.id
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Chat gagal dibuat.'
  }
}

onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <p v-if="loading" class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong">Memuat detail...</p>
    <p v-else-if="error" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
    <template v-else-if="detail">
      <header class="flex items-start justify-between gap-4">
        <div><p class="text-sm font-semibold text-primary">RFQ pembeli</p><h1 class="mt-1 font-display text-2xl font-bold">{{ detail.request.title }}</h1></div>
        <DemoTag label="Demo data" />
      </header>
      <div class="grid gap-3 rounded-lg border border-border bg-surface p-4 sm:grid-cols-3">
        <div><p class="text-xs text-muted-strong">Target</p><p class="mt-1 font-bold">{{ detail.request.targetQuantity }} {{ detail.request.unit }}</p></div>
        <div><p class="text-xs text-muted-strong">Minimum offer</p><p class="mt-1 font-bold">{{ detail.request.minRequestQuantity ?? '-' }} {{ detail.request.unit }}</p></div>
        <div><p class="text-xs text-muted-strong">Tujuan</p><p class="mt-1 font-bold">{{ detail.request.destination }}</p></div>
      </div>
      <div v-if="detail.assignments.length" class="rounded-lg border border-border bg-surface p-4">
        <p class="text-sm font-semibold">Service Provider terpilih</p>
        <p v-for="item in detail.assignments" :key="item.serviceType" class="mt-2 text-sm">{{ item.serviceType }} · {{ item.companyName }}</p>
      </div>
      <p v-else class="text-sm text-muted-strong">Tidak menggunakan Service Provider.</p>
      <p v-if="detail.request.useServiceProvider" class="text-xs text-muted-strong">Biaya layanan dibayar oleh Buyer dan dicatat terpisah dari harga hasil panen.</p>
      <p v-if="actionError" class="rounded-lg border border-danger-soft bg-danger-soft p-3 text-sm text-danger">{{ actionError }}</p>

      <div class="flex flex-wrap gap-2">
        <button v-if="!chatId" type="button" class="rounded-md border border-primary px-4 py-2.5 text-sm font-semibold text-primary" @click="createChat">Buat Group Chat</button>
        <RouterLink v-else :to="`/app/buyer/chats/${chatId}`" class="rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary">Buka percakapan</RouterLink>
      </div>

      <div>
        <h2 class="font-display text-lg font-bold">Penawaran supplier</h2>
        <p v-if="!detail.summary?.offers.length" class="mt-3 text-sm text-muted-strong">Belum ada penawaran.</p>
        <div v-else class="mt-3 grid gap-3">
          <article v-for="offer in detail.summary.offers" :key="offer.id" class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4">
            <div><p class="font-semibold">{{ offer.supplierName }}</p><p class="text-sm text-muted-strong">{{ offer.offeredQuantity }} kg · {{ offer.status }}</p></div>
            <div v-if="offer.status === 'submitted' || offer.status === 'pending_approval'" class="flex gap-2">
              <button type="button" class="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-on-primary" @click="act(offer.id, 'accept')">Terima</button>
              <button type="button" class="rounded-md border border-danger px-3 py-2 text-sm font-semibold text-danger" @click="act(offer.id, 'reject')">Tolak</button>
            </div>
          </article>
        </div>
      </div>
      <RouterLink v-if="detail.summary" :to="`/app/buyer/pools/${detail.summary.pool.id}`" class="inline-flex text-sm font-semibold text-primary">Lihat PanenPool</RouterLink>
    </template>
  </section>
</template>
