<!-- Form pembeli bikin permintaan (RFQ): detail, alamat, wilayah pemasok, dan mitra opsional. -->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Trash2 } from '@lucide/vue'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatNumber } from '../../lib/format'
import { minimumOfferFloor } from '../../../shared/quantities'
import { defaultServiceSchedule, MIN_DEADLINE_DAYS, serviceLeadDays, shiftDate } from '../../../shared/serviceRequests'
import AppAlert from '../../components/ui/AppAlert.vue'
import ConfirmDialog from '../../components/ui/ConfirmDialog.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import MoneyInput from '../../components/ui/MoneyInput.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import DeliveryAddressPicker from '../../components/buyer/DeliveryAddressPicker.vue'
import { deliveryAddressInputSchema, emptyDeliveryAddress } from '../../../shared/address'
import SupplierRegionFields from '../../components/buyer/SupplierRegionFields.vue'
import { useUnsavedGuard } from '../../lib/unsaved'
import DateInput from '../../components/ui/DateInput.vue'
import { successDialog } from '../../lib/feedback'

interface ProviderOption {
  id: string
  companyName: string
}

interface AssignmentDraft {
  serviceType: string
  providerProfileId: string
  companyName: string
  /** Kosong = ikuti estimasi otomatis dari tenggat. */
  schedule: string
}

interface Options {
  categories: { serviceType: string }[]
}

// Tanggal hari ini versi lokal (bukan UTC).
const now = new Date()
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
  .map((part) => String(part).padStart(2, '0'))
  .join('-')

const minDeadline = shiftDate(today, MIN_DEADLINE_DAYS)
const router = useRouter()
const options = ref<Options>({ categories: [] })
const optionsError = ref('')
const category = ref('')
const providers = ref<ProviderOption[]>([])
const assignments = ref<AssignmentDraft[]>([])
const loadingProviders = ref(false)
const removing = ref<AssignmentDraft | null>(null)
const submitted = ref(false)
const form = ref({
  title: '',
  targetQuantity: 2000,
  targetPriceMin: undefined as number | undefined,
  targetPriceMax: undefined as number | undefined,
  deadline: shiftDate(today, 30),
  notes: '',
})
/** Null = otomatis 5% dari target; angka = diubah sendiri oleh pembeli. */
const customMinimum = ref<number | '' | null>(null)
const error = ref('')
const address = ref(emptyDeliveryAddress())
const supplierRegion = ref({ provinceCode: '', regencyCode: '', districtCode: '' })
const regionErrors = ref<Partial<typeof supplierRegion.value>>({})
const saveAddress = ref(false)
const addressErrors = ref<Record<string, string>>({})
const submitting = ref(false)

// Minimum penawaran: ikut default 5% sampai diutak-atik user.
const minimumFloor = computed(() => minimumOfferFloor(Number(form.value.targetQuantity)))
const minimum = computed({
  get: () => customMinimum.value ?? minimumFloor.value,
  set: (value: number | '') => {
    customMinimum.value = value
  },
})
const minimumError = computed(() => {
  const value = Number(minimum.value)
  if (value < minimumFloor.value) return `Minimal ${formatNumber(minimumFloor.value)} kg.`
  if (value > form.value.targetQuantity) return 'Tidak boleh melebihi target.'
  return ''
})
// Kategori yang sudah dipilih disembunyikan biar tidak dobel.
const availableCategories = computed(() =>
  options.value.categories.filter(
    (item) => !assignments.value.some((draft) => draft.serviceType === item.serviceType),
  ),
)

// Jadwal mitra: isian manual, atau estimasi otomatis dari tenggat.
const scheduleOf = (draft: AssignmentDraft) =>
  draft.schedule || defaultServiceSchedule(form.value.deadline, draft.serviceType, today)

// Ambil opsi form dari API.
async function loadOptions() {
  optionsError.value = ''
  try {
    const result = await apiFetch<{ data: Options }>('/buyer/requests/options')
    options.value = result.data
  } catch (caught) {
    optionsError.value = caught instanceof ApiError ? caught.message : 'Pilihan form gagal dimuat.'
  }
}
onMounted(loadOptions)

// Ganti kategori = fetch daftar mitra untuk kategori itu.
async function onCategoryChange() {
  providers.value = []
  if (!category.value) return
  loadingProviders.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: ProviderOption[] }>(
      `/buyer/requests/providers?category=${encodeURIComponent(category.value)}`,
    )
    providers.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Daftar mitra gagal dimuat.'
  } finally {
    loadingProviders.value = false
  }
}

/** Memilih perusahaan langsung menambahkan mitra; tidak perlu tombol terpisah. */
function onProviderChange(event: Event) {
  const select = event.target as HTMLSelectElement
  const provider = providers.value.find((item) => item.id === select.value)
  if (!provider || !category.value) return
  assignments.value.push({
    serviceType: category.value,
    providerProfileId: provider.id,
    companyName: provider.companyName,
    schedule: '',
  })
  category.value = ''
  providers.value = []
}

