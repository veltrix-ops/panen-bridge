<script setup lang="ts">
/** Halaman landing: merangkai semua section dan menyalakan animasi scroll. */
import { onMounted, onUnmounted, ref } from 'vue'
import { initLandingMotion } from '../lib/landingMotion'
import { initSmoothScroll } from '../lib/smoothScroll'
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
import ScrollTopButton from '../components/ui/ScrollTopButton.vue'

const root = ref<HTMLElement | null>(null)
const showScrollTop = ref(false)
let cleanup: () => void = () => {}
let stopSmoothScroll: () => void = () => {}

// motion di-init setelah DOM ada, dan dibersihkan saat pindah halaman
onMounted(() => {
  stopSmoothScroll = initSmoothScroll()
  if (root.value) cleanup = initLandingMotion(root.value)
})

onUnmounted(() => {
  cleanup()
  stopSmoothScroll()
})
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
    <!-- FAB WhatsApp geser kalau tombol scroll-to-top lagi muncul -->
    <ScrollTopButton @toggle="showScrollTop = $event" />
    <WhatsAppFab :shifted="showScrollTop" />
  </div>
</template>
