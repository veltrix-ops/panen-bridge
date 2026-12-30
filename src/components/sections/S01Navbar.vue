<script setup lang="ts">
/** Navbar landing: efek pil saat scroll, scrollspy, dan menu mobile. */
import { onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Menu, X } from '@lucide/vue'
import { content } from '../../content/landing'
import AppButton from '../ui/AppButton.vue'

const isOpen = ref(false)
const scrolled = ref(false)
const active = ref('#top')

// Solid setelah digulir; indikator mengikuti section menu terakhir yang melewati sepertiga atas layar.
// Section tanpa menu (audiens, percakapan) ikut menu sebelumnya, yaitu Cara Kerja.
function onScroll() {
  scrolled.value = window.scrollY > 8
  const line = window.innerHeight * 0.35
  let current = '#top'
  for (const section of document.querySelectorAll<HTMLElement>('main > section[id]')) {
    const href = `#${section.id}`
    const inMenu = content.nav.items.some((item) => item.href === href)
    if (inMenu && section.getBoundingClientRect().top <= line) current = href
  }
  active.value = current
}
// ref tombol menu, buat balikin fokus setelah Escape.
const menuButton = ref<HTMLButtonElement | null>(null)

function closeMenu() {
  isOpen.value = false
}

function toggleMenu() {
  isOpen.value = !isOpen.value
}

// Escape nutup menu mobile.
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isOpen.value) {
    closeMenu()
    menuButton.value?.focus()
  }
}

// pasang listener global, dilepas lagi pas unmount.
onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
})
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('scroll', onScroll)
})
</script>

<template>
  <!-- Di puncak selebar layar; setelah digulir menyusut menjadi pil mengambang. -->
  <header
    class="fixed inset-x-0 top-0 z-50 transition-[padding] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
    :class="scrolled ? 'px-3 pt-3' : 'px-0 pt-0'"
  >
    <div
      class="mx-auto border transition-[max-width,border-radius,background-color,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
      :class="[
        scrolled ? 'max-w-[1040px] rounded-[2rem] shadow-lift' : 'max-w-full rounded-none shadow-none',
        scrolled || isOpen ? 'border-border bg-surface/95 backdrop-blur-md' : 'border-transparent bg-transparent',
      ]"
    >
    <div class="mx-auto max-w-[1200px] px-4 md:px-6" :class="scrolled ? '' : 'lg:px-8'">
      <div
        class="flex items-center justify-between gap-6 transition-[height] duration-500"
        :class="scrolled ? 'h-16' : 'h-18'"
      >
        <a href="#top" class="flex items-center gap-2.5" @click="closeMenu">
          <img src="/images/logo.webp" alt="PanenBridge" width="180" height="40" class="h-10 w-auto" />
        </a>

        <!-- menu desktop. -->
        <nav class="hidden items-center gap-7 text-sm text-muted-strong lg:flex" :aria-label="content.nav.ariaLabel">
          <a
            v-for="item in content.nav.items"
            :key="item.href"
            :href="item.href"
            class="border-b-[3px] py-2 transition-colors duration-150 hover:text-primary"
            :class="active === item.href ? 'border-primary font-bold text-primary' : 'border-transparent'"
            :aria-current="active === item.href ? 'location' : undefined"
          >
            {{ item.label }}
          </a>
        </nav>

        <!-- aksi kanan: masuk + CTA. -->
        <div class="hidden items-center gap-5 lg:flex">
          <RouterLink to="/login" class="text-sm text-muted-strong transition-colors duration-150 hover:text-text">
            {{ content.nav.login }}
          </RouterLink>
          <AppButton href="#join">{{ content.nav.cta }}</AppButton>
        </div>

        <button
          ref="menuButton"
          type="button"
          class="inline-flex size-11 items-center justify-center rounded-xl text-text lg:hidden"
          :aria-expanded="isOpen"
          aria-controls="mobile-navigation"
          :aria-label="isOpen ? content.nav.menuClose : content.nav.menuOpen"
          @click="toggleMenu"
        >
          <X v-if="isOpen" class="size-5" aria-hidden="true" />
          <Menu v-else class="size-5" aria-hidden="true" />
        </button>
      </div>

      <div
        id="mobile-navigation"
        class="grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden"
        :class="isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
        :inert="!isOpen"
      >
      <div class="min-h-0 overflow-hidden">
      <div class="border-t border-border py-4">
        <nav class="flex flex-col gap-1 text-base" :aria-label="content.nav.ariaLabel">
          <a
            v-for="item in content.nav.items"
            :key="item.href"
            :href="item.href"
            class="rounded-xl px-3 py-2.5 text-center hover:bg-primary-soft/60"
            :class="active === item.href ? 'bg-primary-soft font-semibold text-primary' : 'text-text'"
            @click="closeMenu"
          >
            {{ item.label }}
          </a>
        </nav>
        <AppButton href="#join" class="mt-3 w-full" @click="closeMenu">{{ content.nav.cta }}</AppButton>
        <RouterLink to="/login" class="mt-2 flex h-11 w-full items-center justify-center text-sm text-muted-strong" @click="closeMenu">
          {{ content.nav.login }}
        </RouterLink>
      </div>
      </div>
      </div>
    </div>
    </div>
  </header>
</template>
