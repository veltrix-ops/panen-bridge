<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import type {
  ProviderDirectoryItemDto,
  ProviderDirectoryMetaDto,
} from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatMoney, formatNumber } from '../../lib/format'
import AppInput from '../../components/ui/AppInput.vue'
import AppSelect from '../../components/ui/AppSelect.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import ProfilePreviewCard from '../../components/profile/ProfilePreviewCard.vue'

const items = ref<ProviderDirectoryItemDto[]>([])
const meta = ref<ProviderDirectoryMetaDto>({
  serviceTypes: [],
  areas: [],
  commodities: [],
})
const serviceType = ref('')
const area = ref('')
const commodity = ref('')
const q = ref('')
const loading = ref(true)
const error = ref('')

const serviceTypeOptions = computed(() =>
  meta.value.serviceTypes.map((value) => ({ value, label: value })),
)
const areaOptions = computed(() =>
  meta.value.areas.map((value) => ({ value, label: value })),
)
const commodityOptions = computed(() =>
  meta.value.commodities.map((value) => ({ value, label: value })),
)
const hasFilter = computed(
  () => Boolean(serviceType.value || area.value || commodity.value || q.value.trim()),
)

function capacityLabel(item: ProviderDirectoryItemDto): string {
  const parts = item.offerings
    .filter((offering) => offering.capacity !== null && offering.capacity !== undefined)
    .map(
      (offering) =>
        `${offering.name}: ${formatNumber(offering.capacity as number)} ${offering.capacityUnit ?? ''}`.trim(),
    )
  return parts.length ? parts.join('; ') : 'Kapasitas indikatif belum diisi'
}

function priceLabel(item: ProviderDirectoryItemDto): string {
  if (item.indicativePriceMin === null && item.indicativePriceMax === null) {
    return 'Harga indikatif belum tersedia'
  }
  if (
    item.indicativePriceMin !== null &&
    item.indicativePriceMax !== null &&
    item.indicativePriceMin !== item.indicativePriceMax
  ) {
    return `${formatMoney(item.indicativePriceMin)} - ${formatMoney(item.indicativePriceMax)}`
  }
  const price = item.indicativePriceMin ?? item.indicativePriceMax
  return `Mulai ${formatMoney(price, 'IDR')}`
}

async function load() {
  loading.value = true
  error.value = ''
  const params = new URLSearchParams()
  if (serviceType.value) params.set('serviceType', serviceType.value)
  if (area.value) params.set('area', area.value)
  if (commodity.value) params.set('commodity', commodity.value)
  if (q.value.trim()) params.set('q', q.value.trim())
  try {
    const query = params.toString()
    const result = await apiFetch<{ data: ProviderDirectoryItemDto[]; meta: ProviderDirectoryMetaDto }>(
      `/providers${query ? `?${query}` : ''}`,
    )
    items.value = result.data
    meta.value = result.meta
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Direktori provider gagal dimuat.'
  } finally {
    loading.value = false
  }
}

function resetFilters() {
  serviceType.value = ''
  area.value = ''
  commodity.value = ''
  q.value = ''
}

watch([serviceType, area, commodity], load)
onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-primary">PanenPartner</p>
        <h1 class="mt-1 font-display text-2xl font-bold">Mitra layanan</h1>
        <p class="mt-1 max-w-2xl text-sm text-muted-strong">
          Temukan Service Provider untuk pemeriksaan mutu, pengumpulan, pengemasan, logistik, atau
          pengeringan. Service Provider bersifat opsional dan biaya layanan dicatat terpisah dari
          harga hasil panen.
        </p>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <form
      class="grid gap-4 rounded-lg border border-border bg-surface p-4 md:grid-cols-2 lg:grid-cols-4"
      @submit.prevent="load"
    >
      <AppSelect
        id="partner-service-type"
        v-model="serviceType"
        label="Jenis layanan"
        placeholder="Semua jenis layanan"
        :options="serviceTypeOptions"
      />
      <AppSelect
        id="partner-area"
        v-model="area"
        label="Area layanan"
        placeholder="Semua area"
        :options="areaOptions"
      />
      <AppSelect
        id="partner-commodity"
        v-model="commodity"
        label="Komoditas"
        placeholder="Semua komoditas"
        :options="commodityOptions"
      />
      <div class="flex items-end gap-2">
        <div class="min-w-0 flex-1">
          <AppInput
            id="partner-search"
            v-model="q"
            label="Cari perusahaan"
            placeholder="Nama atau layanan"
          />
        </div>
        <button
          type="submit"
          class="h-11 shrink-0 rounded-md bg-primary px-4 text-sm font-semibold text-on-primary"
        >
          Cari
        </button>
      </div>
      <div v-if="hasFilter" class="md:col-span-2 lg:col-span-4">
        <button
          type="button"
          class="rounded-md border border-border px-3 py-2 text-sm font-semibold hover:border-primary"
          @click="resetFilters"
        >
          Reset filter
        </button>
      </div>
    </form>

    <p
      v-if="loading"
      class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong"
    >
      Memuat direktori provider...
    </p>
    <p
      v-else-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
    >
      {{ error }}
    </p>
    <EmptyState
      v-else-if="items.length === 0"
      title="Provider tidak ditemukan"
      description="Ubah filter jenis layanan atau area untuk melihat provider lain."
    />
    <div v-else class="grid gap-4">
      <article
        v-for="item in items"
        :key="item.id"
        class="rounded-lg border border-border bg-surface p-4 md:p-5"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 class="font-display text-lg font-bold">{{ item.companyName }}</h2>
            <p v-if="item.description" class="mt-1 text-sm text-muted-strong">
              {{ item.description }}
            </p>
          </div>
          <div class="flex shrink-0 flex-col items-end gap-1">
            <span class="text-[10px] font-semibold tracking-wide text-muted-strong uppercase">
              Verifikasi profil
            </span>
            <StatusBadge v-bind="statusMeta('verification', item.verificationStatus)" />
            <DemoTag label="Demo data" />
          </div>
        </div>

        <ProfilePreviewCard
          class="mt-3"
          :profile="{
            userId: item.userId,
            name: item.companyName,
            role: 'service_provider',
            verificationStatus: item.verificationStatus,
            rating: item.rating,
            subtitle: item.description,
          }"
          compact
        />

        <div class="mt-3 flex flex-wrap gap-1.5">
          <span
            v-for="type in item.serviceTypes"
            :key="type"
            class="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary"
          >
            {{ type }}
          </span>
        </div>

        <dl class="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt class="text-xs text-muted-strong">Coverage area</dt>
            <dd class="font-medium">{{ item.coverageAreas.join(', ') || '-' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Komoditas didukung</dt>
            <dd class="font-medium">{{ item.supportedCommodities.join(', ') || '-' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Kapasitas indikatif</dt>
            <dd class="font-medium">{{ capacityLabel(item) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Harga indikatif layanan</dt>
            <dd class="font-medium">{{ priceLabel(item) }}</dd>
          </div>
        </dl>

        <div class="mt-4 flex flex-wrap items-center justify-between gap-2">
          <p class="text-xs text-muted-strong">
            Biaya layanan terpisah dari harga hasil panen dan dibayar Buyer.
          </p>
          <RouterLink
            :to="`/app/buyer/partners/${item.id}`"
            class="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
          >
            Lihat detail & minta quotation
          </RouterLink>
        </div>
      </article>
    </div>
  </section>
</template>
