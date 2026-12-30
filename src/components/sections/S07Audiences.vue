<script setup lang="ts">
/** Section landing "untuk siapa": judul + tab per audiens. */
import { content } from '../../content/landing'
import AudienceTabs from '../interactive/AudienceTabs.vue'
import AppContainer from '../ui/AppContainer.vue'
</script>

<template>
  <section id="audiences" class="py-8">
    <!-- reveal saat scroll lewat data-reveal. -->
    <AppContainer>
      <div class="mx-auto max-w-[1120px]">
        <div data-reveal>
          <h2 class="mx-auto max-w-3xl text-center font-display text-3xl leading-tight font-semibold text-balance md:text-4xl">
            {{ content.audiences.h2 }}
          </h2>
          <p class="mx-auto mt-4 max-w-2xl text-center text-base leading-relaxed text-muted-strong md:text-lg">
            {{ content.audiences.lead }}
          </p>
        </div>
        <div class="mt-8" data-reveal>
          <AudienceTabs />
        </div>
      </div>
    </AppContainer>
  </section>
</template>
