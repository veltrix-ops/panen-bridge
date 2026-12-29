<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { initLandingMotion } from '../lib/landingMotion'
import S01Navbar from '../components/sections/S01Navbar.vue'
import S02Hero from '../components/sections/S02Hero.vue'
import S03Problem from '../components/sections/S03Problem.vue'
import S04Ecosystem from '../components/sections/S04Ecosystem.vue'
import S05HowItWorks from '../components/sections/S05HowItWorks.vue'
import S07Audiences from '../components/sections/S07Audiences.vue'
import S07bConversation from '../components/sections/S07bConversation.vue'
import S09Testimonials from '../components/sections/S09Testimonials.vue'
import S10Faq from '../components/sections/S10Faq.vue'
import S11Join from '../components/sections/S11Join.vue'
import S12Footer from '../components/sections/S12Footer.vue'
import WhatsAppFab from '../components/ui/WhatsAppFab.vue'

const root = ref<HTMLElement | null>(null)
let cleanup: () => void = () => {}

onMounted(() => {
  if (root.value) cleanup = initLandingMotion(root.value)
})

onUnmounted(() => cleanup())
</script>

<template>
  <div ref="root" class="landing min-h-screen bg-bg text-text">
    <S01Navbar />

    <main id="main">
      <S02Hero />
      <S03Problem />
      <S04Ecosystem />
      <S05HowItWorks />
      <S07Audiences />
      <S07bConversation />
      <S09Testimonials />
      <S10Faq />
      <S11Join />
    </main>

    <S12Footer />
    <WhatsAppFab />
  </div>
</template>