// Eksekusi hapus mitra setelah dikonfirmasi.
function confirmRemove() {
  assignments.value = assignments.value.filter((item) => item !== removing.value)
  removing.value = null
}

// Validasi di client dulu, baru POST.
async function submit() {
  error.value = ''
  const { targetPriceMin, targetPriceMax } = form.value
  const parsed = deliveryAddressInputSchema.safeParse(address.value)
  addressErrors.value = Object.fromEntries(
    (parsed.error?.issues ?? []).map((issue) => [String(issue.path[0]), issue.message]),
  )
  const region = supplierRegion.value
  regionErrors.value = {
    ...(region.provinceCode ? {} : { provinceCode: 'Pilih provinsi.' }),
    ...(region.regencyCode ? {} : { regencyCode: 'Pilih kabupaten/kota.' }),
    ...(region.districtCode ? {} : { districtCode: 'Pilih kecamatan.' }),
  }
  if (!form.value.deadline || form.value.deadline < minDeadline) {
    error.value = `tenggat minimal H-${MIN_DEADLINE_DAYS} dari hari ini.`
  } else if (!parsed.success) error.value = 'Lengkapi alamat pengiriman.'
  else if (!region.districtCode) error.value = 'Lengkapi wilayah pemasok.'
  else if (minimumError.value) error.value = `Minimum penawaran: ${minimumError.value}`
  else if (targetPriceMin && targetPriceMax && targetPriceMin > targetPriceMax) {
    error.value = 'Harga minimum tidak boleh melebihi harga maksimum.'
  } else if (assignments.value.some((draft) => scheduleOf(draft) > form.value.deadline)) {
    error.value = 'Jadwal mitra tidak boleh melewati tenggat.'
  }
  if (error.value) return

  submitting.value = true
  try {
    const result = await apiFetch<{ data: { requestId: string } }>('/buyer/requests', {
      method: 'POST',
      body: JSON.stringify({
        ...form.value,
        deliveryAddress: parsed.data,
        saveAddress: saveAddress.value,
        minRequestQuantity: Number(minimum.value),
        unit: 'kg',
        qualitySpecification: {},
        requiredServices: assignments.value.map((item) => item.serviceType),
        ...supplierRegion.value,
        useServiceProvider: assignments.value.length > 0,
        assignments: assignments.value.map((item) => ({
          serviceType: item.serviceType,
          providerProfileId: item.providerProfileId,
          requiredSchedule: scheduleOf(item),
        })),
      }),
    })
    submitted.value = true
    successDialog.value = {
      title: 'Permintaan berhasil dibuat',
      message: `"${form.value.title}" sudah bisa menerima penawaran.`,
      primary: { label: 'Lihat permintaan', to: `/app/buyer/requests/${result.data.requestId}` },
      secondary: { label: 'Ke dashboard', to: '/app/buyer' },
    }
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Permintaan gagal dibuat.'
  } finally {
    submitting.value = false
  }
}

// Snapshot awal untuk deteksi form kotor sebelum user pindah halaman.
const snapshot = () =>
  JSON.stringify([form.value, supplierRegion.value, assignments.value, customMinimum.value])
const pristine = snapshot()
let addressBaseline = JSON.stringify(address.value)
useUnsavedGuard(
  () => !submitted.value && (snapshot() !== pristine || JSON.stringify(address.value) !== addressBaseline),
)
</script>

<template>
  <section class="space-y-4">
    <PageHeader title="Buat permintaan" />

    <ErrorState v-if="optionsError" :message="optionsError" @retry="loadOptions" />

    <form v-else class="space-y-4" @submit.prevent="submit">
      <div class="card divide-y divide-border">
        <!-- Detail produk, kuantitas, tenggat, harga -->
        <fieldset class="grid gap-4 p-5 sm:grid-cols-2">
          <label class="block sm:col-span-2">
<span class="field-label">Judul</span>
<input v-model="form.title" required minlength="3" maxlength="160" autocomplete="off" class="field-input" placeholder="Cabai merah 2.000 kg untuk Singapura" />
</label>
          <label class="block ">
