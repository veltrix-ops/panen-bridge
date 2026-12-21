<script setup lang="ts">
import { content } from '../../content/landing'
import AudienceTabs from '../interactive/AudienceTabs.vue'
import AppContainer from '../ui/AppContainer.vue'
import SectionHeading from '../ui/SectionHeading.vue'
</script>

<template>
  <section id="audiences" class="border-b border-border py-16 md:py-24">
    <AppContainer>
      <SectionHeading
        :eyebrow="content.audiences.eyebrow"
        :title="content.audiences.h2"
        :lead="content.audiences.lead"
      />

      <div class="mt-8">
        <AudienceTabs />
      </div>
    </AppContainer>
  </section>
</template>
