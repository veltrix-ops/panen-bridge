<!-- Hero landing: headline, statistik, dan peta heksagon SVG interaktif. -->
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ArrowRight, MapPin, Sprout, Users } from '@lucide/vue'
import { content } from '../../content/landing'
import { formatNumber } from '../../lib/format'
import { isMobileMap, playMapIntro } from '../../lib/mapIntro'
import mapSvg from '../../assets/hero-map.svg?raw'
import AppButton from '../ui/AppButton.vue'
import AppContainer from '../ui/AppContainer.vue'

const hero = content.hero
const statIcons = [Sprout, Users, MapPin]

const root = ref<HTMLElement | null>(null)
const tip = ref({ text: '', x: 0, y: 0 })
// Filter legenda yang sedang aktif.
let activeKey = ''

onMounted(() => {
  if (root.value) playMapIntro(root.value)
})

// Shortcut query di dalam peta, karena isi SVG dari v-html tidak bisa pakai ref Vue.
const all = (selector: string) => [...(root.value?.querySelectorAll<SVGGraphicsElement>(selector) ?? [])]
const closest = (event: Event, selector: string) => (event.target as Element).closest<SVGGraphicsElement>(selector)

// Sorot heksagon di bawah kursor beserta tetangganya, atau seluruh wilayah dari kartu negara.
function onOver(event: PointerEvent) {
  all('.near, .sel').forEach((el) => el.classList.remove('near', 'sel'))
  const hex = closest(event, '.hx')
  const card = closest(event, '.card')

  // Sorot tetangga mengukur ratusan heksagon; dilewati di ponsel.
  if (hex && !isMobileMap()) {
    const box = hex.getBBox()
    for (const other of hex.parentElement!.querySelectorAll<SVGGraphicsElement>('.hx')) {
      const next = other.getBBox()
      const distance = Math.hypot(next.x - box.x, next.y - box.y)
      if (distance > 5 && distance < 26) other.classList.add('near')
    }
  }

  const name = hex?.dataset.n ?? card?.dataset.c ?? ''
  if (card && name === 'Indonesia') {
    all('.hx:not(.faint):not([data-n="Malaysia"])').forEach((el) => el.classList.add('sel'))
  } else if (name) {
    all(`[data-n="${name}"]`).forEach((el) => el.classList.add('sel'))
  }
  tip.value = { text: hex ? name : '', x: event.clientX, y: event.clientY }
}

// Tooltip ikut kursor, di-skip untuk touch.
function onMove(event: PointerEvent) {
  if (event.pointerType === 'touch') return
  tip.value = { ...tip.value, x: event.clientX, y: event.clientY }
}

// Kursor keluar peta: bersihkan sorotan.
function onLeave() {
  all('.near, .sel').forEach((el) => el.classList.remove('near', 'sel'))
  tip.value = { ...tip.value, text: '' }
}

// Klik heksagon untuk menandai; klik legenda untuk menyaring tingkat aktivitas.
function onClick(event: Event) {
  closest(event, '.hx')?.classList.toggle('on')
  const key = closest(event, '.key')
  if (!key) return
  activeKey = activeKey === key.dataset.k ? '' : (key.dataset.k ?? '')
  all('.hx').forEach((el) => el.classList.toggle('dim', !!activeKey && el.dataset.l !== activeKey))
  all('.key').forEach((el) => el.classList.toggle('sel', el.dataset.k === activeKey))
}

// Versi keyboard: Enter di legenda sama dengan klik.
function onEnter(event: Event) {
  if (closest(event, '.key')) onClick(event)
}
</script>

