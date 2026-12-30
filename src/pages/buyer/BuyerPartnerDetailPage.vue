<script setup lang="ts">
/* Detail mitra layanan + form minta harga untuk salah satu permintaan buyer. */
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { ProviderDetailDto, ServiceRequestDetailDto } from '../../../shared/dto'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney, formatNumber } from '../../lib/format'
import AppAlert from '../../components/ui/AppAlert.vue'
import ConfirmDialog from '../../components/ui/ConfirmDialog.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import PartnerSkeleton from '../../components/skeleton/PartnerSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import AvatarInitials from '../../components/ui/AvatarInitials.vue'
import VerifiedIcon from '../../components/ui/VerifiedIcon.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import RatingSummary from '../../components/rating/RatingSummary.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import { useUnsavedGuard } from '../../lib/unsaved'
import DateInput from '../../components/ui/DateInput.vue'
import { successDialog } from '../../lib/feedback'

interface BuyerRequestOption {
  id: string
  title: string
  targetQuantity: number
  unit: string
  destination: string
  deadline: string
  status: string
  poolId: string
  poolStatus: string
}

const route = useRoute()
const provider = ref<ProviderDetailDto | null>(null)
const buyerPools = ref<BuyerRequestOption[]>([])
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')
const submitError = ref('')
const submitting = ref(false)
const created = ref<ServiceRequestDetailDto | null>(null)
const serviceFormRef = ref<HTMLElement | null>(null)
const confirming = ref(false)

const selectedOfferingId = ref('')
const form = ref({
  panenPoolId: '',
  location: '',
  requiredSchedule: '',
  scope: '',
})

const providerId = computed(() => String(route.params.id))
const selectedOffering = computed(
  () => provider.value?.offerings.find((offering) => offering.id === selectedOfferingId.value) ?? null,
)
/* cuma request yang sudah punya pool yang bisa dipilih */
const poolOptions = computed(() => buyerPools.value.filter((row) => Boolean(row.poolId)))
const selectedPool = computed(
  () => poolOptions.value.find((pool) => pool.poolId === form.value.panenPoolId) ?? null,
)

/* lokasi default dari lokasi mitra, fallback ke area jangkauan */
function defaultLocation(): string {
  const location = provider.value?.locations[0]
  if (location) return [location.city, location.province].filter(Boolean).join(', ')
  return provider.value?.coverageAreas[0] ?? ''
}

/* load mitra + request buyer, sekalian prefill form */
async function load() {
  loading.value = true
  error.value = ''
  try {
    const [providerResult, requestsResult] = await Promise.all([
      apiFetch<{ data: ProviderDetailDto }>(`/providers/${providerId.value}`),
      apiFetch<{ data: BuyerRequestOption[] }>('/buyer/requests'),
    ])
    provider.value = providerResult.data
    buyerPools.value = requestsResult.data
    if (!selectedOfferingId.value && providerResult.data.offerings[0]) {
      selectedOfferingId.value = providerResult.data.offerings[0].id
    }
    if (!form.value.location) form.value.location = defaultLocation()
    if (!form.value.panenPoolId && poolOptions.value[0]) {
      form.value.panenPoolId = poolOptions.value[0].poolId
    }
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Detail provider gagal dimuat.'
  } finally {
    loading.value = false
  }
}

