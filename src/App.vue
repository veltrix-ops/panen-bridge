<script setup lang="ts">
import S01Navbar from './components/sections/S01Navbar.vue'
import S02Hero from './components/sections/S02Hero.vue'
import S03Problem from './components/sections/S03Problem.vue'
import S04Ecosystem from './components/sections/S04Ecosystem.vue'
import S05HowItWorks from './components/sections/S05HowItWorks.vue'
import S06ProductPreview from './components/sections/S06ProductPreview.vue'
import S07Audiences from './components/sections/S07Audiences.vue'
import S08Trust from './components/sections/S08Trust.vue'
import S09Commodities from './components/sections/S09Commodities.vue'
import S10Faq from './components/sections/S10Faq.vue'
import S11Join from './components/sections/S11Join.vue'
import S12Footer from './components/sections/S12Footer.vue'
</script>

<template>
  <a href="#main" class="skip-link">Lewati ke konten utama</a>

  <S01Navbar />

  <main id="main">
    <S02Hero />
    <S03Problem />
    <S04Ecosystem />
    <S05HowItWorks />
    <S06ProductPreview />
    <S07Audiences />
    <S08Trust />
    <S09Commodities />
    <S10Faq />
    <S11Join />
  </main>

  <S12Footer />
</template>