<template>
  <section id="top" class="relative isolate flex min-h-[100svh] flex-col overflow-hidden pt-28 pb-40 md:pb-56">
    <img
      data-hero-bg
      src="/landing/hero-landscape.webp"
      alt=""
      fetchpriority="high"
      class="hero-land absolute inset-x-0 bottom-0 -z-10 h-44 w-full origin-bottom object-cover object-bottom md:h-64"
    />

        <!-- Kiri copy + CTA, kanan statistik + peta -->
    <AppContainer class="my-auto">
      <div class="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div data-reveal>
          <h1 class="font-display text-4xl leading-[1.12] font-extrabold tracking-[-0.02em] text-balance md:text-5xl xl:text-[3.5rem]">
            {{ hero.h1 }} <span class="text-primary">{{ hero.h1Accent }}</span>
          </h1>
          <p class="mt-6 max-w-md text-base leading-relaxed text-muted-strong md:text-lg">{{ hero.sub }}</p>
          <AppButton href="#problem" size="lg" class="mt-8">
            {{ hero.ctaPrimary }}
            <ArrowRight class="size-5" aria-hidden="true" />
          </AppButton>
        </div>

        <div class="min-w-0">
          <dl class="grid grid-cols-3 divide-x divide-border sm:flex">
            <div v-for="(stat, index) in hero.stats" :key="stat.label" class="relative flex flex-col-reverse justify-end px-3 pt-10 first:pl-0 sm:min-h-8 sm:justify-center sm:px-4 sm:pt-0 sm:last:pr-0 xl:px-5">
              <!-- Ikon di dalam dt karena grup dl hanya boleh berisi dt dan dd. -->
              <dt class="text-xs leading-snug text-muted-strong sm:ml-11 sm:text-sm sm:whitespace-nowrap lg:whitespace-normal xl:whitespace-nowrap">
                <component :is="statIcons[index]" class="absolute top-0 size-8 text-primary sm:top-1/2 sm:-ml-11 sm:-translate-y-1/2" aria-hidden="true" />
                {{ stat.label }}
              </dt>
              <dd
                class="font-display text-lg font-extrabold tabular-nums sm:ml-11 sm:text-2xl"
                :data-count="stat.count"
                :data-suffix="stat.suffix"
              >
                {{ formatNumber(stat.count) }}{{ stat.suffix }}
              </dd>
            </div>
          </dl>

          <!-- SVG statis milik proyek, bukan masukan pengguna. -->
          <div
            ref="root"
            class="mt-4"
            @pointerover="onOver"
            @pointermove="onMove"
            @pointerleave="onLeave"
            @click="onClick"
            @keydown.enter="onEnter"
            v-html="mapSvg"
          />
        </div>
      </div>
    </AppContainer>

        <!-- Tooltip nama wilayah -->
    <div
      v-show="tip.text"
      class="pointer-events-none fixed z-40 rounded-lg bg-text px-3 py-1.5 text-sm text-on-primary"
      :style="{ left: `${tip.x + 14}px`, top: `${tip.y + 14}px` }"
    >
      {{ tip.text }}
    </div>
  </section>
</template>

<!-- Tanpa scoped: isi SVG masuk lewat v-html. Semua selektor diawali .hm. -->
<style>
/* Bukit di bawah dibuat memudar ke atas biar nyatu dengan background. */
.hero-land { mask-image: linear-gradient(transparent, #000 35%); }
/* Kanvas peta: responsif mengikuti lebar kolom. */
.hm { display: block; width: 100%; height: auto; overflow: hidden; font-family: var(--font-display); }
/* Heksagon dasar, hover/terpilih jadi nyala dan sedikit membesar. */
.hm .hx { cursor: pointer; transform-box: fill-box; transform-origin: center; transition: fill 0.25s, filter 0.25s, opacity 0.25s, transform 0.2s; }
.hm .hx:hover, .hm .hx.on { fill: #e9f94a; stroke: #fbffd0; stroke-width: 2; filter: drop-shadow(0 0 7px #d4ee12); transform: scale(1.18); }
/* State sorotan: samar, tetangga, diredupkan, dan terpilih. */
.hm .hx.faint { opacity: 0.55; }
.hm .hx.near { fill: #a8dd3a; }
.hm .hx.dim { opacity: 0.15; }
.hm .hx.sel { filter: brightness(1.35) drop-shadow(0 0 4px #c6e62a); }
/* Garis rute putus-putus, mengalir saat disorot. */
.hm .arc { fill: none; stroke: #62bd7c; stroke-width: 1.5; stroke-dasharray: 6 6; }
.hm .arc.sel { stroke: #b5cc00; stroke-width: 3; animation: hm-flow 1s linear infinite; }
@keyframes hm-flow { to { stroke-dashoffset: -24; } }
/* Kartu negara dan legenda yang bisa diklik. */
.hm .card, .hm .key { cursor: pointer; }
.hm .card rect:first-child { fill: #fff; filter: drop-shadow(0 3px 8px #0002); transition: fill 0.2s; }
.hm .card:hover rect:first-child, .hm .card:focus-visible rect:first-child { fill: #f6fccf; }
.hm .key.sel { stroke: #e0f020; stroke-width: 3; }
</style>
