<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { CircleAlert, Plus, X } from '@lucide/vue'
import { apiFetch, ApiError } from '../../lib/http'
import type { RatingSummaryDto } from '../../../shared/dto'
import DemoTag from '../../components/ui/DemoTag.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import SectionCard from '../../components/ui/SectionCard.vue'
import AppAlert from '../../components/ui/AppAlert.vue'
import ProfilePreviewCard from '../../components/profile/ProfilePreviewCard.vue'

interface ProviderOption {
  id: string
  userId: string
  companyName: string
  verificationStatus: string
  rating: RatingSummaryDto
}

interface AssignmentDraft {
  serviceType: string
  providerProfileId: string
  companyName: string
  provider: ProviderOption
}

interface Named {
  code?: string
  id?: string
  name: string
  parentCode?: string | null
}

interface Options {
  commodities: Named[]
  provinces: Named[]
  regencies: Named[]
  districts: Named[]
  categories: { serviceType: string }[]
}

const router = useRouter()
const options = ref<Options>({
  commodities: [],
  provinces: [],
  regencies: [],
  districts: [],
  categories: [],
})
const provinceCode = ref('')
const regencyCode = ref('')
const districtCode = ref('')
const useServiceProvider = ref(false)
const category = ref('')
const providers = ref<ProviderOption[]>([])
const providerId = ref('')
const assignments = ref<AssignmentDraft[]>([])
const loadingProviders = ref(false)
const form = ref({
  title: '',
  commodityId: '',
  targetQuantity: 2000,
  minRequestQuantity: 500,
  unit: 'kg',
  targetPriceMin: undefined as number | undefined,
  targetPriceMax: undefined as number | undefined,
  grade: 'A',
  destination: 'Singapura',
  deadline: '2026-12-31',
  notes: '',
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
const regencies = computed(() =>
  options.value.regencies.filter((row) => row.parentCode === provinceCode.value),
)
const districts = computed(() =>
  options.value.districts.filter((row) => row.parentCode === regencyCode.value),
)
const selectedCommodity = computed(
  () => options.value.commodities.find((item) => item.id === form.value.commodityId)?.name ?? '-',
)
const selectedProvince = computed(
  () => options.value.provinces.find((item) => item.code === provinceCode.value)?.name ?? '-',
)
const selectedRegency = computed(
  () => options.value.regencies.find((item) => item.code === regencyCode.value)?.name ?? '-',
)
const selectedDistrict = computed(
  () => options.value.districts.find((item) => item.code === districtCode.value)?.name ?? '-',
)
const regionLabel = computed(() =>
  [selectedDistrict.value, selectedRegency.value, selectedProvince.value]
    .filter((value) => value && value !== '-')
    .join(', '),
)
const availableCategories = computed(() =>
  options.value.categories.filter(
    (item) => !assignments.value.some((draft) => draft.serviceType === item.serviceType),
  ),
)

onMounted(async () => {
  try {
    const result = await apiFetch<{ data: Options }>('/buyer/requests/options')
    options.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Opsi form gagal dimuat.'
  }
})

async function onCategoryChange() {
  providerId.value = ''
  providers.value = []
  if (!category.value) return
  loadingProviders.value = true
  try {
    const result = await apiFetch<{ data: ProviderOption[] }>(
      `/buyer/requests/providers?category=${encodeURIComponent(category.value)}`,
    )
    providers.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Provider gagal dimuat.'
  } finally {
    loadingProviders.value = false
  }
}

function commitAssignment() {
  const provider = selectedProvider.value
  if (!category.value || !provider) return
  const next: AssignmentDraft = {
    serviceType: category.value,
    providerProfileId: provider.id,
    companyName: provider.companyName,
    provider,
  }
  assignments.value = [
    ...assignments.value.filter((item) => item.serviceType !== category.value),
    next,
  ]
}

function onProviderChange() {
  commitAssignment()
}

function addAssignment() {
  commitAssignment()
  category.value = ''
  providerId.value = ''
  providers.value = []
}

function removeAssignment(serviceType: string) {
  assignments.value = assignments.value.filter((item) => item.serviceType !== serviceType)
}

function validate(): string {
  if (form.value.minRequestQuantity > form.value.targetQuantity) {
    return 'Minimum quantity tidak boleh melebihi target quantity.'
  }
  if (
    form.value.targetPriceMin &&
    form.value.targetPriceMax &&
    form.value.targetPriceMin > form.value.targetPriceMax
  ) {
    return 'Target harga minimum tidak boleh melebihi maksimum.'
  }
  if (useServiceProvider.value && assignments.value.length === 0) {
    return 'Pilih minimal satu Service Provider.'
  }
  return ''
}

async function submit() {
  error.value = validate()
  if (error.value) return
  submitting.value = true
  try {
    const result = await apiFetch<{ data: { requestId: string } }>('/buyer/requests', {
      method: 'POST',
      body: JSON.stringify({
        title: form.value.title,
        commodityId: form.value.commodityId,
        targetQuantity: form.value.targetQuantity,
        minRequestQuantity: form.value.minRequestQuantity,
        unit: form.value.unit,
        targetPriceMin: form.value.targetPriceMin ?? undefined,
        targetPriceMax: form.value.targetPriceMax ?? undefined,
        qualitySpecification: { grade: form.value.grade },
        destination: form.value.destination,
        deadline: form.value.deadline,
        requiredServices: assignments.value.map((item) => item.serviceType),
        notes: form.value.notes,
        provinceCode: provinceCode.value,
        regencyCode: regencyCode.value,
        districtCode: districtCode.value,
        useServiceProvider: useServiceProvider.value,
        assignments: useServiceProvider.value
          ? assignments.value.map((item) => ({
              serviceType: item.serviceType,
              providerProfileId: item.providerProfileId,
            }))
          : [],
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
    <PageHeader
      back-to="/app/buyer/requests"
      back-label="Kembali ke permintaan"
      eyebrow="RFQ baru"
      title="Buat permintaan"
      description="Satu alur untuk kebutuhan hasil panen, supplier, dan layanan pendukung. Layanan yang dipilih otomatis diteruskan ke provider sebagai permintaan yang dapat di-quote."
    >
      <template #meta>
        <DemoTag label="Demo data" />
      </template>
    </PageHeader>

    <AppAlert v-if="error" tone="danger" title="Periksa kembali isian">
      {{ error }}
    </AppAlert>

    <form class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_288px]" @submit.prevent="submit">
      <div class="space-y-5">
        <SectionCard title="Detail permintaan" description="Kebutuhan utama yang akan dilihat supplier.">
          <div class="grid gap-4 md:grid-cols-2">
            <label class="space-y-1 md:col-span-2">
              <span class="field-label">Judul</span>
              <input
                v-model="form.title"
                required
                minlength="3"
                maxlength="160"
                autocomplete="off" class="field-input"
                placeholder="Contoh: Cabai merah 2.000 kg untuk Singapura"
              />
            </label>
            <label class="space-y-1">
              <span class="field-label">Komoditas</span>
              <select v-model="form.commodityId" required class="field-select">
                <option value="">Pilih komoditas</option>
                <option v-for="item in options.commodities" :key="item.id" :value="item.id">
                  {{ item.name }}
                </option>
              </select>
            </label>
            <label class="space-y-1">
              <span class="field-label">Tujuan pengiriman</span>
              <input v-model="form.destination" required autocomplete="off" class="field-input" />
            </label>
            <label class="space-y-1">
              <span class="field-label">Target quantity</span>
              <input
                v-model.number="form.targetQuantity"
                type="number"
                min="0.01"
                step="0.01"
                required
                autocomplete="off" class="field-input"
              />
            </label>
            <label class="space-y-1">
              <span class="field-label">Minimum offer quantity</span>
              <input
                v-model.number="form.minRequestQuantity"
                type="number"
                min="0.01"
                step="0.01"
                required
                autocomplete="off" class="field-input"
              />
              <span class="field-hint">Batas bawah penawaran yang boleh dikirim supplier.</span>
            </label>
            <label class="space-y-1">
              <span class="field-label">Unit</span>
              <input v-model="form.unit" required autocomplete="off" class="field-input" />
            </label>
            <label class="space-y-1">
              <span class="field-label">Deadline</span>
              <input v-model="form.deadline" type="date" required autocomplete="off" class="field-input" />
            </label>
            <label class="space-y-1">
              <span class="field-label">Grade mutu</span>
              <select v-model="form.grade" class="field-select">
                <option value="A">Grade A</option>
                <option value="B">Grade B</option>
                <option value="C">Grade C</option>
              </select>
            </label>
            <label class="space-y-1">
              <span class="field-label">Harga target minimum (opsional)</span>
              <input
                v-model.number="form.targetPriceMin"
                type="number"
                min="1"
                step="0.01"
                autocomplete="off" class="field-input"
              />
            </label>
            <label class="space-y-1">
              <span class="field-label">Harga target maksimum (opsional)</span>
              <input
                v-model.number="form.targetPriceMax"
                type="number"
                min="1"
                step="0.01"
                autocomplete="off" class="field-input"
              />
            </label>
          </div>
        </SectionCard>

        <SectionCard
          title="Wilayah target supplier"
          description="Menentukan supplier mana yang melihat permintaan ini."
        >
          <div class="grid gap-4 md:grid-cols-3">
            <label class="space-y-1">
              <span class="field-label">Provinsi target</span>
              <select
                v-model="provinceCode"
                required
                class="field-select"
                @change="regencyCode = ''; districtCode = ''"
              >
                <option value="">Pilih provinsi</option>
                <option v-for="item in options.provinces" :key="item.code" :value="item.code">
                  {{ item.name }}
                </option>
              </select>
            </label>
            <label class="space-y-1">
              <span class="field-label">Kabupaten/Kota</span>
              <select
                v-model="regencyCode"
                required
                :disabled="!provinceCode"
                class="field-select"
                @change="districtCode = ''"
              >
                <option value="">Pilih kabupaten/kota</option>
                <option v-for="item in regencies" :key="item.code" :value="item.code">
                  {{ item.name }}
                </option>
              </select>
            </label>
            <label class="space-y-1">
              <span class="field-label">Kecamatan</span>
              <select
                v-model="districtCode"
                required
                :disabled="!regencyCode"
                class="field-select"
              >
                <option value="">Pilih kecamatan</option>
                <option v-for="item in districts" :key="item.code" :value="item.code">
                  {{ item.name }}
                </option>
              </select>
            </label>
          </div>
        </SectionCard>

        <SectionCard
          title="Service Provider"
          description="Opsional. Pilih perusahaan per kategori layanan; sistem membuat permintaan layanan langsung di dalam transaksi ini."
        >
          <fieldset>
            <legend class="sr-only">Apakah menggunakan Service Provider</legend>
            <div class="grid gap-2 sm:grid-cols-2">
              <label
                class="flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm transition-colors"
                :class="
                  !useServiceProvider
                    ? 'border-primary bg-primary-soft/40'
                    : 'border-border hover:border-border-strong'
                "
              >
                <input v-model="useServiceProvider" type="radio" :value="false" class="mt-1" />
                <span>
                  <span class="block font-semibold">Tidak menggunakan</span>
                  <span class="mt-0.5 block text-xs text-muted-strong">
                    Buyer mengurus layanan di luar platform.
                  </span>
                </span>
              </label>
              <label
                class="flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm transition-colors"
                :class="
                  useServiceProvider
                    ? 'border-primary bg-primary-soft/40'
                    : 'border-border hover:border-border-strong'
                "
              >
                <input v-model="useServiceProvider" type="radio" :value="true" class="mt-1" />
                <span>
                  <span class="block font-semibold">Menggunakan</span>
                  <span class="mt-0.5 block text-xs text-muted-strong">
                    Pilih mitra; kebutuhan layanan otomatis terkirim ke provider.
                  </span>
                </span>
              </label>
            </div>
          </fieldset>

          <div v-if="useServiceProvider" class="mt-4 space-y-4 rounded-lg border border-border p-4">
            <div class="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
              <label class="space-y-1">
                <span class="field-label">Kategori layanan</span>
                <select
                  v-model="category"
                  class="field-select"
                  @change="onCategoryChange"
                >
                  <option value="">Pilih kategori</option>
                  <option
                    v-for="item in availableCategories"
                    :key="item.serviceType"
                    :value="item.serviceType"
                  >
                    {{ item.serviceType }}
                  </option>
                </select>
              </label>
              <label class="space-y-1">
                <span class="field-label">Perusahaan</span>
                <select
                  v-model="providerId"
                  class="field-select"
                  :disabled="!category || loadingProviders"
                  @change="onProviderChange"
                >
                  <option value="">Pilih perusahaan</option>
                  <option v-for="item in providers" :key="item.id" :value="item.id">
                    {{ item.companyName }}
                  </option>
                </select>
              </label>
              <div class="flex items-end">
                <button
                  type="button"
                  class="inline-flex h-11 items-center gap-2 rounded-md border border-primary px-4 text-sm font-semibold text-primary hover:bg-primary-soft disabled:opacity-50"
                  :disabled="!category || !providerId"
                  @click="addAssignment"
                >
                  <Plus class="size-4" aria-hidden="true" />
                  Tambahkan
                </button>
              </div>
            </div>

            <p v-if="loadingProviders" class="text-sm text-muted-strong">Memuat provider...</p>

            <ProfilePreviewCard
              v-if="selectedProviderProfile"
              :profile="selectedProviderProfile"
              compact
            />

            <div v-if="assignments.length" class="space-y-2">
              <p class="text-sm font-semibold">Layanan terpilih</p>
              <ul class="grid gap-2">
                <li
                  v-for="draft in assignments"
                  :key="draft.serviceType"
                  class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary bg-primary-soft/30 px-3 py-2 text-sm"
                >
                  <div class="min-w-0">
                    <p class="font-semibold">{{ draft.serviceType }}</p>
                    <p class="text-xs text-muted-strong">{{ draft.companyName }}</p>
                  </div>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-danger hover:bg-danger-soft"
                    :aria-label="`Hapus ${draft.serviceType}`"
                    @click="removeAssignment(draft.serviceType)"
                  >
                    <X class="size-3.5" aria-hidden="true" />
                    Hapus
                  </button>
                </li>
              </ul>
            </div>

            <div class="flex items-start gap-2 rounded-lg bg-primary-soft/40 p-3 text-xs leading-relaxed text-primary">
              <CircleAlert class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>
                Biaya Service Provider/logistik ditanggung Buyer dan dicatat terpisah dari harga
                hasil panen. Setelah RFQ dibuat, provider menerima permintaan layanan pada transaksi
                yang sama dan dapat mengirim quotation.
              </p>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Catatan tambahan">
          <label class="space-y-1">
            <span class="field-label">Catatan untuk supplier dan provider</span>
            <textarea
              v-model="form.notes"
              rows="3"
              maxlength="2000"
              class="field-textarea"
              placeholder="Contoh: pengiriman pagi hari, kemasan berventilasi"
            />
            <span class="field-hint">Catatan ini juga disertakan pada permintaan layanan otomatis.</span>
          </label>
        </SectionCard>

        <div class="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            :disabled="submitting"
            class="inline-flex h-11 items-center rounded-md bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50"
          >
            {{ submitting ? 'Menyimpan...' : 'Buat RFQ dan PanenPool' }}
          </button>
          <RouterLink
            to="/app/buyer/requests"
            class="inline-flex h-11 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
          >
            Batal
          </RouterLink>
        </div>
      </div>

      <aside class="lg:sticky lg:top-20 lg:self-start">
        <div class="app-panel p-4">
          <p class="font-display text-base font-bold">Ringkasan permintaan</p>
          <p class="mt-1 text-xs text-muted-strong">Diperbarui langsung saat Anda mengisi.</p>
          <dl class="mt-4 space-y-3 text-sm">
            <div class="flex justify-between gap-3">
              <dt class="text-muted-strong">Komoditas</dt>
              <dd class="text-right font-semibold">{{ selectedCommodity }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-muted-strong">Target</dt>
              <dd class="text-right font-semibold">
                {{ form.targetQuantity || '-' }} {{ form.unit }}
              </dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-muted-strong">Minimum offer</dt>
              <dd class="text-right font-semibold">
                {{ form.minRequestQuantity || '-' }} {{ form.unit }}
              </dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-muted-strong">Tujuan</dt>
              <dd class="text-right font-semibold">{{ form.destination || '-' }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-muted-strong">Wilayah</dt>
              <dd class="max-w-[60%] text-right font-semibold">{{ regionLabel || '-' }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-muted-strong">Deadline</dt>
              <dd class="text-right font-semibold">{{ form.deadline || '-' }}</dd>
            </div>
            <div class="border-t border-border pt-3">
              <dt class="text-muted-strong">Layanan terpilih</dt>
              <dd class="mt-1">
                <span v-if="!useServiceProvider" class="text-muted-strong">
                  Tidak menggunakan Service Provider.
                </span>
                <span v-else-if="assignments.length === 0" class="font-semibold text-harvest">
                  Belum ada layanan dipilih
                </span>
                <ul v-else class="space-y-1">
                  <li v-for="draft in assignments" :key="draft.serviceType" class="font-semibold">
                    {{ draft.serviceType }} · {{ draft.companyName }}
                  </li>
                </ul>
              </dd>
            </div>
          </dl>
          <p class="mt-4 rounded-md bg-surface-muted p-2.5 text-xs leading-relaxed text-muted-strong">
            Setelah dikirim, Anda dapat meninjau penawaran supplier dan quotation layanan di satu
            halaman transaksi.
          </p>
        </div>
      </aside>
    </form>
  </section>
</template>