<span class="field-label">Target (kg)</span>
<input v-model.number="form.targetQuantity" placeholder="Contoh: 2000" type="number" min="0.01" step="0.01" required class="field-input" />
</label>
          <label class="block">
            <span class="field-label">Minimum penawaran (kg)</span>
            <input
              v-model.number="minimum" placeholder="Contoh: 100"
              type="number"
              :min="minimumFloor"
              :max="form.targetQuantity"
              step="0.01"
              required
              class="field-input"
              :aria-invalid="Boolean(minimumError)"
              aria-describedby="minimum-hint"
            />
            <span id="minimum-hint" class="field-hint block" :class="minimumError ? '!text-danger' : ''">
              {{ minimumError || `Minimal 5% dari target (${formatNumber(minimumFloor)} kg)` }}
            </span>
          </label>
          <label class="block">
            <span class="field-label">tenggat</span>
            <DateInput v-model="form.deadline" :min="minDeadline" required />
            <span class="field-hint block">Minimal H-{{ MIN_DEADLINE_DAYS }} dari hari ini ({{ formatDate(minDeadline) }})</span>
          </label>
          <div>
            <label class="field-label" for="price-min">Harga target minimum</label>
            <MoneyInput id="price-min" v-model="form.targetPriceMin" placeholder="Contoh: 25.000" />
          </div>
          <div>
            <label class="field-label" for="price-max">Harga target maksimum</label>
            <MoneyInput id="price-max" v-model="form.targetPriceMax" placeholder="Contoh: 32.000" />
          </div>
        </fieldset>

        <!-- Alamat pengiriman -->
        <fieldset class="p-5">
          <legend class="sr-only">Alamat Pengiriman</legend>
          <h2 class="font-display text-base font-bold">Alamat Pengiriman</h2>
          <p class="mb-3 text-sm text-muted-strong">
            Tentukan lokasi penerimaan hasil panen yang akan dikirimkan kepada buyer.
          </p>
          <DeliveryAddressPicker
            v-model="address"
            v-model:save="saveAddress"
            :errors="addressErrors"
            @prefilled="addressBaseline = JSON.stringify(address)"
          />
        </fieldset>

        <!-- Wilayah pemasok yang disasar -->
        <fieldset class="p-5">
          <legend class="sr-only">Wilayah pemasok</legend>
          <h2 class="mb-3 font-display text-base font-bold">Wilayah pemasok</h2>
          <SupplierRegionFields v-model="supplierRegion" :errors="regionErrors" />
        </fieldset>

        <!-- Mitra layanan opsional -->
        <fieldset class="p-5">
          <legend class="sr-only">Mitra layanan</legend>
          <h2 class="font-display text-base font-bold">Mitra layanan <span class="text-sm font-normal text-muted">opsional</span></h2>
          <p class="mb-3 text-sm text-muted-strong">Biaya layanan dibayar pembeli, terpisah dari harga panen.</p>

          <ul v-if="assignments.length" class="mb-4 divide-y divide-border">
            <li
              v-for="draft in assignments"
              :key="draft.serviceType"
              class="flex flex-wrap items-center gap-3 py-3 first:pt-0"
            >
              <div class="min-w-48 flex-1">
                <p class="font-semibold">{{ draft.companyName }}</p>
                <p class="text-sm text-muted-strong">{{ draft.serviceType }}</p>
              </div>
              <label class="block">
                <span class="field-label">Jadwal</span>
                <DateInput
                  :model-value="scheduleOf(draft)"
                  :min="today"
                  :max="form.deadline"
                  @update:model-value="draft.schedule = $event"
                />
                <span class="field-hint block">
                  {{ draft.schedule ? formatDate(draft.schedule) : `Estimasi H-${serviceLeadDays(draft.serviceType)}` }}
                </span>
              </label>
              <button
                type="button"
                class="rounded-md p-2 text-muted-strong hover:bg-danger-soft hover:text-danger"
                :aria-label="`Hapus ${draft.serviceType}`"
                @click="removing = draft"
              >
                <Trash2 class="size-4" aria-hidden="true" />
              </button>
            </li>
          </ul>

          <div v-if="availableCategories.length" class="grid gap-4 sm:grid-cols-2">
            <label class="block">
              <span class="field-label">Jenis layanan</span>
              <select v-model="category" class="field-select" @change="onCategoryChange">
                <option value="">Pilih jenis</option>
                <option v-for="item in availableCategories" :key="item.serviceType" :value="item.serviceType">
                  {{ item.serviceType }}
                </option>
              </select>
            </label>
            <label class="block">
              <span class="field-label">Perusahaan</span>
              <select class="field-select" :disabled="!category || loadingProviders" @change="onProviderChange">
                <option value="">{{ loadingProviders ? 'Memuat...' : 'Pilih perusahaan' }}</option>
                <option v-for="item in providers" :key="item.id" :value="item.id">{{ item.companyName }}</option>
              </select>
            </label>
          </div>
        </fieldset>

        <!-- Catatan bebas -->
        <div class="p-5">
          <label class="block ">
<span class="field-label">Catatan <span class="font-normal text-muted">opsional</span></span>
<textarea v-model="form.notes" rows="3" maxlength="2000" class="field-textarea" placeholder="Pengiriman pagi hari, kemasan berventilasi" />
</label>
        </div>
      </div>

      <AppAlert v-if="error" tone="danger">{{ error }}</AppAlert>

      <div class="flex justify-end gap-2">
        <button type="button" class="btn btn-secondary" @click="router.push('/app/buyer/requests')">Batal</button>
        <button type="submit" class="btn btn-primary" :disabled="submitting">
          {{ submitting ? 'Menyimpan...' : 'Buat permintaan' }}
        </button>
      </div>
    </form>

    <!-- Konfirmasi sebelum mitra dibuang dari daftar -->
    <ConfirmDialog
      :open="Boolean(removing)"
      title="Hapus mitra ini?"
      :message="removing ? `${removing.companyName} (${removing.serviceType}) akan dihapus dari permintaan.` : ''"
      confirm-label="Hapus"
      danger
      @confirm="confirmRemove"
      @cancel="removing = null"
    />
  </section>
</template>
