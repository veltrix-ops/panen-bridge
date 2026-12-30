<script setup lang="ts">
/** Detail permintaan sisi pemasok: info RFQ + form ajukan kontribusi + chat buyer. */
import { computed, onMounted, ref } from 'vue'
import { MessageCircle } from '@lucide/vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import type { ProfilePreviewDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import type { DeliveryAddress } from '../../../shared/address'
import { apiFetch, ApiError } from '../../lib/http'
import { formatAge, formatDate, formatNumber, formatOfferPrice } from '../../lib/format'
import { successDialog } from '../../lib/feedback'
import { useUnsavedGuard } from '../../lib/unsaved'
import DateInput from '../../components/ui/DateInput.vue'
import DeliveryAddressText from '../../components/ui/DeliveryAddressText.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import DetailSkeleton from '../../components/skeleton/DetailSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import MoneyInput from '../../components/ui/MoneyInput.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import TargetBar from '../../components/ui/TargetBar.vue'
import ProfilePreviewCard from '../../components/profile/ProfilePreviewCard.vue'

// bentuk response /pools/requests/:id (yang dipakai halaman ini).
interface Summary {
  deliveryAddress: DeliveryAddress | null
  request: {
    id: string
    title: string
    targetQuantity: number
    minRequestQuantity: number | null
    unit: string
    destination: string
    deadline: string
    createdAt: string
    provinceName: string | null
    regencyName: string | null
    districtName: string | null
    status: string
    buyerProfile: ProfilePreviewDto | null
  }
  pool: { id: string; status: string; intakeOpen: boolean; closedAt: string | null }
  totals: { committedQuantity: number }
  serviceAssignments: { serviceType: string; companyName: string; status: string }[]
}

interface MyOffer {
  id: string
  requestId: string
  status: string
  offeredQuantity: number
  proposedPrice: number | null
  rejectionReason: string | null
}

const route = useRoute()
const router = useRouter()
const requestId = computed(() => String(route.params.id))
const summary = ref<Summary | null>(null)
const myOffer = ref<MyOffer | null>(null)
const quantity = ref<number | ''>('')
const availabilityDate = ref('')
const price = ref<number | undefined>()
const notes = ref('')
const loading = ref(true)
const skeleton = useSkeleton(loading)
const submitting = ref(false)
const startingChat = ref(false)
const loadError = ref('')
const error = ref('')
const chatError = ref('')

/** Kontribusi yang gugur boleh diajukan ulang. */
const active = computed(() =>
  myOffer.value && !['rejected', 'cancelled', 'failed'].includes(myOffer.value.status) ? myOffer.value : null,
)
// sisa kg yang masih dibutuhkan.
const remaining = computed(() =>
  summary.value
    ? Math.max(summary.value.request.targetQuantity - summary.value.totals.committedQuantity, 0)
    : 0,
)
// form cuma aktif kalau intake masih buka.
const canOffer = computed(() => {
  const value = summary.value
  if (!value) return false
  return (
    value.pool.intakeOpen &&
    !value.pool.closedAt &&
    ['open', 'partially_fulfilled'].includes(value.request.status)
  )
})
const region = computed(() => {
  const request = summary.value?.request
  return [
    { label: 'Provinsi', value: request?.provinceName },
    { label: 'Kabupaten/Kota', value: request?.regencyName },
    { label: 'Kecamatan', value: request?.districtName },
  ]
})

// detail + offer sendiri diambil paralel.
async function load() {
  loadError.value = ''
  try {
    const [detail, offers] = await Promise.all([
      apiFetch<{ data: Summary }>(`/pools/requests/${requestId.value}`),
      apiFetch<{ data: MyOffer[] }>('/offers/my'),
    ])
    summary.value = detail.data
    myOffer.value = offers.data.find((row) => row.requestId === requestId.value) ?? null
  } catch (caught) {
    loadError.value = caught instanceof ApiError ? caught.message : 'Detail permintaan gagal dimuat.'
  } finally {
    loading.value = false
  }
}

// buat warning kalau pindah halaman padahal form keisi.
const dirty = () =>
  !active.value && Boolean(quantity.value || availabilityDate.value || price.value || notes.value.trim())

