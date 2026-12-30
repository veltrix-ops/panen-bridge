<!-- Picker alamat kirim: pilih dari buku alamat atau ketik baru. -->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  emptyDeliveryAddress,
  toAddressInput,
  type DeliveryAddressInput,
  type SavedAddress,
} from '../../../shared/address'
import { apiFetch } from '../../lib/http'
import { confirmDiscard } from '../../lib/unsaved'
import DeliveryAddressText from '../ui/DeliveryAddressText.vue'
import AddressSkeleton from '../skeleton/AddressSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import DeliveryAddressFields from './DeliveryAddressFields.vue'

const address = defineModel<Required<DeliveryAddressInput>>({ required: true })
/** Simpan alamat baru ke profil saat permintaan dikirim. */
const save = defineModel<boolean>('save', { required: true })
defineProps<{ errors: Record<string, string> }>()
/** Alamat utama terpasang: bukan isian pengguna. */
const emit = defineEmits<{ prefilled: [] }>()

const items = ref<SavedAddress[]>([])
/** Kosong = alamat baru diketik manual. */
const selectedId = ref('')
const choosing = ref(false)
const loading = ref(true)
const skeleton = useSkeleton(loading)
const selected = computed(() => items.value.find((item) => item.id === selectedId.value) ?? null)

// Ada isian manual yang bakal hilang kalau pindah ke alamat tersimpan?
const typedNew = () =>
  !selectedId.value && Boolean(address.value.streetAddress || address.value.provinceCode || address.value.cityName)

// Ganti pilihan alamat, konfirmasi dulu kalau ada ketikan yang belum disimpan.
async function select(item: SavedAddress | null) {
  if (typedNew() && item && !(await confirmDiscard())) return
  selectedId.value = item?.id ?? ''
  address.value = item ? toAddressInput(item.address) : emptyDeliveryAddress()
  save.value = false
  if (item) choosing.value = false
}

// Auto-pilih alamat utama, kalau tidak ada langsung buka mode pilih.
onMounted(async () => {
  try {
    items.value = (await apiFetch<{ data: SavedAddress[] }>('/buyer/addresses')).data
  } catch {
    items.value = [] // Buku alamat gagal dimuat: form manual tetap bisa dipakai.
  }
  const preferred = items.value.find((item) => item.isDefault)
  if (preferred) {
    selectedId.value = preferred.id
    address.value = toAddressInput(preferred.address)
    emit('prefilled')
  } else {
    choosing.value = true
    save.value = items.value.length === 0
  }
  loading.value = false
})
</script>

<template>
  <AddressSkeleton v-if="skeleton" />
  <div v-else-if="selected && !choosing" class="flex flex-wrap items-start justify-between gap-3 text-sm">
    <!-- Mode ringkas: cukup tampilkan alamat terpilih -->
    <div>
      <p class="flex flex-wrap items-center gap-2 font-semibold">
        {{ selected.label }}
        <span v-if="selected.isDefault" class="rounded-md bg-primary-soft px-2 py-0.5 text-xs text-primary">
          Utama
        </span>
      </p>
      <DeliveryAddressText class="mt-1 text-muted-strong" :address="selected.address" />
    </div>
    <button type="button" class="btn btn-soft" @click="choosing = true">Ubah alamat</button>
  </div>

  <div v-else class="space-y-4">
    <!-- Mode pilih: list alamat tersimpan + form alamat baru -->
    <div v-if="items.length">
      <ul class="divide-y divide-border text-sm" role="radiogroup" aria-label="Alamat tersimpan">
        <li v-for="item in items" :key="item.id">
          <label class="flex cursor-pointer gap-3 py-3">
            <input
              type="radio"
              name="saved-address"
              class="mt-1 accent-primary"
              :checked="selectedId === item.id"
              @click.prevent="select(item)"
            />
            <span>
              <span class="block font-semibold">{{ item.label }}</span>
              <DeliveryAddressText class="text-muted-strong" :address="item.address" />
            </span>
          </label>
        </li>
        <li>
          <label class="flex cursor-pointer items-center gap-3 py-3 font-semibold">
            <input
              type="radio"
              name="saved-address"
              class="accent-primary"
              :checked="!selectedId"
              @change="select(null)"
            />
            Alamat lain
          </label>
        </li>
      </ul>
      <RouterLink to="/app/profile" class="text-sm font-semibold text-primary hover:underline">
        Kelola alamat di profil
      </RouterLink>
    </div>
    <template v-if="!selectedId">
      <DeliveryAddressFields v-model="address" :errors="errors" />
      <label class="flex items-center gap-2 text-sm">
        <input v-model="save" type="checkbox" class="size-4 accent-primary" />
        {{ items.length ? 'Simpan alamat ini ke profil' : 'Simpan sebagai alamat utama di profil' }}
      </label>
    </template>
  </div>
</template>
