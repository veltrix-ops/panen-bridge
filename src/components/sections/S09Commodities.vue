<script setup lang="ts">
import { Sprout } from '@lucide/vue'
import { content } from '../../content/landing'
import AppContainer from '../ui/AppContainer.vue'
import SectionHeading from '../ui/SectionHeading.vue'
import StatusBadge from '../ui/StatusBadge.vue'
</script>

<template>
  <section id="commodities" class="border-b border-border py-16 md:py-24">
    <AppContainer>
      <SectionHeading
        :eyebrow="content.commodities.eyebrow"
        :title="content.commodities.h2"
        :lead="content.commodities.lead"
      />

      <div class="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <article class="rounded-lg border border-border bg-surface p-6">
          <div class="flex items-center justify-between gap-3">
            <span class="flex size-10 items-center justify-center rounded-md bg-primary-soft text-primary">
              <Sprout class="size-5" aria-hidden="true" />
            </span>
            <StatusBadge tone="success" :label="content.commodities.card.badge" />
          </div>
          <h3 class="mt-4 text-lg font-semibold">{{ content.commodities.card.name }}</h3>
          <p class="mt-2 text-sm leading-relaxed text-muted-strong">
            {{ content.commodities.card.body }}
          </p>
        </article>
      </div>

      <p class="mt-6 text-sm text-muted-strong">{{ content.commodities.note }}</p>
    </AppContainer>
  </section>
</template>