// kirim kontribusi, reset form, tampilkan success dialog.
async function submit() {
  if (!summary.value) return
  error.value = ''
  if (!price.value) {
    error.value = 'Harga per kg wajib diisi.'
    return
  }
  submitting.value = true
  try {
    const result = await apiFetch<{ data: { id: string } }>(`/pools/${summary.value.pool.id}/offers`, {
      method: 'POST',
      body: JSON.stringify({
        offeredQuantity: Number(quantity.value),
        proposedPrice: price.value,
        availabilityDate: availabilityDate.value || undefined,
        notes: notes.value,
      }),
    })
    const title = summary.value.request.title
    quantity.value = ''
    price.value = undefined
    availabilityDate.value = ''
    notes.value = ''
    await load()
    successDialog.value = {
      title: 'Kontribusi diajukan',
      message: `Buyer akan meninjau kontribusi Anda untuk "${title}".`,
      primary: { label: 'Lihat kontribusi', to: `/app/supplier/contributions/${result.data.id}` },
      secondary: { label: 'Ke dashboard', to: '/app/supplier' },
    }
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Kontribusi gagal diajukan.'
  } finally {
    submitting.value = false
  }
}

// buka/bikin DM dengan buyer.
async function startBuyerChat() {
  const buyer = summary.value?.request.buyerProfile
  if (!buyer || startingChat.value) return
  startingChat.value = true
  chatError.value = ''
  try {
    const result = await apiFetch<{ data: { id: string } }>('/private-chats', {
      method: 'POST',
      body: JSON.stringify({ userId: buyer.userId }),
    })
    await router.push(`/app/supplier/chats/private/${result.data.id}`)
  } catch (caught) {
    chatError.value = caught instanceof ApiError ? caught.message : 'Chat pribadi gagal dibuka.'
  } finally {
    startingChat.value = false
  }
}

onMounted(load)
useUnsavedGuard(dirty)
</script>