/* pilih layanan lalu scroll ke form */
function selectOffering(offeringId: string) {
  selectedOfferingId.value = offeringId
  serviceFormRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

/* kirim permintaan harga setelah dikonfirmasi */
async function submitRequest() {
  if (!provider.value || !selectedOffering.value) return
  confirming.value = false
  submitError.value = ''
  submitting.value = true
  try {
    const result = await apiFetch<{ data: ServiceRequestDetailDto }>('/service-requests', {
      method: 'POST',
      body: JSON.stringify({
        panenPoolId: form.value.panenPoolId,
        serviceType: selectedOffering.value.serviceType,
        location: form.value.location,
        requiredSchedule: form.value.requiredSchedule,
        scope: form.value.scope,
        providerProfileId: provider.value.id,
      }),
    })
    created.value = result.data
    successDialog.value = {
      title: 'Permintaan harga terkirim',
      message: `${provider.value.companyName} akan mengirim harganya.`,
      primary: { label: 'Lihat permintaan', to: `/app/buyer/requests/${result.data.request.requestId}?tab=services` },
      secondary: { label: 'Ke dashboard', to: '/app/buyer' },
    }
  } catch (caught) {
    submitError.value = caught instanceof ApiError ? caught.message : 'Permintaan layanan gagal dibuat.'
  } finally {
    submitting.value = false
  }
}

function startAnother() {
  created.value = null
  submitError.value = ''
}

/* ganti mitra di route yang sama: reset state lalu load ulang */
watch(providerId, () => {
  created.value = null
  selectedOfferingId.value = ''
  form.value = { panenPoolId: '', location: '', requiredSchedule: '', scope: '' }
  load()
})
onMounted(load)

/* prefill otomatis tidak dihitung sebagai isian user */
useUnsavedGuard(
  () =>
    !created.value &&
    Boolean(
      form.value.scope.trim() ||
        form.value.requiredSchedule ||
        (form.value.location && form.value.location !== defaultLocation()),
    ),
)
</script>

<template>
  <section class="space-y-4">
    <PartnerSkeleton v-if="skeleton" variant="detail" />
    <ErrorState v-else-if="error || !provider" :message="error" @retry="load" />

    <template v-else>
      <div class="flex items-center gap-4">
        <AvatarInitials :name="provider.companyName" />
        <PageHeader class="min-w-0 flex-1" :title="provider.companyName">
        <template #meta>
          <VerifiedIcon v-if="provider.verificationStatus === 'verified'" />
          <RatingSummary :rating="provider.rating" />
        </template>
        <template #actions>
          <RouterLink :to="`/app/profile/${provider.userId}`" class="btn btn-soft">Lihat profil</RouterLink>
        </template>
        </PageHeader>
      </div>
      <p v-if="provider.description" class="max-w-2xl text-sm text-muted-strong">{{ provider.description }}</p>

      <!-- kiri info layanan, kanan form -->
      <div class="grid items-start gap-4 lg:grid-cols-[1fr_22rem]">
        <div class="space-y-3">
          <EmptyState v-if="provider.offerings.length === 0" title="Belum ada layanan aktif" />
          <article
            v-for="offering in provider.offerings"
            :key="offering.id"
            class="rounded-xl border p-4"
            :class="selectedOfferingId === offering.id ? 'border-primary bg-primary-soft/30' : 'border-border bg-surface'"
          >
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 class="font-display text-base font-bold">{{ offering.name }}</h2>
                <p class="text-sm text-muted">{{ offering.serviceType }}</p>
              </div>
              <p v-if="offering.indicativePrice !== null" class="font-semibold tabular-nums">
                {{ formatMoney(offering.indicativePrice, 'IDR') }}
              </p>
            </div>
            <p v-if="offering.description" class="mt-2 text-sm">{{ offering.description }}</p>
            <p class="mt-2 text-sm text-muted-strong">
              {{
                [
                  offering.capacity !== null ? `${formatNumber(offering.capacity)} ${offering.capacityUnit ?? ''}` : '',
                  offering.coverageAreas,
                  offering.availability,
                ]
                  .filter(Boolean)
                  .join(', ')
              }}
            </p>
            <p v-if="offering.qualificationDetails" class="mt-1 text-sm text-muted">{{ offering.qualificationDetails }}</p>
            <button
              type="button"
              class="btn mt-3"
              :class="selectedOfferingId === offering.id ? 'btn-primary' : 'btn-soft'"
              :aria-pressed="selectedOfferingId === offering.id"
              @click="selectOffering(offering.id)"
            >
              {{ selectedOfferingId === offering.id ? 'Dipilih' : 'Pilih layanan' }}
            </button>
          </article>

          <!-- kontak (kalau boleh dilihat) dan lokasi -->
          <dl class="card divide-y divide-border text-sm">
            <div v-if="provider.contactVisible" class="p-4">
              <dt class="text-muted">Kontak</dt>
              <dd class="font-semibold">{{ provider.contactPerson }}, {{ provider.phone }}</dd>
            </div>
            <div v-for="location in provider.locations" :key="location.id" class="p-4">
              <dt class="text-muted">{{ location.name }}</dt>
              <dd class="font-semibold">
                {{ [location.address, location.city, location.province].filter(Boolean).join(', ') }}
              </dd>
              <dd v-if="location.operatingHours" class="text-muted-strong">{{ location.operatingHours }}</dd>
            </div>
          </dl>
        </div>

        <!-- panel form: sukses, belum punya request, atau form -->
        <div ref="serviceFormRef" class="card p-4 lg:sticky lg:top-4">
          <div v-if="created" class="space-y-3">
            <h2 class="font-display text-base font-bold">Permintaan terkirim</h2>
            <p class="text-sm text-muted-strong">Mitra akan mengirim harga untuk permintaan ini.</p>
            <RouterLink :to="`/app/buyer/requests/${created.request.requestId}?tab=services`" class="btn btn-primary w-full">
              Lihat permintaan
            </RouterLink>
            <button type="button" class="btn btn-secondary w-full" @click="startAnother">Kirim lagi</button>
          </div>

          <EmptyState v-else-if="poolOptions.length === 0" title="Belum ada permintaan">
            <RouterLink to="/app/buyer/requests/create" class="btn btn-primary">Buat permintaan</RouterLink>
          </EmptyState>

          <form v-else class="space-y-4" @submit.prevent="confirming = true">
            <h2 class="font-display text-base font-bold">Minta harga</h2>
            <label class="block">
              <span class="field-label">Permintaan terkait</span>
              <select v-model="form.panenPoolId" required class="field-select">
                <option value="">Pilih permintaan</option>
                <option v-for="pool in poolOptions" :key="pool.poolId" :value="pool.poolId">{{ pool.title }}</option>
              </select>
              <span v-if="selectedPool" class="field-hint block">
                {{ selectedPool.destination }}, tenggat {{ formatDate(selectedPool.deadline) }}
              </span>
            </label>
            <label class="block">
              <span class="field-label">Layanan</span>
              <select v-model="selectedOfferingId" required class="field-select">
                <option v-for="offering in provider.offerings" :key="offering.id" :value="offering.id">
                  {{ offering.name }}
                </option>
              </select>
            </label>
            <label class="block">
              <span class="field-label">Lokasi pengerjaan layanan</span>
              <input v-model="form.location" placeholder="Contoh: Sleman, DI Yogyakarta" required minlength="2" maxlength="190" class="field-input" />
              <span class="field-hint block">Terisi dari alamat mitra. Ganti bila dikerjakan di tempat lain.</span>
            </label>
            <label class="block">
              <span class="field-label">Jadwal</span>
              <DateInput v-model="form.requiredSchedule" required />
            </label>
            <label class="block">
              <span class="field-label">Pekerjaan yang dibutuhkan</span>
              <textarea v-model="form.scope" placeholder="Contoh: sortir dan kemas 2.000 kg cabai" rows="3" required minlength="3" maxlength="2000" class="field-textarea" />
              <span class="field-hint block">Biaya layanan dibayar pembeli, terpisah dari harga panen.</span>
            </label>
            <AppAlert v-if="submitError" tone="danger">{{ submitError }}</AppAlert>
            <button type="submit" class="btn btn-primary w-full" :disabled="submitting || !selectedOffering">
              {{ submitting ? 'Mengirim...' : 'Kirim permintaan' }}
            </button>
          </form>
        </div>
      </div>
    </template>

    <ConfirmDialog
      :open="confirming"
      title="Kirim permintaan layanan?"
      :message="`Permintaan akan dikirim ke ${provider?.companyName ?? 'mitra'}.`"
      confirm-label="Kirim"
      @confirm="submitRequest"
      @cancel="confirming = false"
    />
  </section>
</template>
