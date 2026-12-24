<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import type { RatingSummaryDto } from '../../../shared/dto'
import DemoTag from '../../components/ui/DemoTag.vue'
import ProfilePreviewCard from '../../components/profile/ProfilePreviewCard.vue'

interface ProviderOption {
  id: string
  userId: string
  companyName: string
  verificationStatus: string
  rating: RatingSummaryDto
}

interface Named { code?: string; id?: string; name: string }
interface Options {
  commodities: Named[]
  provinces: Named[]
  regencies: Named[]
  districts: Named[]
  categories: { serviceType: string }[]
}

const router = useRouter()
const options = ref<Options>({ commodities: [], provinces: [], regencies: [], districts: [], categories: [] })
const provinceCode = ref('')
const regencyCode = ref('')
const districtCode = ref('')
const useServiceProvider = ref(false)
const category = ref('')
const providers = ref<ProviderOption[]>([])
const providerId = ref('')
const assignments = ref<{ serviceType: string; providerProfileId: string }[]>([])
const form = ref({
  title: '', commodityId: '', targetQuantity: 2000, minRequestQuantity: 500, unit: 'kg',
  targetPriceMin: undefined as number | undefined, targetPriceMax: undefined as number | undefined,
  qualitySpecification: { grade: 'A' }, destination: 'Singapura',
  deadline: '2026-12-31', requiredServices: [] as string[], notes: '',
})
const error = ref('')
const submitting = ref(false)

const selectedProvider = computed(
  () => providers.value.find((item) => item.id === providerId.value) ?? null,
)
const selectedProviderProfile = computed(() =>
  selectedProvider.value
    ? {
        userId: selectedProvider.value.userId,
        name: selectedProvider.value.companyName,
        role: 'service_provider' as const,
        verificationStatus: selectedProvider.value.verificationStatus,
        rating: selectedProvider.value.rating,
        subtitle: category.value || null,
      }
    : null,
)
const regencies = computed(() => options.value.regencies.filter((row) => (row as Named & { parentCode: string }).parentCode === provinceCode.value))
const districts = computed(() => options.value.districts.filter((row) => (row as Named & { parentCode: string }).parentCode === regencyCode.value))

onMounted(async () => {
  try {
    const result = await apiFetch<{ data: Options }>('/buyer/requests/options')
    options.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Opsi form gagal dimuat.'
  }
})

async function loadProviders() {
  providerId.value = ''
  if (!category.value) return
  try {
    const result = await apiFetch<{ data: ProviderOption[] }>(`/buyer/requests/providers?category=${encodeURIComponent(category.value)}`)
    providers.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Provider gagal dimuat.'
  }
}

function addAssignment() {
  if (!category.value || !providerId.value) return
  assignments.value = [...assignments.value.filter((item) => item.serviceType !== category.value), { serviceType: category.value, providerProfileId: providerId.value }]
}

