<script setup lang="ts">
/** Detail kontribusi supplier: lihat status, konfirmasi komitmen, atau ajukan ubah jumlah/harga. */
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatNumber, formatOfferPrice } from '../../lib/format'
import { toast } from '../../lib/feedback'
import { useUnsavedGuard } from '../../lib/unsaved'
import {
  canEdit,
  contributionStatus,
  hasPendingChange,
  type MyContribution,
} from '../../lib/contribution'
import ConfirmDialog from '../../components/ui/ConfirmDialog.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import DetailSkeleton from '../../components/skeleton/DetailSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import MoneyInput from '../../components/ui/MoneyInput.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

const route = useRoute()
const offer = ref<MyContribution | null>(null)
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')
const actionError = ref('')
const busy = ref(false)
// dialog mana yang lagi terbuka
const dialog = ref<'' | 'commit' | 'change'>('')
const editing = ref(false)
const quantity = ref<number | ''>('')
const price = ref<number | undefined>()

const offerId = computed(() => String(route.params.id))
// tombol kirim cuma valid kalau jumlah atau harga beda dari sekarang
const changed = computed(
  () =>
    offer.value !== null &&
    (Number(quantity.value) !== offer.value.offeredQuantity || price.value !== offer.value.proposedPrice),
)
// selisih dihitung dari pengajuan awal, bukan dari angka terakhir
const difference = computed(() =>
  offer.value ? Number(quantity.value) - (offer.value.initialQuantity ?? offer.value.offeredQuantity) : 0,
)
const signed = (value: number) => `${value > 0 ? '+' : ''}${formatNumber(value)}`

const changeMessage = computed(() => {
  if (!offer.value) return ''
  const initial = offer.value.initialQuantity ?? offer.value.offeredQuantity
  const summary = difference.value
    ? `${difference.value > 0 ? 'menambah' : 'mengurangi'} ${formatNumber(Math.abs(difference.value))} kg dari pengajuan awal ${formatNumber(initial)} kg`
    : 'mengubah kontribusi Anda'
  return `Buyer akan diberi tahu bahwa Anda ${summary}. Buyer dapat menerima atau menolak; sebelum itu jumlah lama tetap berlaku.`
})

// API belum dipakai per id, jadi ambil list milik sendiri lalu cari
async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: MyContribution[] }>('/offers/my')
    offer.value = result.data.find((row) => row.id === offerId.value) ?? null
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Kontribusi gagal dimuat.'
  } finally {
    loading.value = false
  }
}

// prefill pakai nilai pending kalau masih ada pengajuan yang belum diputus
function startEdit() {
  if (!offer.value) return
  quantity.value = offer.value.pendingQuantity ?? offer.value.offeredQuantity
  price.value = offer.value.pendingPrice ?? offer.value.proposedPrice ?? undefined
  actionError.value = ''
  editing.value = true
}

// validasi dulu, baru buka dialog konfirmasi
function review() {
  actionError.value = ''
  if (!price.value) actionError.value = 'Harga per kg wajib diisi.'
  else if (!changed.value) actionError.value = 'Belum ada yang diubah.'
  else dialog.value = 'change'
}

