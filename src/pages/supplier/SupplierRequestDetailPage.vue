<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import DemoTag from '../../components/ui/DemoTag.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import ProfilePreviewCard from '../../components/profile/ProfilePreviewCard.vue'
import type { ProfilePreviewDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'

interface Summary {
  request: {
    id: string
    title: string
    commodity: string
    targetQuantity: number
    minRequestQuantity: number | null
    unit: string
    destination: string
    deadline: string
    useServiceProvider: boolean
    provinceName: string | null
    regencyName: string | null
    districtName: string | null
    serviceCostPayer: 'buyer'
    status: string
    buyerUserId: string
    buyerProfile: ProfilePreviewDto | null
  }
  pool: { id: string; status: string; intakeOpen: boolean; closedAt: string | null }
  totals: { committedQuantity: number; shortfallQuantity: number }
  serviceAssignments: { serviceType: string; providerProfileId: string; companyName: string; status: string }[]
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

const regionLabel = computed(() => {
  const request = summary.value?.request
  if (!request) return 'Wilayah belum diisi'
  return [request.districtName, request.regencyName, request.provinceName].filter(Boolean).join(', ') || 'Wilayah belum diisi'
})

const canOffer = computed(() => {
  const value = summary.value
  if (!value) return false
  return (
    value.pool.intakeOpen &&
    !value.pool.closedAt &&
    (value.request.status === 'open' || value.request.status === 'partially_fulfilled')
  )
})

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
    await load()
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
    <p v-else-if="error && !summary" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
    <template v-else-if="summary">
      <header class="flex flex-wrap items-start justify-between gap-4">
        <div><p class="text-sm font-semibold text-primary">Permintaan terbuka</p><h1 class="mt-1 font-display text-2xl font-bold">{{ summary.request.title }}</h1></div>
        <div class="flex flex-wrap items-center justify-end gap-2">
          <StatusBadge v-bind="statusMeta('rfq', summary.request.status)" />
          <StatusBadge v-bind="statusMeta('pool', summary.pool.status)" />
          <DemoTag label="Demo data" />
        </div>
      </header>
      <div v-if="summary.request.buyerProfile" class="rounded-lg border border-border bg-surface p-4">
        <p class="mb-2 text-xs font-semibold tracking-wide text-muted-strong uppercase">
          Profil Buyer
        </p>
        <ProfilePreviewCard :profile="summary.request.buyerProfile" />
      </div>
      <div class="grid gap-3 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div><p class="text-xs text-muted-strong">Komoditas</p><p class="mt-1 font-bold">{{ summary.request.commodity }}</p></div>
        <div><p class="text-xs text-muted-strong">Target</p><p class="mt-1 font-bold">{{ summary.request.targetQuantity }} {{ summary.request.unit }}</p></div>
        <div><p class="text-xs text-muted-strong">Minimum offer</p><p class="mt-1 font-bold">{{ summary.request.minRequestQuantity ?? '-' }} {{ summary.request.unit }}</p></div>
        <div><p class="text-xs text-muted-strong">Wilayah target</p><p class="mt-1 font-bold">{{ regionLabel }}</p></div>
        <div class="sm:col-span-2 lg:col-span-4"><p class="text-xs text-muted-strong">Tujuan pengiriman</p><p class="mt-1 font-semibold">{{ summary.request.destination }} · Deadline {{ summary.request.deadline }}</p></div>
      </div>

      <div v-if="summary.request.useServiceProvider" class="rounded-lg border border-border bg-surface p-4">
        <p class="text-sm font-semibold">Service Provider yang dipilih Buyer</p>
        <div v-if="summary.serviceAssignments.length" class="mt-3 grid gap-2">
          <div v-for="assignment in summary.serviceAssignments" :key="assignment.serviceType" class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3">
            <div>
              <p class="text-sm font-semibold">{{ assignment.serviceType }}</p>
              <p class="text-sm text-muted-strong">{{ assignment.companyName }}</p>
            </div>
            <StatusBadge v-bind="statusMeta('serviceAssignment', assignment.status)" />
          </div>
        </div>
        <p v-else class="mt-2 text-sm text-muted-strong">Belum ada perusahaan provider yang tercatat.</p>
        <p class="mt-3 rounded-md bg-primary-soft/40 p-3 text-sm text-primary">
          Penanggung biaya layanan: <strong>Buyer</strong>. Biaya Service Provider/logistik dicatat terpisah dari harga hasil panen.
        </p>
      </div>
      <p v-else class="text-sm text-muted-strong">Request ini tidak menggunakan Service Provider.</p>

      <p v-if="success" class="rounded-lg border border-primary-soft bg-primary-soft p-4 text-sm text-primary">
        {{ success }}
        <RouterLink to="/app/supplier/contributions" class="ml-1 font-semibold underline">Lihat Kontribusi saya</RouterLink>
      </p>
      <p v-if="error" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
      <p v-if="!canOffer" class="rounded-lg border border-border bg-surface p-4 text-sm text-muted-strong">
        Permintaan ini sudah tidak menerima penawaran baru. Lihat kontribusi Anda yang sudah ada untuk status terbaru.
      </p>
      <form v-else class="grid gap-4 rounded-lg border border-border bg-surface p-5 md:grid-cols-2" @submit.prevent="submitOffer">
        <label class="space-y-1">
          <span class="text-sm font-semibold">Quantity penawaran ({{ summary.request.unit }})</span>
          <input v-model.number="offeredQuantity" type="number" min="0.01" step="0.01" required class="h-11 w-full rounded-md border border-border px-3" />
          <span class="block text-xs text-muted-strong">Minimal {{ summary.request.minRequestQuantity ?? '-' }} {{ summary.request.unit }} · sisa kebutuhan {{ Math.max(summary.request.targetQuantity - summary.totals.committedQuantity, 0) }} {{ summary.request.unit }}</span>
        </label>
        <label class="space-y-1"><span class="text-sm font-semibold">Harga per unit</span><input v-model.number="proposedPrice" type="number" min="0" step="0.01" class="h-11 w-full rounded-md border border-border px-3" /></label>
        <label class="space-y-1"><span class="text-sm font-semibold">Tanggal tersedia</span><input v-model="availabilityDate" type="date" class="h-11 w-full rounded-md border border-border px-3" /></label>
        <label class="space-y-1"><span class="text-sm font-semibold">Catatan</span><input v-model="notes" class="h-11 w-full rounded-md border border-border px-3" /></label>
        <div class="md:col-span-2"><button type="submit" :disabled="submitting" class="h-11 rounded-md bg-primary px-5 text-sm font-semibold text-on-primary disabled:opacity-50">{{ submitting ? 'Mengirim...' : 'Kirim offer' }}</button></div>
      </form>
    </template>
  </section>
</template>
