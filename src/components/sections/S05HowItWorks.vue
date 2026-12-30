<script setup lang="ts">
/** Section cara kerja: cerita perjalanan panen, peta SVG-nya digambar oleh journeyStory. */
import { onMounted, onUnmounted, ref } from 'vue'
import { content } from '../../content/landing'
import { initJourneyStory } from '../../lib/journeyStory'
import AppContainer from '../ui/AppContainer.vue'
import SectionHeading from '../ui/SectionHeading.vue'

const story = ref<HTMLElement | null>(null)
const world = ref<HTMLElement | null>(null)
const map = ref<SVGSVGElement | null>(null)
// diisi fungsi cleanup dari initJourneyStory
let cleanup: () => void = () => {}
// Ponsel: judul ikut di dalam panggung, sehingga perjalanan mulai dengan gudang di tengah layar.
const query = window.matchMedia?.('(max-width: 800px)')
const mobile = ref(query?.matches ?? false)
// update flag saat lewat breakpoint ponsel
const onViewportChange = () => { mobile.value = query?.matches ?? false }

// animasi baru di-init setelah semua ref siap
onMounted(() => {
  query?.addEventListener?.('change', onViewportChange)
  if (story.value && world.value && map.value) cleanup = initJourneyStory(story.value, world.value, map.value)
})

onUnmounted(() => {
  query?.removeEventListener?.('change', onViewportChange)
  cleanup()
})
</script>

<template>
  <section id="how-it-works" class="bg-surface py-8" :class="{ 'pt-0': mobile }">
    <AppContainer v-if="!mobile">
      <div class="pt-8 text-center" data-reveal>
        <SectionHeading :title="content.howItWorks.h2" :lead="content.howItWorks.lead" />
      </div>
    </AppContainer>

    <!-- Di luar AppContainer agar peta memakai lebar penuh di layar kecil. -->
    <div ref="story" class="pbs">
      <div ref="world" class="pbs-world">
        <!-- SVG kosong, isinya dirender dari JavaScript -->
        <svg ref="map" class="pbs-map" aria-hidden="true" />
        <!-- header, bukan div, agar .pbs-step:first-of-type tetap mengenai langkah pertama. -->
        <header v-if="mobile" class="relative pt-20 text-center" data-reveal>
          <AppContainer>
            <SectionHeading :title="content.howItWorks.h2" :lead="content.howItWorks.lead" />
          </AppContainer>
        </header>
        <!-- langkah ganjil pakai class r, teksnya pindah ke kanan -->
        <div v-for="(step, index) in content.howItWorks.journey" :key="step.title" class="pbs-step" :class="{ r: index % 2 === 1 }">
          <div class="pbs-text">
            <h3>{{ step.title }}</h3>
            <p>{{ step.body }}</p>
            <p class="pbs-figure">{{ step.figure }}</p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<!-- Tanpa scoped: elemen SVG dibuat lewat JavaScript. Semua selektor diawali .pbs. -->
<style>
.pbs { position: relative; max-width: 80rem; margin-inline: auto; }
/* Panggung setinggi layar; hanya aktif bila kamera berjalan. svh agar bilah alamat ponsel tidak mengubah tinggi. */
.pbs.is-pinned { height: 100vh; height: 100svh; overflow: hidden; }
.pbs-world { position: relative; }
/* ruang agar judul pertama tidak tertutup navbar saat panggung menempel */
.pbs.is-pinned .pbs-world { padding-top: 1.5rem; }
.pbs-map { position: absolute; inset: 0; width: 100%; height: 100%; overflow: hidden; }
/* satu blok per langkah; tingginya sekaligus jadi jarak scroll cerita */
.pbs-step { position: relative; display: flex; align-items: center; min-height: 640px; padding: 70px 0; overflow-x: clip; }
.pbs-step:first-of-type { min-height: 440px; }
.pbs-step:last-of-type { min-height: 380px; }
.pbs-text { position: relative; z-index: 1; width: 36%; margin-left: 6%; }
.pbs-step.r .pbs-text { margin: 0 6% 0 auto; }
.pbs-text h3 { margin-bottom: 0.8rem; font-size: clamp(1.7rem, 3.2vw, 2.75rem); font-weight: 700; line-height: 1.1; letter-spacing: -0.02em; }
.pbs-text p { color: var(--color-muted-strong); }
.pbs-text .pbs-figure { margin-top: 1rem; font-family: var(--font-display); font-size: 2.25rem; font-weight: 700; color: var(--color-primary); }
/* bayangan untuk objek di peta */
.pbs-map .shade { filter: drop-shadow(2px 4px 3px rgb(31 27 22 / 0.28)); }
/* label peta diberi stroke biar tetap kebaca di atas gambar */
.pbs-map text { font: 600 17px var(--font-sans); fill: var(--color-text); stroke: var(--color-surface); stroke-width: 6px; paint-order: stroke; }
/* ponsel: langkah lebih pendek, teks dan font diperkecil */
@media (max-width: 800px) {
  .pbs-step { min-height: 460px; }
  .pbs-step:first-of-type { min-height: 340px; }
  .pbs-step:last-of-type { min-height: 320px; }
  .pbs-text { width: 60%; margin-left: 4%; }
  .pbs-step.r .pbs-text { margin-right: 4%; }
  .pbs-text h3 { font-size: 1.35rem; }
  .pbs-text p { font-size: 0.95rem; }
  .pbs-text .pbs-figure { margin-top: 0.5rem; font-size: 1.4rem; }
  .pbs-map text { font-size: 13px; }
}
</style>