// satu handler untuk dua aksi: commit atau kirim perubahan
async function run() {
  if (!offer.value) return
  const kind = dialog.value
  busy.value = true
  actionError.value = ''
  try {
    if (kind === 'commit') {
      await apiFetch(`/offers/${offer.value.id}/confirm-commitment`, { method: 'POST' })
    } else {
      await apiFetch(`/offers/${offer.value.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity: Number(quantity.value), price: price.value }),
      })
      editing.value = false
    }
    toast(kind === 'commit' ? 'Komitmen dikonfirmasi' : 'Perubahan dikirim ke buyer')
    await load()
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Aksi gagal diproses.'
  } finally {
    busy.value = false
    dialog.value = ''
  }
}

// pindah id di route yang sama = muat ulang
watch(offerId, load)
onMounted(load)
// warning kalau mau pergi padahal editan belum dikirim
useUnsavedGuard(() => editing.value && changed.value)
</script>

<template>
  <section class="space-y-4">
    <DetailSkeleton v-if="skeleton" variant="contribution" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <EmptyState v-else-if="!offer" title="Kontribusi tidak ditemukan" />
    <template v-else>
      <PageHeader :title="offer.title">
        <template #meta>
          <StatusBadge v-bind="contributionStatus(offer)" />
        </template>
      </PageHeader>

      <!-- CTA paling penting saat buyer sudah setuju -->
      <div
        v-if="offer.status === 'accepted'"
        class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/40 bg-warning-soft/60 px-4 py-3 text-sm text-harvest"
      >
        <p class="font-semibold">Buyer menyetujui kontribusi Anda. Konfirmasi agar jumlahnya dihitung.</p>
        <button type="button" class="btn btn-primary" @click="dialog = 'commit'">Konfirmasi komitmen</button>
      </div>
      <p v-if="offer.status === 'rejected'" class="rounded-xl border border-danger/25 bg-danger-soft/40 px-4 py-3 text-sm text-danger">
        Ditolak buyer{{ offer.rejectionReason ? `: ${offer.rejectionReason}` : '.' }}
      </p>

      <div class="card divide-y divide-border">
        <dl class="grid grid-cols-2 gap-4 p-5 lg:grid-cols-4">
          <div>
            <dt class="text-sm text-muted">Jumlah</dt>
            <dd class="font-display text-xl font-bold tabular-nums">{{ formatNumber(offer.offeredQuantity) }} kg</dd>
          </div>
          <div>
            <dt class="text-sm text-muted">Harga</dt>
            <dd class="font-display text-xl font-bold tabular-nums">
              {{ formatOfferPrice(offer.proposedPrice, 'kg', 'Belum diisi') }}
            </dd>
          </div>
          <div>
            <dt class="text-sm text-muted">Terkonfirmasi</dt>
            <dd class="font-display text-xl font-bold tabular-nums">{{ formatNumber(offer.committedQuantity) }} kg</dd>
          </div>
          <div>
            <dt class="text-sm text-muted">Tanggal tersedia</dt>
            <dd class="font-display text-xl font-bold">{{ formatDate(offer.availabilityDate) }}</dd>
          </div>
        </dl>

        <!-- status pengajuan perubahan -->
        <p v-if="hasPendingChange(offer)" class="bg-warning-soft/50 px-5 py-3 text-sm text-harvest" role="status">
          Menunggu keputusan buyer: {{ formatNumber(offer.pendingQuantity!) }} kg,
          {{ formatOfferPrice(offer.pendingPrice, 'kg') }}.
        </p>
        <p v-else-if="offer.changeDecision" class="px-5 py-3 text-sm" :class="offer.changeDecision === 'accepted' ? 'text-primary' : 'text-danger'">
          Perubahan terakhir {{ offer.changeDecision === 'accepted' ? 'diterima' : 'ditolak' }} buyer.
        </p>

        <!-- form edit; kalau nggak lagi edit, tampilkan link dan tombol ubah -->
        <form v-if="editing" class="space-y-3 p-5" @submit.prevent="review">
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="block">
              <span class="field-label">Jumlah baru (kg)</span>
              <input
                v-model="quantity"
                type="number"
                :min="offer.minRequestQuantity ?? 0.01"
                step="0.01"
                required
                class="field-input"
              />
              <span class="field-hint block">
                Pengajuan awal {{ formatNumber(offer.initialQuantity ?? offer.offeredQuantity) }} kg<template v-if="difference"> ({{ signed(difference) }} kg)</template>
              </span>
            </label>
            <div>
              <label class="field-label" for="change-price">Harga per kg</label>
              <MoneyInput id="change-price" v-model="price" placeholder="Contoh: 28.000" />
            </div>
          </div>
          <p class="text-sm text-muted-strong">Buyer akan diberi tahu dan dapat menerima atau menolak perubahan.</p>
          <p v-if="actionError" class="text-sm text-danger" role="alert">{{ actionError }}</p>
          <div class="flex justify-end gap-2">
            <button type="button" class="btn btn-secondary" @click="editing = false">Batal</button>
            <button type="submit" class="btn btn-primary">Kirim perubahan</button>
          </div>
        </form>

        <div v-else class="flex flex-wrap items-center justify-between gap-3 p-5">
          <nav class="link-row" aria-label="Tautan kontribusi">
            <RouterLink :to="`/app/supplier/requests/${offer.requestId}`">Lihat permintaan</RouterLink>
            <RouterLink v-if="offer.batchCount" to="/app/supplier/batches">Batch dan mutu</RouterLink>
            <RouterLink to="/app/supplier/chats">Chat</RouterLink>
          </nav>
          <button v-if="canEdit(offer)" type="button" class="btn btn-primary" @click="startEdit">
            Ubah jumlah atau harga
          </button>
          <p v-if="actionError" class="w-full text-sm text-danger" role="alert">{{ actionError }}</p>
        </div>
      </div>
    </template>

    <ConfirmDialog
      :open="Boolean(dialog)"
      :title="dialog === 'commit' ? 'Konfirmasi komitmen ini?' : 'Kirim perubahan ke buyer?'"
      :message="dialog === 'commit' ? 'Jumlah akan dihitung pada permintaan buyer.' : changeMessage"
      :confirm-label="dialog === 'commit' ? 'Konfirmasi' : 'Kirim'"
      :busy="busy"
      @confirm="run"
      @cancel="dialog = ''"
    />
  </section>
</template>
