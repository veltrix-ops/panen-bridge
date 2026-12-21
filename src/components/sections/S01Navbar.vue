<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Menu, Sprout, X } from '@lucide/vue'
import { content } from '../../content/landing'
import AppButton from '../ui/AppButton.vue'
import AppContainer from '../ui/AppContainer.vue'

const isOpen = ref(false)
const menuButton = ref<HTMLButtonElement | null>(null)

function closeMenu() {
  isOpen.value = false
}

function toggleMenu() {
  isOpen.value = !isOpen.value
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isOpen.value) {
    closeMenu()
    menuButton.value?.focus()
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <header class="sticky top-0 z-50 border-b border-border bg-surface/95 backdrop-blur">
    <AppContainer>
      <div class="flex h-16 items-center justify-between gap-4">
        <a href="#top" class="flex items-center gap-2.5" @click="closeMenu">
          <span
            class="flex size-9 items-center justify-center rounded-md bg-primary-soft text-primary"
          >
            <Sprout class="size-5" aria-hidden="true" />
          </span>
          <span class="font-display text-lg font-bold tracking-tight text-text">
            {{ content.brand.name }}
          </span>
        </a>

        <nav
          class="hidden items-center gap-7 text-sm font-medium lg:flex"
          :aria-label="content.nav.ariaLabel"
        >
          <a
            v-for="item in content.nav.items"
            :key="item.href"
            :href="item.href"
            class="text-muted-strong transition-colors duration-150 hover:text-primary"
          >
            {{ item.label }}
          </a>
        </nav>

        <div class="hidden items-center gap-4 lg:flex">
          <RouterLink
            to="/login"
            class="text-sm font-medium text-muted-strong transition-colors duration-150 hover:text-primary"
          >
            {{ content.nav.login }}
          </RouterLink>
          <AppButton href="#join">{{ content.nav.cta }}</AppButton>
        </div>

        <button
          ref="menuButton"
          type="button"
          class="inline-flex size-11 items-center justify-center rounded-md border border-border text-text lg:hidden"
          :aria-expanded="isOpen"
          aria-controls="mobile-navigation"
          :aria-label="isOpen ? content.nav.menuClose : content.nav.menuOpen"
          @click="toggleMenu"
        >
          <X v-if="isOpen" class="size-5" aria-hidden="true" />
          <Menu v-else class="size-5" aria-hidden="true" />
        </button>
      </div>

      <div v-if="isOpen" id="mobile-navigation" class="border-t border-border py-4 lg:hidden">
        <nav
          class="flex flex-col gap-1 text-base font-medium"
          :aria-label="content.nav.ariaLabel"
        >
          <a
            v-for="item in content.nav.items"
            :key="item.href"
            :href="item.href"
            class="rounded-md px-2 py-2.5 text-text hover:bg-primary-soft/60"
            @click="closeMenu"
          >
            {{ item.label }}
          </a>
        </nav>
        <AppButton href="#join" class="mt-3 w-full" @click="closeMenu">
          {{ content.nav.cta }}
        </AppButton>
        <RouterLink
          to="/login"
          class="mt-2 flex h-11 w-full items-center justify-center rounded-md border border-border text-sm font-medium text-text"
          @click="closeMenu"
        >
          {{ content.nav.login }}
        </RouterLink>
      </div>
    </AppContainer>
  </header>
</template>
