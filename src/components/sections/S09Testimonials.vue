<script setup lang="ts">
/** Section testimoni: kolase foto, heading, lalu carousel ulasan. */
import { ref } from 'vue'
import { ImageIcon } from '@lucide/vue'
import { content } from '../../content/landing'
import ReviewCarousel from '../interactive/ReviewCarousel.vue'
import AppContainer from '../ui/AppContainer.vue'
import SectionHeading from '../ui/SectionHeading.vue'

/**
 * Kolom kolase dari kiri ke kanan. Taruh foto di public/landing/rating/<nama>.webp;
 * selama belum ada, petak placeholder yang tampil.
 */
const COLUMNS = [
  { show: 'hidden lg:flex', top: 40, height: 150, photos: ['panen-1', 'sortir-1'] },
  { show: 'hidden md:flex', top: 20, height: 112, photos: ['timbang-1', 'gudang-1', 'panen-2'] },
  { show: 'flex', top: 40, height: 236, photos: ['sortir-2'] },
  { show: 'flex', top: 0, height: 236, photos: ['panen-3'] },
  { show: 'flex', top: 0, height: 236, photos: ['timbang-2'] },
  { show: 'flex', top: 40, height: 236, photos: ['gudang-2'] },
  { show: 'hidden md:flex', top: 20, height: 112, photos: ['sortir-3', 'panen-4', 'timbang-3'] },
  { show: 'hidden lg:flex', top: 40, height: 150, photos: ['gudang-3', 'sortir-4'] },
]

// foto yang gagal load dicatat di sini, petak placeholder-nya tetap tampil.
const missing = ref(new Set<string>())
</script>

<template>
  <section id="testimonials" class="overflow-hidden py-8">
    <AppContainer>
      <!-- kolase dekoratif, disembunyikan dari screen reader. -->
      <div class="collage flex items-start justify-center gap-2 md:gap-4" data-reveal-group aria-hidden="true">
        <div
          v-for="(column, index) in COLUMNS"
          :key="index"
          :class="column.show"
          class="min-w-0 flex-1 flex-col gap-2 md:gap-3"
          :style="{ marginTop: `calc(${column.top}px * var(--s))` }"
        >
          <div
            v-for="photo in column.photos"
            :key="photo"
            class="relative flex flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl bg-primary-soft text-primary"
            :style="{ height: `calc(${column.height}px * var(--s))` }"
          >
            <ImageIcon class="size-5" />
            <span class="text-xs font-medium capitalize">{{ photo.split('-')[0] }}</span>
            <img
              v-if="!missing.has(photo)"
              :src="`/landing/rating/${photo}.webp`"
              alt=""
              loading="lazy"
              class="absolute inset-0 size-full object-cover"
              @error="missing.add(photo)"
            />
          </div>
        </div>
      </div>

      <!-- di desktop heading naik ngisi celah tengah kolase. -->
      <div class="relative mx-auto mt-8 max-w-[34rem] lg:-mt-20" data-reveal>
        <SectionHeading :title="content.testimonials.h2" :lead="content.testimonials.disclaimer" />
      </div>
    </AppContainer>

    <div class="mt-10" data-reveal>
      <ReviewCarousel />
    </div>
  </section>
</template>

<style scoped>
/* --s = skala kolase per breakpoint. */
.collage { --s: 0.6; }
@media (min-width: 768px) { .collage { --s: 0.8; } }
@media (min-width: 1024px) { .collage { --s: 1; } }
</style>
