<!-- Buku alamat pengiriman buyer: list, tambah, ubah, hapus, dan set alamat utama. -->
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Trash2 } from '@lucide/vue'
import {
  deliveryAddressInputSchema,
  emptyDeliveryAddress,
  toAddressInput,
  type SavedAddress,
} from '../../../shared/address'
import { apiFetch, ApiError } from '../../lib/http'
import { confirmDiscard, useUnsavedGuard } from '../../lib/unsaved'
import AppAlert from '../ui/AppAlert.vue'
import ConfirmDialog from '../ui/ConfirmDialog.vue'
import DeliveryAddressText from '../ui/DeliveryAddressText.vue'
import ErrorState from '../ui/ErrorState.vue'
import AddressSkeleton from '../skeleton/AddressSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import DeliveryAddressFields from './DeliveryAddressFields.vue'
import { toast } from '../../lib/feedback'

const items = ref<SavedAddress[]>([])
const loading = ref(true)
const skeleton = useSkeleton(loading)
const loadError = ref('')
const error = ref('')
const busy = ref(false)
const removing = ref<SavedAddress | null>(null)
/** Null = daftar; id kosong = alamat baru. */
const editing = ref<string | null>(null)
const label = ref('')
const address = ref(emptyDeliveryAddress())
const errors = ref<Record<string, string>>({})
/** snapshot form saat mulai edit, buat deteksi perubahan */
let pristine = ''

/** dirty = form lagi terbuka dan isinya sudah berubah */
const snapshot = () => JSON.stringify([label.value, address.value])
const dirty = () => editing.value !== null && snapshot() !== pristine
useUnsavedGuard(dirty)

/** ambil daftar alamat dari API */
async function load() {
  loading.value = true
  loadError.value = ''
  try {
    items.value = (await apiFetch<{ data: SavedAddress[] }>('/buyer/addresses')).data
  } catch (caught) {
    loadError.value = caught instanceof ApiError ? caught.message : 'Alamat gagal dimuat.'
  } finally {
    loading.value = false
  }
}
onMounted(load)

/** tanpa item = form alamat baru */
function edit(item?: SavedAddress) {
  editing.value = item?.id ?? ''
  label.value = item?.label ?? ''
  address.value = item ? toAddressInput(item.address) : emptyDeliveryAddress()
  errors.value = {}
  error.value = ''
  pristine = snapshot()
}

/** konfirmasi dulu kalau ada isian yang bakal hilang */
async function cancel() {
  if (dirty() && !(await confirmDiscard())) return
  editing.value = null
}

/** semua mutasi alamat lewat sini; API selalu balikin list terbaru */
async function send(path: string, init: RequestInit) {
  busy.value = true
  error.value = ''
  try {
    items.value = (await apiFetch<{ data: SavedAddress[] }>(`/buyer/addresses${path}`, init)).data
    return true
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Alamat gagal disimpan.'
    return false
  } finally {
    busy.value = false
  }
}

/** validasi di klien, lalu POST (baru) atau PUT (ubah) */
async function save() {
  const parsed = deliveryAddressInputSchema.safeParse(address.value)
  errors.value = Object.fromEntries(
    (parsed.error?.issues ?? []).map((issue) => [String(issue.path[0]), issue.message]),
  )
  if (!label.value.trim()) errors.value.label = 'Isi judul alamat.'
  if (!parsed.success || errors.value.label) return
  const ok = await send(editing.value ? `/${editing.value}` : '', {
    method: editing.value ? 'PUT' : 'POST',
    body: JSON.stringify({ label: label.value, address: parsed.data }),
  })
  if (ok) {
    editing.value = null
    toast('Alamat disimpan')
  }
}

/** jadikan alamat utama */
async function makeDefault(item: SavedAddress) {
  if (await send(`/${item.id}/default`, { method: 'POST' })) toast('Alamat utama diganti')
}

/** hapus setelah dikonfirmasi lewat dialog */
async function remove() {
  const target = removing.value
  if (!target) return
  if (await send(`/${target.id}`, { method: 'DELETE' })) toast('Alamat dihapus')
  removing.value = null
}
</script>

<template>
  <div class="space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="font-display text-lg font-bold">Alamat pengiriman</h2>
      <button v-if="editing === null && !loading && !loadError" type="button" class="btn btn-soft" @click="edit()">
        Tambah alamat
      </button>
    </div>
    <AppAlert v-if="error" tone="danger">{{ error }}</AppAlert>
    <AddressSkeleton v-if="skeleton" />
    <ErrorState v-else-if="loadError" :message="loadError" @retry="load" />

    <!-- form tambah/ubah -->
    <form v-else-if="editing !== null" class="card space-y-4 p-5" novalidate @submit.prevent="save">
      <label class="block">
        <span class="field-label">Judul alamat</span>
        <input
          v-model="label"
          required
          maxlength="60"
          class="field-input"
          autocomplete="off"
          placeholder="Contoh: Gudang utama"
          :aria-invalid="Boolean(errors.label)"
        />
        <span v-if="errors.label" class="field-hint block !text-danger">{{ errors.label }}</span>
      </label>
      <DeliveryAddressFields v-model="address" :errors="errors" />
      <div class="flex justify-end gap-2">
        <button type="button" class="btn btn-secondary" @click="cancel">Batal</button>
        <button type="submit" class="btn btn-primary" :disabled="busy">
          {{ busy ? 'Menyimpan...' : 'Simpan alamat' }}
        </button>
      </div>
    </form>

    <!-- empty state -->
    <p v-else-if="items.length === 0" class="card p-5 text-sm text-muted">
      Belum ada alamat tersimpan. Alamat pertama otomatis menjadi alamat utama.
    </p>
    <!-- daftar alamat tersimpan -->
    <ul v-else class="card divide-y divide-border text-sm">
      <li v-for="item in items" :key="item.id" class="p-4">
        <p class="flex flex-wrap items-center gap-2 font-semibold">
          {{ item.label }}
          <span v-if="item.isDefault" class="rounded-md bg-primary-soft px-2 py-0.5 text-xs text-primary">Utama</span>
        </p>
        <DeliveryAddressText class="mt-1 text-muted-strong" :address="item.address" />
        <div class="mt-3 flex flex-wrap items-center gap-2">
          <button
            v-if="!item.isDefault"
            type="button"
            class="btn btn-soft"
            :disabled="busy"
            @click="makeDefault(item)"
          >
            Jadikan utama
          </button>
          <button type="button" class="btn btn-secondary" @click="edit(item)">Ubah</button>
          <button
            type="button"
            class="ml-auto rounded-md p-2 text-muted-strong hover:bg-danger-soft hover:text-danger"
            :aria-label="`Hapus alamat ${item.label}`"
            @click="removing = item"
          >
            <Trash2 class="size-4" aria-hidden="true" />
          </button>
        </div>
      </li>
    </ul>

    <!-- dialog konfirmasi hapus -->
    <ConfirmDialog
      :open="Boolean(removing)"
      title="Hapus alamat ini?"
      :message="removing ? `${removing.label} akan dihapus. Permintaan yang sudah dibuat tidak berubah.` : ''"
      confirm-label="Hapus"
      danger
      :busy="busy"
      @confirm="remove"
      @cancel="removing = null"
    />
  </div>
</template>
