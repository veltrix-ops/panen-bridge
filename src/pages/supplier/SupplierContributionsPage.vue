<script setup lang="ts">
/** Daftar kontribusi milik supplier dengan pencarian, filter status, dan konfirmasi cepat. */
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import { formatNumber, formatOfferPrice } from '../../lib/format'
import { toast } from '../../lib/feedback'
import { contributionStatus, type MyContribution } from '../../lib/contribution'
import { TONE_CARD } from '../../lib/tone'
import ConfirmDialog from '../../components/ui/ConfirmDialog.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import PoolSkeleton from '../../components/skeleton/PoolSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'
import SearchInput from '../../components/ui/SearchInput.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

const rows = ref<MyContribution[]>([])
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')
const actionError = ref('')
const search = ref('')
const filter = ref('')
const confirming = ref<MyContribution | null>(null)
const busy = ref(false)

// filter mengelompokkan berdasarkan tone badge, bukan status mentah
const FILTERS = [
  { value: 'warning', label: 'Perlu perhatian' },
  { value: 'success', label: 'Disetujui' },
  { value: 'neutral', label: 'Diajukan atau dibatalkan' },
  { value: 'danger', label: 'Ditolak atau gagal' },
]

// search judul + filter, semuanya di client
const shown = computed(() =>
  rows.value.filter(
    (row) =>
      row.title.toLowerCase().includes(search.value.toLowerCase()) &&
      (!filter.value || contributionStatus(row).tone === filter.value),
  ),
)

async function load() {
  loading.value = true
  error.value = ''
  try {
    rows.value = (await apiFetch<{ data: MyContribution[] }>('/offers/my')).data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Kontribusi gagal dimuat.'
  } finally {
    loading.value = false
  }
}

// konfirmasi komitmen langsung dari kartu
async function confirm() {
  if (!confirming.value) return
  actionError.value = ''
  busy.value = true
  try {
    await apiFetch(`/offers/${confirming.value.id}/confirm-commitment`, { method: 'POST' })
    toast('Komitmen dikonfirmasi')
    await load()
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Konfirmasi gagal.'
  } finally {
    busy.value = false
    confirming.value = null
  }
}

onMounted(load)
</script>

<template>
  <section class="space-y-4">
    <PageHeader title="Kontribusi saya">
      <template #actions>
        <RouterLink to="/app/supplier/requests" class="btn btn-primary">Cari permintaan</RouterLink>
      </template>
    </PageHeader>

    <!-- toolbar; @submit.prevent biar Enter nggak reload halaman -->
    <form role="search" class="flex flex-wrap gap-2" @submit.prevent>
      <SearchInput v-model="search" label="Cari judul" placeholder="Cari judul" class="min-w-52 flex-1" />
      <select v-model="filter" aria-label="Status" class="field-select !w-auto">
        <option value="">Semua status</option>
        <option v-for="item in FILTERS" :key="item.value" :value="item.value">{{ item.label }}</option>
      </select>
    </form>

    <p v-if="actionError" class="text-sm text-danger" role="alert">{{ actionError }}</p>
    <PoolSkeleton v-if="skeleton" variant="contributions" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <EmptyState
      v-else-if="shown.length === 0"
      :title="rows.length ? 'Tidak ada yang cocok' : 'Belum ada kontribusi'"
    >
      <RouterLink v-if="!rows.length" to="/app/supplier/requests" class="btn btn-primary">Cari permintaan</RouterLink>
    </EmptyState>

    <!-- satu kartu per kontribusi -->
    <ul v-else class="space-y-3">
      <li
        v-for="row in shown"
        :key="row.id"
        class="rounded-xl border p-4"
        :class="TONE_CARD[contributionStatus(row).tone]"
      >
        <div class="flex items-start justify-between gap-3">
          <h2 class="min-w-0 font-display text-base font-bold">{{ row.title }}</h2>
          <StatusBadge v-bind="contributionStatus(row)" />
        </div>
        <p class="mt-2 text-sm text-muted-strong">
          <span class="font-display text-xl font-bold text-text tabular-nums">
            {{ formatNumber(row.offeredQuantity) }} {{ row.unit }}
          </span>
          {{ formatOfferPrice(row.proposedPrice, row.unit, 'Harga belum diisi') }}
        </p>
        <p v-if="row.status === 'rejected' && row.rejectionReason" class="mt-1 text-sm text-danger">
          Alasan: {{ row.rejectionReason }}
        </p>
        <button v-if="row.status === 'accepted'" type="button" class="btn btn-primary mt-3" @click="confirming = row">
          Konfirmasi komitmen
        </button>
        <nav class="link-row mt-3 border-t border-text/10 pt-2" :aria-label="`Tautan ${row.title}`">
          <RouterLink :to="`/app/supplier/contributions/${row.id}`">Lihat detail</RouterLink>
          <RouterLink :to="`/app/supplier/requests/${row.requestId}`">Lihat permintaan</RouterLink>
          <RouterLink v-if="row.batchCount" to="/app/supplier/batches">Batch dan mutu</RouterLink>
          <RouterLink to="/app/supplier/chats">Chat</RouterLink>
        </nav>
      </li>
    </ul>

    <ConfirmDialog
      :open="Boolean(confirming)"
      title="Konfirmasi komitmen ini?"
      :message="confirming ? `${formatNumber(confirming.acceptedQuantity ?? confirming.offeredQuantity)} ${confirming.unit} akan dihitung pada permintaan buyer.` : ''"
      confirm-label="Konfirmasi"
      :busy="busy"
      @confirm="confirm"
      @cancel="confirming = null"
    />
  </section>
</template>
