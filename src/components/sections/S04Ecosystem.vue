<script setup lang="ts">
import { ArrowDown, ArrowRight, ArrowUpRight, FileCheck, Handshake, Layers } from '@lucide/vue'
import { content } from '../../content/landing'
import AppContainer from '../ui/AppContainer.vue'
import SectionHeading from '../ui/SectionHeading.vue'

const icons = [Layers, FileCheck, Handshake]
const modules = content.ecosystem.modules
</script>

<template>
  <section id="ecosystem" class="border-b border-border bg-surface py-16 md:py-24">
    <AppContainer>
      <SectionHeading
        :eyebrow="content.ecosystem.eyebrow"
        :title="content.ecosystem.h2"
        :lead="content.ecosystem.lead"
        align="center"
      />

      <ol class="mt-10 grid gap-5 md:grid-cols-3">
        <li
          v-for="(module, index) in modules"
          :key="module.name"
          class="relative rounded-lg border border-border bg-surface p-6"
        >
          <div class="flex items-center justify-between gap-3">
            <span
              class="flex size-10 items-center justify-center rounded-md bg-primary-soft text-primary"
            >
              <component :is="icons[index]" class="size-5" aria-hidden="true" />
            </span>
            <span class="text-xs font-semibold text-muted-strong">0{{ index + 1 }}</span>
          </div>

          <h3 class="mt-5 font-display text-xl font-bold">{{ module.name }}</h3>
          <p class="mt-1 text-sm font-semibold text-primary">{{ module.question }}</p>
          <p class="mt-3 text-sm leading-relaxed text-muted-strong">{{ module.body }}</p>

          <ul class="mt-4 space-y-2 text-sm text-muted-strong">
            <li v-for="point in module.points" :key="point" class="flex gap-2">
              <span class="mt-2 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              {{ point }}
            </li>
          </ul>

          <ArrowRight
            v-if="index < modules.length - 1"
            class="absolute top-1/2 -right-6 hidden size-5 -translate-y-1/2 text-border md:block"
            aria-hidden="true"
          />
          <ArrowDown
            v-if="index < modules.length - 1"
            class="mx-auto mt-4 size-5 text-border md:hidden"
            aria-hidden="true"
          />
        </li>
      </ol>

      <div class="mt-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <p class="text-sm font-medium text-muted-strong">{{ content.ecosystem.connector }}</p>
        <a
          href="#how-it-works"
          class="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary-hover"
        >
          {{ content.ecosystem.link }}
          <ArrowUpRight class="size-4" aria-hidden="true" />
        </a>
      </div>
    </AppContainer>
  </section>
</template>
