<script setup lang="ts">
/** Section FAQ di landing: accordion pertanyaan plus panel CTA WhatsApp. */
import { content } from '../../content/landing'
import FaqAccordion from '../interactive/FaqAccordion.vue'
import AppContainer from '../ui/AppContainer.vue'
import SectionHeading from '../ui/SectionHeading.vue'
import { MessageCircleQuestion } from '@lucide/vue'
</script>

<template>
  <section id="faq" class="py-8">
    <AppContainer>
      <div data-reveal>
        <SectionHeading :title="content.faq.h2" :lead="content.faq.lead" />
      </div>

      <div class="mt-14 grid gap-6 md:grid-cols-12 md:gap-8">
        <!-- Panel CTA, di mobile turun ke bawah accordion. -->
        <aside
          class="relative order-2 flex flex-col items-center justify-center gap-10 overflow-hidden rounded-2xl bg-primary bg-cover bg-center p-8 text-center text-on-primary md:order-none md:col-span-5"
          style="background-image: url(/landing/faq-bg.webp)"
          data-reveal
        >
          <div class="pointer-events-none absolute inset-0 rounded-2xl bg-primary/55" aria-hidden="true" />
          <span class="relative flex size-16 items-center justify-center rounded-full bg-on-primary text-primary">
            <MessageCircleQuestion class="size-8" :stroke-width="2.75" aria-hidden="true" />
          </span>
          <div class="relative space-y-2">
            <p class="font-display text-3xl leading-tight font-semibold">Masih ada pertanyaan?</p>
            <p class="mx-auto max-w-xs text-sm leading-relaxed text-on-primary/85">
              Isi formulir minat di bagian bawah halaman ini.
            </p>
          </div>
          <a
            :href="content.faq.whatsappUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="relative inline-flex h-12 w-full items-center justify-center rounded-xl bg-on-primary text-sm font-bold text-primary transition-colors hover:bg-bg"
          >
            {{ content.faq.asideCta }}
          </a>
        </aside>

        <div class="order-1 md:order-none md:col-span-7" data-reveal>
          <FaqAccordion />
        </div>
      </div>
    </AppContainer>
  </section>
</template>
