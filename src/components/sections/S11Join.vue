<script setup lang="ts">
import { content } from '../../content/landing'
import JoinForm from '../interactive/JoinForm.vue'
import AppContainer from '../ui/AppContainer.vue'
import SectionHeading from '../ui/SectionHeading.vue'
</script>

<template>
  <section id="join" class="border-b border-border bg-primary-soft/30 py-16 md:py-24">
    <AppContainer>
      <div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div>
          <SectionHeading
            :eyebrow="content.join.eyebrow"
            :title="content.join.h2"
            :lead="content.join.lead"
          />
        </div>

        <div class="rounded-lg border border-border bg-surface p-6 shadow-card md:p-8">
          <JoinForm />
        </div>
      </div>
    </AppContainer>
  </section>
</template>
