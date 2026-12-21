<script setup lang="ts">
import { ClipboardCheck, Network, Truck } from '@lucide/vue'
import { content } from '../../content/landing'
import AppCard from '../ui/AppCard.vue'
import AppContainer from '../ui/AppContainer.vue'
import SectionHeading from '../ui/SectionHeading.vue'

const icons = [Network, ClipboardCheck, Truck]
</script>

<template>
  <section id="problem" class="border-b border-border py-16 md:py-24">
    <AppContainer>
      <SectionHeading
        :eyebrow="content.problem.eyebrow"
        :title="content.problem.h2"
        :lead="content.problem.lead"
      />

      <ul class="mt-10 grid gap-5 md:grid-cols-3">
        <AppCard v-for="(card, index) in content.problem.cards" :key="card.title" as="li" padding="lg">
          <span class="flex size-10 items-center justify-center rounded-md bg-primary-soft text-primary">
            <component :is="icons[index]" class="size-5" aria-hidden="true" />
          </span>
          <h3 class="mt-4 text-lg font-semibold">{{ card.title }}</h3>
          <p class="mt-2 text-sm leading-relaxed text-muted-strong">{{ card.body }}</p>
        </AppCard>
      </ul>
    </AppContainer>
  </section>
</template>