<template>
  <section class="space-y-4">
    <DetailSkeleton v-if="skeleton" variant="supplier-request" />
    <ErrorState v-else-if="loadError" :message="loadError" @retry="load" />

    <template v-else-if="summary">
      <PageHeader :title="summary.request.title">
        <template #meta>
          <StatusBadge v-bind="statusMeta('rfq', summary.request.status)" />
        </template>
      </PageHeader>

      <p class="-mt-2 text-sm text-muted">Dipublikasikan {{ formatAge(summary.request.createdAt) }}</p>

      <div class="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <!-- kolom kiri: detail permintaan. -->
        <div class="card divide-y divide-border">
          <div class="space-y-4 p-5">
            <TargetBar
              :value="summary.totals.committedQuantity"
              :target="summary.request.targetQuantity"
              label="terkumpul"
            />
            <dl class="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div>
                <dt class="text-sm text-muted">Masih dibutuhkan</dt>
                <dd class="font-display text-xl font-bold text-primary tabular-nums">
                  {{ formatNumber(remaining) }} kg
                </dd>
              </div>
              <div>
                <dt class="text-sm text-muted">Minimum kontribusi</dt>
                <dd class="font-display text-xl font-bold tabular-nums">
                  {{ formatNumber(summary.request.minRequestQuantity ?? 0) }} kg
                </dd>
              </div>
              <div>
                <dt class="text-sm text-muted">tenggat</dt>
                <dd class="font-display text-xl font-bold">{{ formatDate(summary.request.deadline) }}</dd>
              </div>
            </dl>
          </div>

          <div class="p-5">
            <h2 class="font-display text-base font-bold">Wilayah pemasok</h2>
            <dl class="mt-3 grid gap-4 text-sm sm:grid-cols-3">
              <div v-for="item in region" :key="item.label">
                <dt class="text-muted">{{ item.label }}</dt>
                <dd class="font-semibold">{{ item.value || 'Semua' }}</dd>
              </div>
            </dl>
          </div>

          <div class="p-5 text-sm">
            <h2 class="font-display text-base font-bold">Tujuan pengiriman</h2>
            <DeliveryAddressText v-if="summary.deliveryAddress" class="mt-2" :address="summary.deliveryAddress" />
            <template v-else>
              <p class="mt-2 font-semibold">{{ summary.request.destination }}</p>
              <p class="text-muted">Alamat lengkap tampil setelah kontribusi Anda dikonfirmasi.</p>
            </template>
          </div>

          <div class="p-5 text-sm">
            <h2 class="font-display text-base font-bold">Buyer</h2>
            <ProfilePreviewCard v-if="summary.request.buyerProfile" class="mt-2" :profile="summary.request.buyerProfile" />
            <p v-else class="mt-2 text-muted">Profil buyer tidak tersedia.</p>
          </div>

          <div v-if="summary.serviceAssignments.length" class="p-5 text-sm">
            <h2 class="font-display text-base font-bold">Mitra layanan</h2>
            <p class="text-muted">Biaya layanan dibayar buyer.</p>
            <ul class="mt-2 divide-y divide-border">
              <li
                v-for="item in summary.serviceAssignments"
                :key="item.serviceType"
                class="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <span>
                  <span class="font-semibold">{{ item.companyName }}</span>
                  <span class="text-muted">, {{ item.serviceType }}</span>
                </span>
                <StatusBadge v-bind="statusMeta('serviceAssignment', item.status)" />
              </li>
            </ul>
          </div>
        </div>

        <!-- kolom kanan: status kontribusi atau form pengajuan. -->
        <div class="card p-5">
          <template v-if="active">
            <div class="flex items-start justify-between gap-2">
              <h2 class="font-display text-base font-bold">Kontribusi Anda</h2>
              <StatusBadge v-bind="statusMeta('offer', active.status)" />
            </div>
            <p class="mt-3 font-display text-2xl font-bold tabular-nums">
              {{ formatNumber(active.offeredQuantity) }} kg
            </p>
            <p class="text-sm text-muted-strong">{{ formatOfferPrice(active.proposedPrice, 'kg', 'Harga belum diisi') }}</p>
            <RouterLink :to="`/app/supplier/contributions/${active.id}`" class="btn btn-primary mt-4 w-full">
              Lihat dan ubah
            </RouterLink>
          </template>

          <p v-else-if="!canOffer" class="text-sm text-muted-strong">
            Permintaan ini sudah tidak menerima kontribusi.
          </p>

          <template v-else>
            <h2 class="font-display text-base font-bold">Ajukan kontribusi</h2>
            <p v-if="myOffer?.status === 'rejected'" class="mt-2 text-sm text-danger">
              Pengajuan sebelumnya ditolak{{ myOffer.rejectionReason ? `: ${myOffer.rejectionReason}` : '.' }}
            </p>
            <form class="mt-3 space-y-3" @submit.prevent="submit">
              <label class="block">
                <span class="field-label">Jumlah (kg)</span>
                <input
                  v-model="quantity"
                  type="number"
                  :min="summary.request.minRequestQuantity ?? 0.01"
                  :max="remaining"
                  step="0.01"
                  required
                  class="field-input"
                  placeholder="Contoh: 500"
                />
                <span class="field-hint block">
                  {{ formatNumber(summary.request.minRequestQuantity ?? 0) }} sampai {{ formatNumber(remaining) }} kg
                </span>
              </label>
              <div>
                <label class="field-label" for="offer-price">Harga per kg</label>
                <MoneyInput id="offer-price" v-model="price" placeholder="Contoh: 28.000" />
              </div>
              <label class="block">
                <span class="field-label">Tanggal tersedia <span class="font-normal text-muted">opsional</span></span>
                <DateInput v-model="availabilityDate" />
              </label>
              <label class="block">
                <span class="field-label">Catatan <span class="font-normal text-muted">opsional</span></span>
                <textarea v-model="notes" class="field-textarea" placeholder="Contoh: panen pagi, dikemas karung 25 kg" />
              </label>
              <p v-if="error" class="text-sm text-danger" role="alert">{{ error }}</p>
              <button type="submit" class="btn btn-primary w-full" :disabled="submitting">
                {{ submitting ? 'Mengirim...' : 'Ajukan kontribusi' }}
              </button>
            </form>
          </template>
        </div>
      </div>

      <div v-if="summary.request.buyerProfile" class="space-y-2">
        <p v-if="chatError" class="text-sm text-danger" role="alert">{{ chatError }}</p>
        <button
          type="button"
          class="btn btn-primary w-full sm:w-auto"
          :disabled="startingChat"
          :aria-busy="startingChat"
          @click="startBuyerChat"
        >
          <MessageCircle class="size-4" aria-hidden="true" />
          {{ startingChat ? 'Membuka chat...' : 'Chat dengan pembuat permintaan' }}
        </button>
      </div>
    </template>
  </section>
</template>