async function submit() {
  error.value = ''
  submitting.value = true
  try {
    const result = await apiFetch<{ data: { requestId: string } }>('/buyer/requests', {
      method: 'POST',
      body: JSON.stringify({
        ...form.value,
        provinceCode: provinceCode.value,
        regencyCode: regencyCode.value,
        districtCode: districtCode.value,
        useServiceProvider: useServiceProvider.value,
        assignments: useServiceProvider.value ? assignments.value : [],
      }),
    })
    await router.push(`/app/buyer/requests/${result.data.requestId}`)
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Permintaan gagal dibuat.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section class="space-y-5">
    <header class="flex items-start justify-between">
      <div><p class="text-sm font-semibold text-primary">RFQ baru</p><h1 class="mt-1 font-display text-2xl font-bold">Buat permintaan</h1></div>
      <DemoTag label="Demo data" />
    </header>
    <p v-if="error" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
    <form class="grid gap-5 rounded-lg border border-border bg-surface p-5 md:grid-cols-2" @submit.prevent="submit">
      <label class="space-y-1 md:col-span-2"><span class="text-sm font-semibold">Judul</span><input v-model="form.title" required minlength="3" class="h-11 w-full rounded-md border border-border px-3" /></label>
      <label class="space-y-1"><span class="text-sm font-semibold">Komoditas</span><select v-model="form.commodityId" required class="h-11 w-full rounded-md border border-border px-3"><option value="">Pilih komoditas</option><option v-for="item in options.commodities" :key="item.id" :value="item.id">{{ item.name }}</option></select></label>
      <label class="space-y-1"><span class="text-sm font-semibold">Tujuan pengiriman (destination)</span><input v-model="form.destination" required class="h-11 w-full rounded-md border border-border px-3" /></label>
      <label class="space-y-1"><span class="text-sm font-semibold">Target quantity</span><input v-model.number="form.targetQuantity" type="number" min="0.01" step="0.01" required class="h-11 w-full rounded-md border border-border px-3" /></label>
      <label class="space-y-1"><span class="text-sm font-semibold">Minimum offer quantity</span><input v-model.number="form.minRequestQuantity" type="number" min="0.01" step="0.01" required class="h-11 w-full rounded-md border border-border px-3" /></label>
      <label class="space-y-1"><span class="text-sm font-semibold">Unit</span><input v-model="form.unit" required class="h-11 w-full rounded-md border border-border px-3" /></label>
      <label class="space-y-1"><span class="text-sm font-semibold">Deadline</span><input v-model="form.deadline" type="date" required class="h-11 w-full rounded-md border border-border px-3" /></label>

      <label class="space-y-1"><span class="text-sm font-semibold">Provinsi target</span><select v-model="provinceCode" required class="h-11 w-full rounded-md border border-border px-3" @change="regencyCode = ''; districtCode = ''"><option value="">Pilih provinsi</option><option v-for="item in options.provinces" :key="item.code" :value="item.code">{{ item.name }}</option></select></label>
      <label class="space-y-1"><span class="text-sm font-semibold">Kabupaten/Kota</span><select v-model="regencyCode" required :disabled="!provinceCode" class="h-11 w-full rounded-md border border-border px-3" @change="districtCode = ''"><option value="">Pilih kabupaten/kota</option><option v-for="item in regencies" :key="item.code" :value="item.code">{{ item.name }}</option></select></label>
      <label class="space-y-1"><span class="text-sm font-semibold">Kecamatan</span><select v-model="districtCode" required :disabled="!regencyCode" class="h-11 w-full rounded-md border border-border px-3"><option value="">Pilih kecamatan</option><option v-for="item in districts" :key="item.code" :value="item.code">{{ item.name }}</option></select></label>

      <fieldset class="space-y-2 md:col-span-2">
        <legend class="text-sm font-semibold">Service Provider</legend>
        <label class="mr-5 inline-flex items-center gap-2"><input v-model="useServiceProvider" type="radio" :value="false" />Tidak menggunakan</label>
        <label class="inline-flex items-center gap-2"><input v-model="useServiceProvider" type="radio" :value="true" />Menggunakan</label>
      </fieldset>
      <div v-if="useServiceProvider" class="grid gap-3 rounded-md border border-border p-4 md:col-span-2 md:grid-cols-[1fr_1fr_auto]">
        <select v-model="category" class="h-11 rounded-md border border-border px-3" @change="loadProviders"><option value="">Pilih kategori</option><option v-for="item in options.categories" :key="item.serviceType" :value="item.serviceType">{{ item.serviceType }}</option></select>
        <select v-model="providerId" class="h-11 rounded-md border border-border px-3"><option value="">Pilih perusahaan</option><option v-for="item in providers" :key="item.id" :value="item.id">{{ item.companyName }}</option></select>
        <button type="button" class="h-11 rounded-md border border-primary px-4 text-sm font-semibold text-primary" @click="addAssignment">Tambahkan</button>
        <ProfilePreviewCard
          v-if="selectedProviderProfile"
          class="md:col-span-3"
          :profile="selectedProviderProfile"
          compact
        />
        <p v-if="assignments.length" class="text-sm text-muted-strong md:col-span-3">Dipilih: {{ assignments.map((item) => item.serviceType).join(', ') }}</p>
        <p class="rounded-md bg-primary-soft/40 p-3 text-xs text-primary md:col-span-3">
          Biaya Service Provider/logistik ditanggung Buyer dan dicatat terpisah dari harga hasil panen.
        </p>
      </div>
      <label class="space-y-1 md:col-span-2"><span class="text-sm font-semibold">Catatan</span><textarea v-model="form.notes" rows="3" class="w-full rounded-md border border-border px-3 py-2" /></label>
      <div class="md:col-span-2"><button type="submit" :disabled="submitting" class="h-11 rounded-md bg-primary px-5 text-sm font-semibold text-on-primary disabled:opacity-50">{{ submitting ? 'Menyimpan...' : 'Buat RFQ dan PanenPool' }}</button></div>
    </form>
  </section>
</template>
