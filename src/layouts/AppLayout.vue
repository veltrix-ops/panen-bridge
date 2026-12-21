<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { LogOut, Menu, Sprout, X } from '@lucide/vue'
import { NAV_BY_ROLE } from '../app/navigation'
import { ROLE_LABELS } from '../../shared/roles'
import DemoTag from '../components/ui/DemoTag.vue'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const menuOpen = ref(false)

const items = computed(() => (auth.role ? NAV_BY_ROLE[auth.role] : []))
const roleLabel = computed(() => (auth.role ? ROLE_LABELS[auth.role] : ''))

function isActive(to: string, exact?: boolean): boolean {
  if (exact) return route.path === to
  return route.path === to || route.path.startsWith(`${to}/`)
}

async function logout() {
  await auth.logout()
  await router.push('/')
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') menuOpen.value = false
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="min-h-screen bg-bg">
    <header
      class="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-surface px-4 lg:hidden"
    >
      <RouterLink to="/" class="flex items-center gap-2">
        <span class="flex size-8 items-center justify-center rounded-md bg-primary-soft text-primary">
          <Sprout class="size-4" aria-hidden="true" />
        </span>
        <span class="font-display text-base font-bold">PanenBridge</span>
      </RouterLink>
      <button
        type="button"
        class="inline-flex size-10 items-center justify-center rounded-md border border-border"
        :aria-expanded="menuOpen"
        aria-controls="app-sidebar"
        aria-label="Buka navigasi dashboard"
        @click="menuOpen = true"
      >
        <Menu class="size-5" aria-hidden="true" />
      </button>
    </header>

    <div class="flex w-full">
      <aside
        class="sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-r border-border bg-surface lg:flex"
      >
        <div class="border-b border-border px-5 py-4">
          <RouterLink to="/" class="flex items-center gap-2.5">
            <span class="flex size-9 items-center justify-center rounded-md bg-primary-soft text-primary">
              <Sprout class="size-5" aria-hidden="true" />
            </span>
            <span class="font-display text-lg font-bold">PanenBridge</span>
          </RouterLink>
          <div class="mt-3"><DemoTag label="Demo data" /></div>
        </div>

        <nav class="flex-1 overflow-y-auto px-3 py-4" aria-label="Navigasi dashboard">
          <p class="px-3 pb-2 text-xs font-semibold tracking-wide text-muted-strong uppercase">
            {{ roleLabel }}
          </p>
          <ul class="space-y-1">
            <li v-for="item in items" :key="item.to">
              <RouterLink
                :to="item.to"
                class="block rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150"
                :class="
                  isActive(item.to, item.exact)
                    ? 'bg-primary-soft text-primary'
                    : 'text-muted-strong hover:bg-bg hover:text-text'
                "
              >
                {{ item.label }}
              </RouterLink>
            </li>
          </ul>
        </nav>

        <div class="border-t border-border p-4">
          <p class="text-sm font-semibold">{{ auth.user?.name }}</p>
          <p class="text-xs text-muted-strong">{{ auth.user?.email }}</p>
          <button
            type="button"
            class="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-border text-sm font-medium text-text hover:bg-bg"
            @click="logout"
          >
            <LogOut class="size-4" aria-hidden="true" />
            Keluar
          </button>
        </div>
      </aside>

      <div class="min-w-0 flex-1">
        <div
          class="hidden h-14 items-center justify-between border-b border-border bg-surface px-6 lg:flex"
        >
          <p class="text-sm text-muted-strong">
            Area aplikasi · <span class="font-semibold text-text">{{ roleLabel }}</span>
          </p>
          <p class="text-sm font-medium text-text">{{ auth.user?.name }}</p>
        </div>

        <main id="main" class="p-4 md:p-6 lg:p-8">
          <div class="mx-auto w-full max-w-5xl">
            <RouterView />
          </div>
        </main>
      </div>
    </div>

    <div v-if="menuOpen" class="fixed inset-0 z-50 lg:hidden">
      <div class="absolute inset-0 bg-text/40" aria-hidden="true" @click="menuOpen = false" />
      <aside
        id="app-sidebar"
        class="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-surface shadow-lift"
      >
        <div class="flex items-center justify-between border-b border-border px-4 py-3">
          <span class="font-display text-base font-bold">Navigasi</span>
          <button
            type="button"
            class="inline-flex size-9 items-center justify-center rounded-md border border-border"
            aria-label="Tutup navigasi"
            @click="menuOpen = false"
          >
            <X class="size-4" aria-hidden="true" />
          </button>
        </div>

        <nav class="flex-1 overflow-y-auto px-3 py-4" aria-label="Navigasi dashboard mobile">
          <ul class="space-y-1">
            <li v-for="item in items" :key="item.to">
              <RouterLink
                :to="item.to"
                class="block rounded-md px-3 py-2.5 text-sm font-medium"
                :class="
                  isActive(item.to, item.exact)
                    ? 'bg-primary-soft text-primary'
                    : 'text-muted-strong hover:bg-bg'
                "
                @click="menuOpen = false"
              >
                {{ item.label }}
              </RouterLink>
            </li>
          </ul>
        </nav>

        <div class="border-t border-border p-4">
          <p class="text-sm font-semibold">{{ auth.user?.name }}</p>
          <p class="text-xs text-muted-strong">{{ roleLabel }}</p>
          <button
            type="button"
            class="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-border text-sm font-medium"
            @click="logout"
          >
            <LogOut class="size-4" aria-hidden="true" />
            Keluar
          </button>
        </div>
      </aside>
    </div>
  </div>
</template>
