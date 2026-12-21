<script setup lang="ts">
import { CircleX, Info, ShieldCheck, Sprout, Users } from '@lucide/vue'
import { content } from '../../content/landing'
import AppCard from '../ui/AppCard.vue'
import AppContainer from '../ui/AppContainer.vue'
import SectionHeading from '../ui/SectionHeading.vue'

const icons = [Info, ShieldCheck, Users, Sprout]
</script>

<template>
  <section id="trust" class="border-b border-border bg-surface py-16 md:py-24">
    <AppContainer>
      <SectionHeading
        :eyebrow="content.trust.eyebrow"
        :title="content.trust.h2"
        :lead="content.trust.lead"
      />

      <ul class="mt-10 grid gap-5 md:grid-cols-2">
        <AppCard v-for="(principle, index) in content.trust.principles" :key="principle.title" as="li">
          <div class="flex items-start gap-3">
            <span class="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
              <component :is="icons[index]" class="size-4.5" aria-hidden="true" />
            </span>
            <div>
              <h3 class="text-base font-semibold">{{ principle.title }}</h3>
              <p class="mt-1 text-sm leading-relaxed text-muted-strong">{{ principle.body }}</p>
            </div>
          </div>
        </AppCard>
      </ul>

      <div class="mt-8 rounded-lg border border-border p-6 md:p-8">
        <h3 class="font-display text-lg font-bold">{{ content.trust.panelTitle }}</h3>

        <div class="mt-5 grid gap-6 md:grid-cols-2">
          <div>
            <p class="text-xs font-semibold tracking-wide text-primary uppercase">
              {{ content.trust.isTitle }}
            </p>
            <ul class="mt-3 space-y-2 text-sm text-muted-strong">
              <li v-for="item in content.trust.is" :key="item" class="flex gap-2">
                <span class="mt-2 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                {{ item }}
              </li>
            </ul>
          </div>
          <div>
            <p class="text-xs font-semibold tracking-wide text-danger uppercase">
              {{ content.trust.isNotTitle }}
            </p>
            <ul class="mt-3 space-y-2 text-sm text-muted-strong">
              <li v-for="item in content.trust.isNot" :key="item" class="flex gap-2">
                <CircleX class="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
                {{ item }}
              </li>
            </ul>
          </div>
        </div>

        <p class="mt-6 border-t border-border pt-4 text-xs leading-relaxed text-muted-strong">
          {{ content.trust.disclaimerOriginal }}
          <span class="mt-1 block">{{ content.trust.verificationNote }}</span>
        </p>
      </div>
    </AppContainer>
  </section>
</template>
