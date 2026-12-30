<script setup lang="ts">
/** Footer landing: brand, navigasi, kontak sosial, dan ilustrasi sawah penutup. */
import { Mail } from '@lucide/vue'
import { content } from '../../content/landing'
import AppContainer from '../ui/AppContainer.vue'
import BrandLogo from '../ui/BrandLogo.vue'

const footer = content.footer
// path icon WhatsApp dan TikTok ditulis manual karena nggak diambil dari lucide
const whatsappPath =
  'M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.300-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.200 8.200 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.100l-.8 1c-.1.2-.3.2-.5.100a6.700 6.700 0 0 1-3.300-2.900c-.3-.4.300-.4.700-1.300.1-.2 0-.3 0-.5l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.100-.7.3-.3.300-.9.900-.9 2.200s.9 2.500 1.100 2.700c.1.2 1.800 2.800 4.500 3.900 1.700.7 2.300.8 3.200.6.500-.1 1.500-.6 1.800-1.200.2-.6.2-1.100.100-1.200-.1-.1-.3-.2-.5-.3Z'
const tiktokPath =
  'M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-1.8-2.5V9.7a5.7 5.7 0 1 0 4.9 5.7V9.1a7.3 7.3 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6Z'
</script>

<template>
  <footer id="contact" class="overflow-hidden bg-bg pt-20 text-text">
    <AppContainer>
      <!-- tiga kolom di desktop, menumpuk di ponsel -->
      <div class="grid gap-10 sm:grid-cols-2 md:grid-cols-[1.1fr_1.2fr_1fr]">
        <div class="sm:col-span-2 md:col-span-1">
          <BrandLogo />
          <p class="mt-4 max-w-xs text-sm text-muted-strong">{{ content.brand.tagline }}</p>
        </div>

        <nav :aria-label="footer.navLabel">
          <p class="text-sm font-semibold">{{ footer.navTitle }}</p>
          <ul class="mt-4 grid grid-flow-col grid-cols-2 grid-rows-4 gap-x-6 gap-y-3 text-sm">
            <li v-for="item in content.nav.items" :key="item.href" class="min-w-0">
              <a :href="item.href" class="break-words text-muted-strong transition-colors hover:text-primary">{{ item.label }}</a>
            </li>
            <li class="min-w-0">
              <a href="#join" class="break-words text-muted-strong transition-colors hover:text-primary">{{ content.nav.cta }}</a>
            </li>
          </ul>
        </nav>

        <div>
          <p class="text-sm font-semibold">{{ footer.contactTitle }}</p>
          <p class="mt-4 max-w-xs text-sm text-muted-strong">{{ footer.contactBody }}</p>
          <ul class="mt-4 flex gap-3">
            <!-- link email dibuka di tab yang sama, sosmed di tab baru -->
            <li v-for="social in footer.socials" :key="social.id">
              <a
                :href="social.href"
                :aria-label="social.label"
                :title="social.label"
                :target="social.id === 'email' ? undefined : '_blank'"
                rel="noopener noreferrer"
                class="flex size-11 items-center justify-center rounded-full border border-border bg-surface text-primary transition-[color,background-color,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-primary hover:bg-primary hover:text-on-primary focus-visible:bg-primary focus-visible:text-on-primary"
              >
                <Mail v-if="social.id === 'email'" class="size-5" aria-hidden="true" />
                <svg v-else-if="social.id === 'instagram'" viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.3" cy="6.7" r="0.6" fill="currentColor" />
                </svg>
                <svg v-else-if="social.id === 'tiktok'" viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path :d="tiktokPath" />
                </svg>
                <svg v-else viewBox="0 0 24 24" class="size-5" fill="currentColor" aria-hidden="true">
                  <path :d="whatsappPath" />
                </svg>
              </a>
            </li>
          </ul>
          <p class="mt-3 max-w-xs text-xs text-muted-strong">{{ footer.statusNote }}</p>
        </div>
      </div>

      <p class="mt-14 text-center text-sm text-muted-strong">{{ footer.copyright }}</p>
    </AppContainer>

    <!-- Kedalaman: langit, nama besar, lalu sawah yang menutupi kaki hurufnya. -->
    <svg viewBox="0 0 1440 440" class="mt-2 block w-full" aria-hidden="true">
      <defs>
        <linearGradient id="ft-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#8fd0ee" stop-opacity="0" />
          <stop offset="0.35" stop-color="#8fd0ee" />
          <stop offset="1" stop-color="#d9f1fb" />
        </linearGradient>
        <linearGradient id="ft-hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#7cbd4a" />
          <stop offset="1" stop-color="#2f7d3b" />
        </linearGradient>
        <linearGradient id="ft-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#3f9143" />
          <stop offset="1" stop-color="#14532d" />
        </linearGradient>
      </defs>
      <rect width="1440" height="440" fill="url(#ft-sky)" />
      <g fill="#fff" opacity="0.7">
        <path d="M70 150c10-30 55-34 72-14 14-26 66-22 70 10 26-2 40 10 42 22H50c0-10 8-18 20-18Z" />
        <path d="M1180 120c8-24 44-27 58-11 11-21 53-18 56 8 21-2 32 8 34 18h-164c0-8 6-15 16-15Z" />
      </g>
      <!-- urutan layer penting: bukit belakang, teks raksasa, baru sawah depan -->
      <path d="M0 250C170 205 330 225 480 262S820 215 1010 232s320 30 430-12v220H0Z" fill="#5aa663" />
      <text x="720" y="270" text-anchor="middle" textLength="1360" lengthAdjust="spacingAndGlyphs" class="font-display" font-size="200" font-weight="800" fill="#fff">
        PANENBRIDGE
      </text>
      <path d="M0 262C130 232 270 238 420 268s290-30 470-24 330 46 550 4v192H0Z" fill="url(#ft-hill)" />
      <g fill="none" stroke="#a6d665" stroke-width="5" opacity="0.55">
        <path d="M-20 440C90 370 190 320 320 292M90 440c100-64 230-108 380-128M260 440c130-58 300-90 480-92M520 440c170-44 370-60 560-46M860 440c180-34 390-52 600-44" />
      </g>
      <path d="M0 372c220-52 430-30 640 8s480 6 800-40v100H0Z" fill="url(#ft-near)" />
    </svg>
    <!-- Ruang di ponsel agar tombol WhatsApp tidak menutupi huruf. -->
    <div class="-mt-px h-20 bg-[#14532d] md:hidden" />
  </footer>
</template>
