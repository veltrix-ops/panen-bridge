<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { ProviderDetailDto, ServiceRequestDetailDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatMoney, formatNumber } from '../../lib/format'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import ProfilePreviewCard from '../../components/profile/ProfilePreviewCard.vue'

interface BuyerRequestOption {
  id: string
  title: string
  commodity: string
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
const error = ref('')
const submitError = ref('')
const submitting = ref(false)
const created = ref<ServiceRequestDetailDto | null>(null)
const serviceFormRef = ref<HTMLElement | null>(null)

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
const poolOptions = computed(() => buyerPools.value.filter((row) => Boolean(row.poolId)))
const selectedPool = computed(
  () => poolOptions.value.find((pool) => pool.poolId === form.value.panenPoolId) ?? null,
)

function defaultLocation(): string {
  const location = provider.value?.locations[0]
  if (location) return [location.city, location.province].filter(Boolean).join(', ')
  return provider.value?.coverageAreas[0] ?? ''
}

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

function selectOffering(offeringId: string) {
  selectedOfferingId.value = offeringId
  serviceFormRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

async function submitRequest() {
  if (!provider.value || !selectedOffering.value) return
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

watch(providerId, () => {
  created.value = null
  selectedOfferingId.value = ''
  form.value = { panenPoolId: '', location: '', requiredSchedule: '', scope: '' }
  load()
})
onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-primary">Mitra layanan</p>
        <h1 class="mt-1 font-display text-2xl font-bold">
          {{ provider?.companyName || 'Detail provider' }}
        </h1>
        <p v-if="provider" class="mt-1 max-w-2xl text-sm text-muted-strong">
          {{ provider.description || 'Profil perusahaan mitra layanan.' }}
        </p>
      </div>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <StatusBadge
          v-if="provider"
          v-bind="statusMeta('verification', provider.verificationStatus)"
        />
        <DemoTag label="Demo data" />
      </div>
    </header>

    <p
      v-if="loading"
      class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong"
    >
      Memuat detail provider...
    </p>
    <p
      v-else-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
    >
      {{ error }}
    </p>
    <template v-else-if="provider">
      <ProfilePreviewCard
        :profile="{
          userId: provider.userId,
          name: provider.companyName,
          role: 'service_provider',
          verificationStatus: provider.verificationStatus,
          rating: provider.rating,
          subtitle: provider.description,
        }"
      />

      <div class="rounded-lg border border-border bg-surface p-4">
        <h2 class="font-display font-bold">Profil perusahaan</h2>
        <div class="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <p>
            <span class="text-muted-strong">Jenis layanan:</span>
            <span class="font-semibold">{{ provider.serviceTypes.join(', ') || '-' }}</span>
          </p>
          <p>
            <span class="text-muted-strong">Coverage area:</span>
            <span class="font-semibold">{{ provider.coverageAreas.join(', ') || '-' }}</span>
          </p>
          <p>
            <span class="text-muted-strong">Komoditas:</span>
            <span class="font-semibold">{{ provider.supportedCommodities.join(', ') || '-' }}</span>
          </p>
          <p>
            <span class="text-muted-strong">Status verifikasi (demo):</span>
            <span class="font-semibold">{{ statusMeta('verification', provider.verificationStatus).label }}</span>
          </p>
          <template v-if="provider.contactVisible">
            <p>
              <span class="text-muted-strong">Kontak:</span>
              <span class="font-semibold">{{ provider.contactPerson }}</span>
            </p>
            <p>
              <span class="text-muted-strong">Telepon:</span>
              <span class="font-semibold">{{ provider.phone }}</span>
            </p>
          </template>
        </div>
        <p
          v-if="!provider.contactVisible"
          class="mt-3 rounded-md border border-border bg-bg/40 p-3 text-xs text-muted-strong"
        >
          Kontak dan alamat detail hanya tersedia untuk diri sendiri atau counterparty dengan
          hubungan transaksi (booking/penugasan).
        </p>
        <p class="mt-3 rounded-md bg-warning-soft/50 p-3 text-xs">
          Status verifikasi dan seluruh data provider adalah data demo. Service Provider bersifat
          opsional dan biaya layanan dicatat terpisah dari harga hasil panen.
        </p>
      </div>

      <div class="rounded-lg border border-border bg-surface p-4">
        <h2 class="font-display font-bold">Layanan yang ditawarkan</h2>
        <EmptyState
          v-if="provider.offerings.length === 0"
          class="mt-3"
          title="Belum ada layanan aktif"
          description="Provider ini belum memiliki offering aktif."
        />
        <div v-else class="mt-3 grid gap-3">
          <article
            v-for="offering in provider.offerings"
            :key="offering.id"
            class="rounded-md border p-3"
            :class="selectedOfferingId === offering.id ? 'border-primary bg-primary-soft/20' : 'border-border'"
          >
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p class="font-semibold">{{ offering.name }}</p>
                <p class="text-sm text-muted-strong">{{ offering.serviceType }}</p>
              </div>
              <span v-if="offering.indicativePrice !== null" class="text-sm font-semibold">
                {{ formatMoney(offering.indicativePrice, 'IDR') }}
              </span>
            </div>
            <p v-if="offering.description" class="mt-2 text-sm text-muted-strong">
              {{ offering.description }}
            </p>
            <dl class="mt-2 grid gap-1 text-xs text-muted-strong sm:grid-cols-2">
              <div>
                <dt class="inline font-semibold">Komoditas: </dt>
                <dd class="inline">{{ offering.supportedCommodities.join(', ') || '-' }}</dd>
              </div>
              <div>
                <dt class="inline font-semibold">Kapasitas: </dt>
                <dd class="inline">
                  {{ offering.capacity !== null ? `${formatNumber(offering.capacity)} ${offering.capacityUnit ?? ''}` : '-' }}
                </dd>
              </div>
              <div>
                <dt class="inline font-semibold">Coverage: </dt>
                <dd class="inline">{{ offering.coverageAreas || '-' }}</dd>
              </div>
              <div>
                <dt class="inline font-semibold">Ketersediaan: </dt>
                <dd class="inline">{{ offering.availability || '-' }}</dd>
              </div>
            </dl>
            <p v-if="offering.qualificationDetails" class="mt-2 text-xs text-muted-strong">
              Kualifikasi: {{ offering.qualificationDetails }}
            </p>
            <button
              type="button"
              class="mt-3 rounded-md border border-primary px-3 py-2 text-sm font-semibold text-primary"
              @click="selectOffering(offering.id)"
            >
              {{
                selectedOfferingId === offering.id
                  ? 'Layanan dipilih untuk permintaan'
                  : 'Pilih layanan ini'
              }}
            </button>
          </article>
        </div>
      </div>

      <div v-if="provider.locations.length" class="rounded-lg border border-border bg-surface p-4">
        <h2 class="font-display font-bold">Lokasi operasional</h2>
        <div class="mt-3 grid gap-3 sm:grid-cols-2">
          <article
            v-for="location in provider.locations"
            :key="location.id"
            class="rounded-md border border-border p-3 text-sm"
          >
            <p class="font-semibold">{{ location.name }}</p>
              <p class="mt-1 text-muted-strong">
                {{ location.address || 'Alamat detail tersedia setelah hubungan transaksi.' }}
              </p>
            <p class="text-muted-strong">
              {{ location.city }}, {{ location.province }}, {{ location.country }}
            </p>
            <p v-if="location.operatingHours" class="mt-1 text-xs text-muted-strong">
              Jam operasional: {{ location.operatingHours }}
            </p>
            <p v-if="location.capacity !== null" class="text-xs text-muted-strong">
              Kapasitas: {{ formatNumber(location.capacity) }}
            </p>
          </article>
        </div>
      </div>

      <div
        v-if="created"
        class="rounded-lg border border-primary bg-primary-soft/30 p-4 text-sm"
      >
        <h2 class="font-display text-lg font-bold">Permintaan layanan terkirim</h2>
        <p class="mt-1 text-muted-strong">
          {{ created.request.serviceType }} · {{ created.request.location }} · Jadwal
          {{ created.request.requiredSchedule || '-' }}
        </p>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <StatusBadge v-bind="statusMeta('serviceRequest', created.request.status)" />
          <StatusBadge
            v-if="created.assignment"
            v-bind="statusMeta('serviceAssignment', created.assignment.status)"
          />
          <span v-if="created.assignment" class="text-xs text-muted-strong">
            Ditugaskan ke {{ created.assignment.providerName }}
          </span>
        </div>
        <p class="mt-2 text-sm">
          Provider dapat mengirim quotation untuk permintaan ini. Setelah Anda menerima quotation,
          sistem membuat booking layanan.
        </p>
        <div class="mt-3 flex flex-wrap gap-2">
          <RouterLink
            :to="`/app/buyer/requests/${created.request.requestId}`"
            class="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
          >
            Lihat RFQ terkait
          </RouterLink>
          <RouterLink
            :to="`/app/buyer/pools/${created.request.panenPoolId}`"
            class="rounded-md border border-border px-4 py-2 text-sm font-semibold hover:border-primary"
          >
            Lihat PanenPool
          </RouterLink>
          <button
            type="button"
            class="rounded-md border border-border px-4 py-2 text-sm font-semibold hover:border-primary"
            @click="startAnother"
          >
            Buat permintaan lain
          </button>
        </div>
      </div>

      <div
        v-else
        ref="serviceFormRef"
        class="rounded-lg border border-border bg-surface p-4"
      >
        <h2 class="font-display font-bold">Request Quotation / Select Service</h2>
        <p class="mt-1 text-sm text-muted-strong">
          Pilih PanenPool/RFQ Anda, layanan, lokasi, jadwal, dan ruang lingkup pekerjaan. Permintaan
          layanan akan tersimpan terhubung ke pool/RFQ dan provider ini.
        </p>

        <EmptyState
          v-if="poolOptions.length === 0"
          class="mt-3"
          title="Belum ada RFQ / PanenPool"
          description="Buat permintaan pembeli terlebih dahulu agar dapat memilih PanenPool terkait."
        >
          <RouterLink
            to="/app/buyer/requests/create"
            class="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
          >
            Buat RFQ
          </RouterLink>
        </EmptyState>

        <form v-else class="mt-4 grid gap-4 md:grid-cols-2" @submit.prevent="submitRequest">
          <label class="space-y-1 md:col-span-2">
            <span class="text-sm font-semibold">PanenPool / RFQ terkait</span>
            <select
              v-model="form.panenPoolId"
              required
              class="h-11 w-full rounded-md border border-border bg-surface px-3 text-sm"
            >
              <option value="">Pilih RFQ / PanenPool</option>
              <option v-for="pool in poolOptions" :key="pool.poolId" :value="pool.poolId">
                {{ pool.title }} · {{ pool.commodity }} · {{ formatNumber(pool.targetQuantity) }}
                {{ pool.unit }} · {{ pool.poolStatus }}
              </option>
            </select>
            <span v-if="selectedPool" class="block text-xs text-muted-strong">
              Tujuan {{ selectedPool.destination }} · Deadline {{ selectedPool.deadline }}
            </span>
          </label>

          <label class="space-y-1">
            <span class="text-sm font-semibold">Layanan provider</span>
            <select
              v-model="selectedOfferingId"
              required
              class="h-11 w-full rounded-md border border-border bg-surface px-3 text-sm"
            >
              <option v-for="offering in provider.offerings" :key="offering.id" :value="offering.id">
                {{ offering.serviceType }} · {{ offering.name }}
              </option>
            </select>
            <span v-if="selectedOffering?.coverageAreas" class="block text-xs text-muted-strong">
              Coverage: {{ selectedOffering.coverageAreas }}
            </span>
          </label>

          <label class="space-y-1">
            <span class="text-sm font-semibold">Lokasi layanan</span>
            <input
              v-model="form.location"
              required
              minlength="2"
              maxlength="190"
              class="h-11 w-full rounded-md border border-border bg-surface px-3 text-sm"
              placeholder="Contoh: Sleman, DI Yogyakarta"
            />
          </label>

          <label class="space-y-1">
            <span class="text-sm font-semibold">Jadwal kebutuhan</span>
            <input
              v-model="form.requiredSchedule"
              type="date"
              required
              class="h-11 w-full rounded-md border border-border bg-surface px-3 text-sm"
            />
          </label>

          <label class="space-y-1">
            <span class="text-sm font-semibold">Ruang lingkup pekerjaan</span>
            <textarea
              v-model="form.scope"
              rows="3"
              required
              minlength="3"
              maxlength="2000"
              class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
              placeholder="Jelaskan pekerjaan layanan yang dibutuhkan"
            />
          </label>

          <p class="rounded-md bg-primary-soft/40 p-3 text-xs text-primary md:col-span-2">
            Biaya layanan ditanggung Buyer dan dicatat terpisah dari harga hasil panen. Provider
            tidak dapat melihat permintaan ini sebelum dipilih untuk kategori layanan tersebut.
          </p>

          <p
            v-if="submitError"
            class="rounded-lg border border-danger-soft bg-danger-soft p-3 text-sm text-danger md:col-span-2"
          >
            {{ submitError }}
          </p>

          <div class="md:col-span-2">
            <button
              type="submit"
              :disabled="submitting || !selectedOffering"
              class="h-11 rounded-md bg-primary px-5 text-sm font-semibold text-on-primary disabled:opacity-50"
            >
              {{ submitting ? 'Mengirim...' : 'Kirim permintaan layanan' }}
            </button>
          </div>
        </form>
      </div>
    </template>

    <RouterLink to="/app/buyer/partners" class="inline-flex text-sm font-semibold text-primary">
      Kembali ke direktori mitra
    </RouterLink>
  </section>
</template>
