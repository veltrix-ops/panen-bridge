<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { ChevronDown } from '@lucide/vue'

/** Dropdown yang bisa dicari (pola ARIA combobox). */
const props = withDefaults(
  defineProps<{
    id: string
    modelValue: string
    label: string
    options: { value: string; label: string }[]
    placeholder?: string
    disabled?: boolean
    loading?: boolean
    /** Gagal memuat pilihan: menampilkan tombol coba lagi. */
    loadError?: string
    error?: string
    optional?: boolean
  }>(),
  { placeholder: 'Pilih', disabled: false, loading: false, loadError: '', error: '', optional: false },
)
const emit = defineEmits<{ 'update:modelValue': [value: string]; retry: [] }>()

const open = ref(false)
const query = ref('')
// index opsi yang lagi disorot
const active = ref(0)
const list = ref<HTMLElement | null>(null)

const selected = computed(() => props.options.find((item) => item.value === props.modelValue)?.label ?? '')
// filter case-insensitive berdasarkan label
const matches = computed(() => {
  const needle = query.value.trim().toLowerCase()
  return needle ? props.options.filter((item) => item.label.toLowerCase().includes(needle)) : props.options
})

// buka list dengan sorotan di pilihan sekarang
function show() {
  if (props.disabled || open.value) return
  open.value = true
  query.value = ''
  active.value = Math.max(0, props.options.findIndex((item) => item.value === props.modelValue))
  void scrollToActive()
}

function close() {
  open.value = false
  query.value = ''
}

// emit hanya kalau nilainya berubah
function choose(value: string) {
  if (value !== props.modelValue) emit('update:modelValue', value)
  close()
}

// jaga opsi yang disorot tetap kelihatan saat list di-scroll
async function scrollToActive() {
  await nextTick()
  list.value?.children[active.value]?.scrollIntoView?.({ block: 'nearest' })
}

function onInput(event: Event) {
  open.value = true
  query.value = (event.target as HTMLInputElement).value
  active.value = 0
}

// keyboard: panah buat geser (muter), Enter pilih, Esc tutup
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    if (!open.value) return show()
    const step = event.key === 'ArrowDown' ? 1 : -1
    active.value = (active.value + step + matches.value.length) % (matches.value.length || 1)
    void scrollToActive()
  } else if (event.key === 'Enter') {
    event.preventDefault()
    const item = matches.value[active.value]
    if (open.value && item) choose(item.value)
    else show()
  } else if (event.key === 'Escape' && open.value) {
    event.preventDefault()
    close()
  }
}

// kalau tiba-tiba disabled, tutup dropdown
watch(() => props.disabled, close)
</script>

<template>
  <div>
    <label class="field-label" :for="id">
      {{ label }} <span v-if="optional" class="font-normal text-muted">opsional</span>
    </label>
    <div class="relative">
      <!-- input merangkap display pilihan dan kotak pencarian -->
      <input
        :id="id"
        type="text"
        role="combobox"
        autocomplete="off"
        class="field-input !pr-9"
        :class="error ? '!border-danger' : ''"
        :value="open ? query : selected"
        :placeholder="loading ? 'Memuat...' : open && selected ? selected : placeholder"
        :disabled="disabled || loading"
        :aria-expanded="open"
        :aria-controls="`${id}-list`"
        :aria-activedescendant="open && matches[active] ? `${id}-option-${active}` : undefined"
        :aria-invalid="Boolean(error)"
        :aria-busy="loading"
        :aria-describedby="error || loadError ? `${id}-error` : undefined"
        @focus="show"
        @click="show"
        @input="onInput"
        @keydown="onKeydown"
        @blur="close"
      />
      <ChevronDown
        class="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted"
        aria-hidden="true"
      />
      <ul
        v-show="open"
        :id="`${id}-list`"
        ref="list"
        role="listbox"
        :aria-label="label"
        class="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-md border border-border bg-surface py-1 shadow-lift"
      >
        <!-- mousedown.prevent: cegah blur nutup list sebelum pilihan kepilih -->
        <li
          v-for="(item, index) in matches"
          :id="`${id}-option-${index}`"
          :key="item.value"
          role="option"
          :aria-selected="item.value === modelValue"
          class="cursor-pointer px-3 py-2 text-sm"
          :class="[index === active ? 'bg-primary-soft' : '', item.value === modelValue ? 'font-semibold' : '']"
          @mousedown.prevent="choose(item.value)"
          @mousemove="active = index"
        >
          {{ item.label }}
        </li>
        <li v-if="matches.length === 0" class="px-3 py-2 text-sm text-muted">Tidak ada hasil.</li>
      </ul>
    </div>
    <!-- error muat data diprioritaskan di atas error validasi -->
    <p v-if="loadError" :id="`${id}-error`" class="field-hint !text-danger" role="alert">
      {{ loadError }}
      <button type="button" class="font-semibold underline" @click="emit('retry')">Coba lagi</button>
    </p>
    <p v-else-if="error" :id="`${id}-error`" class="field-hint !text-danger">{{ error }}</p>
  </div>
</template>
