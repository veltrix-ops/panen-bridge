<script setup lang="ts">
import { Sprout } from '@lucide/vue'
import { content } from '../../content/landing'
import AppContainer from '../ui/AppContainer.vue'

const footer = content.footer
</script>

<template>
  <footer id="contact" class="bg-primary-hover py-12 text-on-primary">
    <AppContainer>
      <div class="grid gap-10 md:grid-cols-3">
        <div>
          <div class="flex items-center gap-2.5">
            <span class="flex size-9 items-center justify-center rounded-md bg-on-primary/10">
              <Sprout class="size-5" aria-hidden="true" />
            </span>
            <span class="font-display text-lg font-bold">{{ content.brand.name }}</span>
          </div>
          <p class="mt-4 max-w-xs text-sm text-on-primary/70">{{ content.brand.tagline }}</p>
          <p class="mt-4 text-xs text-on-primary/60">{{ footer.statusNote }}</p>
        </div>

        <nav :aria-label="footer.navLabel">
          <p class="text-xs font-semibold tracking-wide text-on-primary/60 uppercase">Navigasi</p>
          <ul class="mt-3 space-y-2 text-sm">
            <li v-for="item in content.nav.items" :key="item.href">
              <a :href="item.href" class="text-on-primary/80 hover:text-on-primary">
                {{ item.label }}
              </a>
            </li>
            <li>
              <a href="#join" class="text-on-primary/80 hover:text-on-primary">
                {{ content.nav.cta }}
              </a>
            </li>
          </ul>
        </nav>

        <div>
          <p class="text-xs font-semibold tracking-wide text-on-primary/60 uppercase">
            {{ footer.contactTitle }}
          </p>
          <p class="mt-3 max-w-xs text-sm text-on-primary/80">{{ footer.contactBody }}</p>
        </div>
      </div>

      <div class="mt-10 border-t border-on-primary/15 pt-6">
        <p class="text-xs text-on-primary/60">{{ footer.copyright }}</p>
      </div>
    </AppContainer>
  </footer>
</template>
