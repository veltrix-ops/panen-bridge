<!-- Section ajakan gabung di landing: copy + foto di kiri, form di kanan. -->
<script setup lang="ts">
import { content } from '../../content/landing'
import JoinForm from '../interactive/JoinForm.vue'
import AppContainer from '../ui/AppContainer.vue'
</script>

<template>
  <section id="join" class="py-8">
    <AppContainer>
      <div class="grid items-start gap-14 md:grid-cols-2 md:gap-20">
        <div data-reveal>
          <h2 class="font-display text-3xl leading-tight font-semibold text-balance md:text-4xl">
            {{ content.join.h2 }}
          </h2>
          <p class="mt-4 max-w-md text-base leading-relaxed text-muted-strong md:text-lg">
            {{ content.join.lead }}
          </p>
          <img
            src="/landing/harvest-farmers.webp"
            alt="Dua petani memetik cabai merah ke dalam keranjang anyaman"
            width="1152"
            height="864"
            loading="lazy"
            class="mt-10 h-auto w-full max-w-md"
          />
        </div>

        <div class="rounded-2xl bg-surface p-6 md:p-8" data-reveal>
          <JoinForm />
        </div>
      </div>
    </AppContainer>
  </section>
</template>
