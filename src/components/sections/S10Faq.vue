<script setup lang="ts">
import { content } from '../../content/landing'
import FaqAccordion from '../interactive/FaqAccordion.vue'
import AppContainer from '../ui/AppContainer.vue'
import SectionHeading from '../ui/SectionHeading.vue'
</script>

<template>
  <section id="faq" class="border-b border-border bg-surface py-16 md:py-24">
    <AppContainer>
      <SectionHeading
        :eyebrow="content.faq.eyebrow"
        :title="content.faq.h2"
        :lead="content.faq.lead"
      />

      <div class="mt-10 max-w-3xl">
        <FaqAccordion />
      </div>
    </AppContainer>
  </section>
</template>
