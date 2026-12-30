<script setup lang="ts">
/* Section landing "masalah": tiga kartu bernomor, teks dari content/landing. */
import { content } from '../../content/landing'
import AppContainer from '../ui/AppContainer.vue'
import SectionHeading from '../ui/SectionHeading.vue'
</script>

<template>
  <section id="problem" class="py-8">
    <AppContainer>
      <div data-reveal>
        <SectionHeading :title="content.problem.h2" :lead="content.problem.lead" />
      </div>
      <ol class="mx-auto mt-16 grid max-w-4xl gap-12 text-center md:grid-cols-3 md:gap-10" data-reveal-group>
        <li v-for="(card, index) in content.problem.cards" :key="card.title" class="space-y-3">
          <p class="font-mono text-sm text-muted">0{{ index + 1 }}</p>
          <h3 class="font-display text-xl font-semibold">{{ card.title }}</h3>
          <p class="text-base leading-relaxed text-muted-strong">{{ card.body }}</p>
        </li>
      </ol>
    </AppContainer>
  </section>
</template>
