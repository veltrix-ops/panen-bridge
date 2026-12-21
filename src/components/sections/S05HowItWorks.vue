<script setup lang="ts">
import { content } from '../../content/landing'
import WalkthroughStepper from '../interactive/WalkthroughStepper.vue'
import AppContainer from '../ui/AppContainer.vue'
import DemoTag from '../ui/DemoTag.vue'
import SectionHeading from '../ui/SectionHeading.vue'
</script>

<template>
  <section id="how-it-works" class="border-b border-border py-16 md:py-24">
    <AppContainer>
      <div class="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          :eyebrow="content.howItWorks.eyebrow"
          :title="content.howItWorks.h2"
          :lead="content.howItWorks.lead"
        />
        <div class="shrink-0">
          <DemoTag />
        </div>
      </div>

      <div class="mt-10">
        <WalkthroughStepper />
      </div>
    </AppContainer>
  </section>
</template>
