<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { formatDate } from '../../lib/format'

/** Pemilih tanggal bergaya sendiri; nilai tetap string YYYY-MM-DD. */
const props = withDefaults(
  defineProps<{ modelValue: string; min?: string; max?: string; required?: boolean; placeholder?: string }>(),
  { min: '', max: '', required: false, placeholder: 'DD/MM/YYYY' },
)
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
// Manual pakai waktu lokal, toISOString() bisa geser sehari gara-gara UTC.
const toIso = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
const toDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y!, m! - 1, d!)
}
const today = toIso(new Date())
const id = useId()

const open = ref(false)
const alignRight = ref(false)
const cursor = ref(today)
const root = ref<HTMLElement | null>(null)

// Cek batas min/max, dan clamp posisi kursor ke dalam rentang.
const allowed = (iso: string) => (!props.min || iso >= props.min) && (!props.max || iso <= props.max)
const clamp = (iso: string) => (props.min && iso < props.min ? props.min : props.max && iso > props.max ? props.max : iso)
const title = computed(() =>
  new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(toDate(cursor.value)),
)
// Grid kalender: null = sel kosong sebelum tanggal 1, minggu mulai Senin.
const days = computed(() => {
  const current = toDate(cursor.value)
  const first = new Date(current.getFullYear(), current.getMonth(), 1)
  const offset = (first.getDay() + 6) % 7
  const length = new Date(current.getFullYear(), current.getMonth() + 1, 0).getDate()
  return [
    ...Array<null>(offset).fill(null),
    ...Array.from({ length }, (_, i) => toIso(new Date(current.getFullYear(), current.getMonth(), i + 1))),
  ]
})

// Buka popup. Kalau mepet kanan layar, popup dirapatkan ke kanan.
function show() {
  if (open.value) return
  cursor.value = clamp(props.modelValue || today)
  alignRight.value = (root.value?.getBoundingClientRect().left ?? 0) + 290 > window.innerWidth
  open.value = true
}

function choose(value: string) {
  if (value && !allowed(value)) return
  emit('update:modelValue', value)
  open.value = false
}

// Geser kursor per hari atau per bulan. Saat lompat bulan, tanggal dijepit biar 31 tidak meluber.
function move(days: number, months = 0) {
  const date = toDate(cursor.value)
  if (months) {
    const day = date.getDate()
    date.setDate(1)
    date.setMonth(date.getMonth() + months)
    date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()))
  } else date.setDate(date.getDate() + days)
  cursor.value = toIso(date)
}

// Navigasi keyboard: panah, PageUp/Down, Enter/Space, Escape.
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Tab') {
    open.value = false
    return
  }
  const steps: Record<string, [number, number?]> = {
    ArrowLeft: [-1],
    ArrowRight: [1],
    ArrowUp: [-7],
    ArrowDown: [7],
    PageUp: [0, -1],
    PageDown: [0, 1],
  }
  const step = steps[event.key]
  if (step) {
    event.preventDefault()
    if (!open.value) show()
    else move(...step)
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (open.value) choose(cursor.value)
    else show()
  } else if (event.key === 'Escape' && open.value) {
    event.preventDefault()
    open.value = false
  }
}

// Tutup popup kalau fokus benar-benar keluar komponen.
async function onFocusout(event: FocusEvent) {
  await nextTick()
  if (!root.value?.contains(event.relatedTarget as Node | null)) open.value = false
}
</script>

<template>
  <div ref="root" class="relative" @focusout="onFocusout">
    <!-- Input biasa (bukan readonly) agar validasi `required` bawaan tetap berjalan. -->
    <input
      type="text"
      inputmode="none"
      autocomplete="off"
      class="field-input cursor-pointer"
      :value="modelValue ? modelValue.split('-').reverse().join('/') : ''"
      :placeholder="placeholder"
      :required="required"
      :aria-expanded="open"
      :aria-controls="id"
      aria-haspopup="dialog"
      @click="show"
      @keydown="onKeydown"
      @beforeinput.prevent
    />
        <!-- Popup kalender, mousedown.prevent supaya fokus tetap di input -->
    <div
      v-if="open"
      :id="id"
      role="dialog"
      aria-label="Pilih tanggal"
      tabindex="-1"
      class="absolute z-30 mt-1 w-72 rounded-xl border border-border bg-surface p-3 text-sm font-normal shadow-lift"
      :class="alignRight ? 'right-0' : 'left-0'"
      @mousedown.prevent
      @click.prevent
    >
      <div class="flex items-center justify-between">
        <button type="button" class="rounded-md p-1.5 hover:bg-surface-muted" aria-label="Bulan sebelumnya" @click="move(0, -1)">
          <ChevronLeft class="size-4" aria-hidden="true" />
        </button>
        <p class="font-display font-bold" aria-live="polite">{{ title }}</p>
        <button type="button" class="rounded-md p-1.5 hover:bg-surface-muted" aria-label="Bulan berikutnya" @click="move(0, 1)">
          <ChevronRight class="size-4" aria-hidden="true" />
        </button>
      </div>
      <div class="mt-2 grid grid-cols-7 gap-0.5 text-center">
        <span v-for="day in DAYS" :key="day" class="py-1 text-xs text-muted">{{ day }}</span>
        <template v-for="(day, index) in days" :key="day ?? index">
          <span v-if="!day" />
          <button
            v-else
            type="button"
            tabindex="-1"
            class="h-9 rounded-md tabular-nums disabled:cursor-not-allowed disabled:text-border-strong"
            :class="
              day === modelValue
                ? 'bg-primary font-semibold text-white'
                : [day === cursor ? 'bg-primary-soft' : 'enabled:hover:bg-primary-soft', day === today ? 'font-bold text-primary' : '']
            "
            :disabled="!allowed(day)"
            :aria-label="formatDate(day)"
            :aria-pressed="day === modelValue"
            @click="choose(day)"
          >
            {{ Number(day.slice(8)) }}
          </button>
        </template>
      </div>
            <!-- Shortcut hapus dan hari ini -->
      <div class="mt-2 flex justify-between border-t border-border pt-2">
        <button type="button" class="font-semibold text-muted-strong hover:underline" @click="choose('')">Hapus</button>
        <button
          type="button"
          class="font-semibold text-primary hover:underline disabled:opacity-40"
          :disabled="!allowed(today)"
          @click="choose(today)"
        >
          Hari ini
        </button>
      </div>
    </div>
  </div>
</template>
