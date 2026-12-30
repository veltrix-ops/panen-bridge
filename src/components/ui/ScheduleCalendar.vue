<!-- Kalender mini jadwal + agenda, data datang dari prop events. -->
<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { formatDate } from '../../lib/format'
import { SCHEDULE_KINDS, type ScheduleEvent } from '../../lib/schedule'

/** Kalender jadwal dan deadline; tanggal bertitik bisa dipilih untuk melihat isinya. */
const props = defineProps<{ events: ScheduleEvent[] }>()

const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
/** YYYY-MM-DD versi waktu lokal (toISOString bisa geser hari karena UTC) */
const toIso = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
const today = toIso(new Date())

const month = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1))
const selected = ref('')

const title = computed(() => new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(month.value))
/** group event per tanggal */
const byDate = computed(() => {
  const map = new Map<string, ScheduleEvent[]>()
  for (const event of props.events) map.set(event.date, [...(map.get(event.date) ?? []), event])
  return map
})
/** sel grid bulan ini; null = padding biar minggu mulai dari Senin */
const days = computed(() => {
  const first = month.value
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  return [
    ...Array<null>((first.getDay() + 6) % 7).fill(null),
    ...Array.from({ length }, (_, i) => toIso(new Date(first.getFullYear(), first.getMonth(), i + 1))),
  ]
})
/** Tanpa tanggal terpilih, tampilkan agenda terdekat mulai hari ini. */
const listed = computed(() =>
  selected.value
    ? (byDate.value.get(selected.value) ?? [])
    : props.events
        .filter((event) => event.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 4),
)

/** pindah bulan sekaligus reset pilihan */
function move(step: number) {
  month.value = new Date(month.value.getFullYear(), month.value.getMonth() + step, 1)
  selected.value = ''
}
/** aria-label tanggal beserta isi agendanya */
const describe = (day: string) =>
  [formatDate(day), ...(byDate.value.get(day) ?? []).map((event) => `${SCHEDULE_KINDS[event.kind].label}: ${event.title}`)].join(', ')
</script>

<template>
  <div class="card overflow-hidden text-sm">
    <div class="p-4">
      <div class="flex items-center justify-between">
        <button type="button" class="rounded-md border border-border p-1.5 hover:bg-surface-muted" aria-label="Bulan sebelumnya" @click="move(-1)">
          <ChevronLeft class="size-4" aria-hidden="true" />
        </button>
        <h2 class="font-display text-base font-bold" aria-live="polite">{{ title }}</h2>
        <button type="button" class="rounded-md border border-border p-1.5 hover:bg-surface-muted" aria-label="Bulan berikutnya" @click="move(1)">
          <ChevronRight class="size-4" aria-hidden="true" />
        </button>
      </div>
      <!-- grid tanggal -->
      <div class="mt-3 grid grid-cols-7 gap-y-1 text-center">
        <span v-for="day in DAYS" :key="day" class="pb-1 text-xs font-semibold text-muted">{{ day }}</span>
        <template v-for="(day, index) in days" :key="day ?? index">
          <span v-if="!day" />
          <button
            v-else
            type="button"
            class="mx-auto flex size-9 flex-col items-center justify-center rounded-full tabular-nums"
            :class="[
              selected === day ? 'bg-primary font-bold text-white' : 'hover:bg-surface-muted',
              day === today && selected !== day ? 'bg-primary-soft font-bold text-primary' : '',
              byDate.has(day) ? 'font-bold' : day < today ? 'text-muted' : '',
            ]"
            :aria-label="describe(day)"
            :aria-pressed="selected === day"
            @click="selected = selected === day ? '' : day"
          >
            {{ Number(day.slice(8)) }}
            <span v-if="byDate.has(day)" class="flex gap-0.5" aria-hidden="true">
              <span
                v-for="kind in new Set(byDate.get(day)!.map((event) => event.kind))"
                :key="kind"
                class="size-1.5 rounded-full"
                :class="selected === day ? 'bg-white' : SCHEDULE_KINDS[kind].dot"
              />
            </span>
          </button>
        </template>
      </div>
      <!-- legenda warna titik -->
      <ul class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-strong">
        <li v-for="kind in new Set(events.map((event) => event.kind))" :key="kind" class="flex items-center gap-1.5">
          <span class="size-2 rounded-full" :class="SCHEDULE_KINDS[kind].dot" aria-hidden="true" />
          {{ SCHEDULE_KINDS[kind].label }}
        </li>
      </ul>
    </div>

    <!-- list agenda tanggal terpilih / terdekat -->
    <div class="border-t border-border">
      <p class="px-4 pt-3 text-xs font-semibold text-muted">
        {{ selected ? formatDate(selected) : 'Agenda terdekat' }}
      </p>
      <p v-if="!listed.length" class="px-4 py-3 text-muted">Tidak ada agenda.</p>
      <ul v-else class="divide-y divide-border">
        <li v-for="(event, index) in listed" :key="`${event.to}-${event.date}-${index}`">
          <RouterLink :to="event.to" class="flex gap-3 px-4 py-2.5 hover:bg-surface-muted active:bg-border">
            <span class="mt-1.5 size-2 shrink-0 rounded-full" :class="SCHEDULE_KINDS[event.kind].dot" aria-hidden="true" />
            <span class="min-w-0">
              <span class="block truncate font-semibold">{{ event.title }}</span>
              <span class="block text-xs text-muted">{{ SCHEDULE_KINDS[event.kind].label }}, {{ formatDate(event.date) }}</span>
            </span>
          </RouterLink>
        </li>
      </ul>
    </div>
  </div>
</template>
