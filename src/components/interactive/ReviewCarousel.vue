<!-- Carousel testimoni yang jalan sendiri tanpa ujung; bisa digeser, pakai panah, dan hormat ke reduced motion. -->
<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { Star } from '@lucide/vue'
import { content } from '../../content/landing'

const SPEED = 28 // px per detik
/** kartu digandakan biar loop-nya mulus */
const COPIES = 3

const viewport = ref<HTMLElement | null>(null)
const track = ref<HTMLElement | null>(null)

/** state animasi sengaja non-reaktif, di-update tiap frame */
let offset = 0
let hovering = false
let focused = false
let dragFrom: number | null = null
let frame = 0
let last = 0
let visible = true
let observer: IntersectionObserver | null = null
let motion: MediaQueryList | null = null
/** di bawah breakpoint sm carousel digeser manual (scroll-snap), tanpa marquee */
let compact: MediaQueryList | null = null

/** Lebar satu set kartu; kartu pertama salinan kedua menandai titik ulang. */
function loopWidth(): number {
  const items = track.value?.children
  const first = items?.[0] as HTMLElement | undefined
  const repeat = items?.[content.testimonials.reviews.length] as HTMLElement | undefined
  return first && repeat ? repeat.offsetLeft - first.offsetLeft : 0
}

/** geser track; modulo lebar loop biar offset gak pernah habis */
function move(delta: number) {
  const width = loopWidth()
  if (!width || !track.value) return
  offset = (((offset + delta) % width) + width) % width
  track.value.style.transform = `translate3d(${-offset}px, 0, 0)`
}

/** loop rAF; delta waktu di-cap 64ms biar gak loncat setelah tab nganggur */
function tick(now: number) {
  const elapsed = Math.min(now - last, 64)
  last = now
  if (!compact?.matches && visible && !hovering && !focused && dragFrom === null && !motion?.matches) move((SPEED * elapsed) / 1000)
  frame = requestAnimationFrame(tick)
}

/** mulai drag (tombol kiri / sentuhan) */
function onDown(event: PointerEvent) {
  if (event.button !== 0 || compact?.matches) return
  dragFrom = event.clientX
  viewport.value?.setPointerCapture?.(event.pointerId)
}

function onDrag(event: PointerEvent) {
  if (dragFrom === null) return
  move(dragFrom - event.clientX)
  dragFrom = event.clientX
}

/** lepas drag */
const onUp = () => (dragFrom = null)

function onHover(event: PointerEvent, value: boolean) {
  // Sentuhan tidak punya "keluar" yang jelas, jadi jeda hover hanya untuk mouse.
  if (event.pointerType === 'mouse') hovering = value
}

function onFocus(event: FocusEvent) {
  // Hanya fokus keyboard yang menjeda; klik mouse tidak boleh menahan gerak.
  focused = (event.target as HTMLElement).matches(':focus-visible')
}

/** panah: di mobile geser satu item, selain itu geser track */
function onArrow(direction: 1 | -1) {
  if (!compact?.matches) return move(direction * 120)
  const item = track.value?.firstElementChild as HTMLElement | null
  viewport.value?.scrollBy({ left: direction * (item?.offsetWidth ?? 0), behavior: motion?.matches ? 'auto' : 'smooth' })
}

/** pindah mode: buang posisi dari mode sebelumnya */
function resetPosition() {
  offset = 0
  dragFrom = null
  if (track.value) track.value.style.transform = ''
  if (viewport.value) viewport.value.scrollLeft = 0
}

/* animasi baru jalan di browser yang punya matchMedia; pause juga saat di luar layar */
onMounted(() => {
  if (typeof window.matchMedia !== 'function') return
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  compact = window.matchMedia('(width < 40rem)')
  compact.addEventListener?.('change', resetPosition)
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
  compact?.removeEventListener?.('change', resetPosition)
})
</script>

<template>
  <div class="relative">
    <!-- area yang bisa digeser dan difokus keyboard -->
    <div
      ref="viewport"
      class="overflow-hidden py-2 max-sm:snap-x max-sm:snap-mandatory max-sm:overflow-x-auto max-sm:overscroll-x-contain max-sm:[scrollbar-width:none] sm:cursor-grab sm:touch-pan-y sm:select-none sm:active:cursor-grabbing"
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
      @keydown.left.prevent="onArrow(-1)"
      @keydown.right.prevent="onArrow(1)"
      @dragstart.prevent
    >
      <ul ref="track" class="flex w-max sm:will-change-transform">
        <!-- salinan kedua dan seterusnya disembunyikan dari screen reader -->
        <template v-for="copy in COPIES" :key="copy">
          <li
            v-for="review in content.testimonials.reviews"
            :key="`${copy}-${review.name}`"
            class="flex w-[82vw] shrink-0 snap-start flex-col gap-4 border-l border-border px-6 py-2 sm:w-[340px] lg:w-[430px] lg:px-11"
            :class="copy > 1 ? 'max-sm:hidden' : ''"
            :aria-hidden="copy > 1 ? 'true' : undefined"
          >
            <div class="flex items-center justify-between gap-3">
              <div class="flex gap-0.5 text-warning" role="img" :aria-label="`${review.stars} dari 5 bintang`">
                <Star
                  v-for="star in 5"
                  :key="star"
                  class="size-4"
                  :class="star <= review.stars ? 'fill-current' : ''"
                  aria-hidden="true"
                />
              </div>
              <span class="shrink-0 rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
                {{ review.role }}
              </span>
            </div>
            <p class="flex-1 text-sm leading-7 text-text/85">“{{ review.comment }}”</p>
            <div class="flex items-center gap-3">
              <span
                class="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white"
                aria-hidden="true"
              >
                {{ review.initials }}
              </span>
              <p class="min-w-0 truncate text-sm font-semibold">{{ review.name }}</p>
            </div>
          </li>
        </template>
      </ul>
    </div>
    <!-- fade di tepi kiri-kanan -->
    <div class="pointer-events-none absolute max-sm:hidden inset-y-0 left-0 w-10 bg-linear-to-r from-bg to-transparent md:w-32" aria-hidden="true" />
    <div class="pointer-events-none absolute max-sm:hidden inset-y-0 right-0 w-10 bg-linear-to-l from-bg to-transparent md:w-32" aria-hidden="true" />
  </div>
</template>
