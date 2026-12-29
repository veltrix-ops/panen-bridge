<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { Star } from '@lucide/vue'
import { content } from '../../content/landing'

const SPEED = 28 // px per detik
const COPIES = 3

const viewport = ref<HTMLElement | null>(null)
const track = ref<HTMLElement | null>(null)

let offset = 0
let hovering = false
let focused = false
let dragFrom: number | null = null
let frame = 0
let last = 0
let visible = true
let observer: IntersectionObserver | null = null
let motion: MediaQueryList | null = null

/** Lebar satu set kartu; kartu pertama salinan kedua menandai titik ulang. */
function loopWidth(): number {
  const items = track.value?.children
  const first = items?.[0] as HTMLElement | undefined
  const repeat = items?.[content.testimonials.reviews.length] as HTMLElement | undefined
  return first && repeat ? repeat.offsetLeft - first.offsetLeft : 0
}

function move(delta: number) {
  const width = loopWidth()
  if (!width || !track.value) return
  offset = (((offset + delta) % width) + width) % width
  track.value.style.transform = `translate3d(${-offset}px, 0, 0)`
}

function tick(now: number) {
  const elapsed = Math.min(now - last, 64)
  last = now
  if (visible && !hovering && !focused && dragFrom === null && !motion?.matches) move((SPEED * elapsed) / 1000)
  frame = requestAnimationFrame(tick)
}

function onDown(event: PointerEvent) {
  if (event.button !== 0) return
  dragFrom = event.clientX
  viewport.value?.setPointerCapture?.(event.pointerId)
}

function onDrag(event: PointerEvent) {
  if (dragFrom === null) return
  move(dragFrom - event.clientX)
  dragFrom = event.clientX
}

const onUp = () => (dragFrom = null)

function onHover(event: PointerEvent, value: boolean) {
  // Sentuhan tidak punya "keluar" yang jelas, jadi jeda hover hanya untuk mouse.
  if (event.pointerType === 'mouse') hovering = value
}

function onFocus(event: FocusEvent) {
  // Hanya fokus keyboard yang menjeda; klik mouse tidak boleh menahan gerak.
  focused = (event.target as HTMLElement).matches(':focus-visible')
}

onMounted(() => {
  if (typeof window.matchMedia !== 'function') return
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  if (typeof IntersectionObserver === 'function' && viewport.value) {
    observer = new IntersectionObserver(([entry]) => (visible = Boolean(entry?.isIntersecting)))
    observer.observe(viewport.value)
  }
  last = performance.now()
  frame = requestAnimationFrame(tick)
})

onUnmounted(() => {
  cancelAnimationFrame(frame)
  observer?.disconnect()
})
</script>

<template>
  <div class="relative">
    <div
      ref="viewport"
      class="cursor-grab touch-pan-y overflow-hidden py-2 select-none active:cursor-grabbing"
      role="region"
      aria-label="Testimoni ilustratif, geser dengan tombol panah"
      tabindex="0"
      @pointerenter="onHover($event, true)"
      @pointerleave="onHover($event, false)"
      @pointerdown="onDown"
      @pointermove="onDrag"
      @pointerup="onUp"
      @pointercancel="onUp"
      @lostpointercapture="onUp"
      @focus="onFocus"
      @blur="focused = false"
      @keydown.left.prevent="move(-120)"
      @keydown.right.prevent="move(120)"
      @dragstart.prevent
    >
      <ul ref="track" class="flex w-max will-change-transform">
        <template v-for="copy in COPIES" :key="copy">
          <li
            v-for="review in content.testimonials.reviews"
            :key="`${copy}-${review.name}`"
            class="flex w-[17.5rem] shrink-0 flex-col gap-4 border-l border-border px-8 py-2 md:w-[22rem]"
            :aria-hidden="copy > 1 ? 'true' : undefined"
          >
            <div class="flex gap-0.5 text-warning" role="img" :aria-label="`${review.stars} dari 5 bintang`">
              <Star
                v-for="star in 5"
                :key="star"
                class="size-4"
                :class="star <= review.stars ? 'fill-current' : ''"
                aria-hidden="true"
              />
            </div>
            <p class="flex-1 text-sm leading-relaxed text-muted-strong">“{{ review.comment }}”</p>
            <div class="flex items-center gap-3">
              <span
                class="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white"
                aria-hidden="true"
              >
                {{ review.initials }}
              </span>
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold">{{ review.name }}</p>
                <span class="mt-1 inline-block rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
                  {{ review.role }}
                </span>
              </div>
            </div>
          </li>
        </template>
      </ul>
    </div>
    <div class="pointer-events-none absolute inset-y-0 left-0 w-10 bg-linear-to-r from-bg to-transparent md:w-32" aria-hidden="true" />
    <div class="pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l from-bg to-transparent md:w-32" aria-hidden="true" />
  </div>
</template>
