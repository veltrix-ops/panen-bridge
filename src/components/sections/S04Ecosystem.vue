<script setup lang="ts">
/** Section ekosistem: modul produk disusun sebagai timeline vertikal; animasinya digerakkan lewat atribut data-*. */
import { content } from '../../content/landing'
import AppContainer from '../ui/AppContainer.vue'
import SectionHeading from '../ui/SectionHeading.vue'

const modules = content.ecosystem.modules
</script>

<template>
  <section id="ecosystem" class="py-8">
    <AppContainer>
      <div data-reveal>
        <SectionHeading :title="content.ecosystem.h2" :lead="content.ecosystem.lead" />
      </div>

      <!-- Vertical timeline: the line fills with scroll, each module lights its dot when reached. -->
      <div data-timeline class="relative mx-auto mt-20 max-w-2xl">
        <!-- dua garis ditumpuk: abu sebagai rel, hijau sebagai progres scroll -->
        <span class="absolute top-2 bottom-2 left-[56px] w-px bg-border" aria-hidden="true" />
        <span data-timeline-line class="absolute top-2 bottom-2 left-[56px] w-px bg-primary" aria-hidden="true" />

        <!-- nomor, dot, lalu penjelasan tiap modul -->
        <ol class="space-y-16">
          <li v-for="(module, index) in modules" :key="module.name" data-timeline-item class="relative pl-20 text-left">
            <span class="absolute top-0 left-0 w-8 text-right font-display text-lg font-semibold tabular-nums text-primary" aria-hidden="true">0{{ index + 1 }}</span>
            <span data-dot class="absolute top-2 left-[48px] size-4 rotate-45 rounded-[3px] bg-border" aria-hidden="true" />
            <h3 class="font-display text-2xl font-semibold">{{ module.name }}</h3>
            <p class="mt-1 text-sm font-medium text-primary">{{ module.question }}</p>
            <p class="mt-3 text-base leading-relaxed text-muted-strong">{{ module.body }}</p>
            <ul class="mt-4 space-y-2 text-base leading-relaxed text-muted-strong">
              <li v-for="point in module.points" :key="point" data-point class="relative pl-5 before:absolute before:top-[0.7em] before:left-0 before:size-1.5 before:rounded-full before:bg-primary">{{ point }}</li>
            </ul>
          </li>
        </ol>
      </div>

    </AppContainer>
  </section>
</template>
