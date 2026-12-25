<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { LogOut, Menu, PlusCircle, Sprout, X } from '@lucide/vue'
import {
  NAV_GROUPS_BY_ROLE,
  PRIMARY_ACTION_BY_ROLE,
  ROLE_WORKSPACE_LABEL,
} from '../app/navigation'
import { ROLE_LABELS } from '../../shared/roles'
import DemoTag from '../components/ui/DemoTag.vue'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const menuOpen = ref(false)

const groups = computed(() => (auth.role ? NAV_GROUPS_BY_ROLE[auth.role] : []))
const roleLabel = computed(() => (auth.role ? ROLE_LABELS[auth.role] : ''))
const workspaceLabel = computed(() =>
  auth.role ? ROLE_WORKSPACE_LABEL[auth.role] : '',
)
const primaryAction = computed(() =>
  auth.role ? PRIMARY_ACTION_BY_ROLE[auth.role] : undefined,
)
const initials = computed(() => {
  const name = auth.user?.name ?? ''
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
})
const activeItem = computed(() => {
  const flat = groups.value.flatMap((group) => group.items)
  return flat.find((item) => isActive(item.to, item.exact)) ?? null
})

function isActive(to: string, exact?: boolean): boolean {
  if (exact) return route.path === to
  return route.path === to || route.path.startsWith(`${to}/`)
}

function isPrimaryActive(to: string): boolean {
  return route.path === to
}

async function logout() {
  await auth.logout()
  await router.push('/')
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') menuOpen.value = false
}

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
  },
)

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="min-h-screen bg-bg">
    <a class="skip-link" href="#main">Lewati ke konten</a>

    <header
      class="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-surface px-4 lg:hidden"
    >
      <RouterLink :to="auth.homePath" class="flex items-center gap-2">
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
          <RouterLink :to="auth.homePath" class="flex items-center gap-2.5">
            <span class="flex size-9 items-center justify-center rounded-md bg-primary-soft text-primary">
              <Sprout class="size-5" aria-hidden="true" />
            </span>
            <span class="font-display text-lg font-bold">PanenBridge</span>
          </RouterLink>
          <div class="mt-3 flex flex-wrap items-center gap-2">
            <span class="rounded-md bg-surface-muted px-2 py-1 text-xs font-semibold text-muted-strong">
              {{ workspaceLabel }}
            </span>
            <DemoTag label="Demo data" />
          </div>
        </div>

        <nav class="flex-1 overflow-y-auto px-3 py-4" aria-label="Navigasi dashboard">
          <RouterLink
            v-if="primaryAction"
            :to="primaryAction.to"
            class="mb-4 flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover"
            :class="isPrimaryActive(primaryAction.to) ? 'ring-2 ring-primary/30 ring-offset-2' : ''"
          >
            <PlusCircle class="size-4" aria-hidden="true" />
            {{ primaryAction.label }}
          </RouterLink>

          <div v-for="group in groups" :key="group.id" class="mb-4 last:mb-0">
            <p class="px-3 pb-1.5 text-xs font-semibold text-muted">{{ group.label }}</p>
            <ul class="space-y-0.5">
              <li v-for="item in group.items" :key="item.to">
                <RouterLink
                  :to="item.to"
                  :aria-current="isActive(item.to, item.exact) ? 'page' : undefined"
                  class="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150"
                  :class="
                    isActive(item.to, item.exact)
                      ? 'bg-primary-soft text-primary'
                      : 'text-muted-strong hover:bg-bg hover:text-text'
                  "
                >
                  <component :is="item.icon" class="size-4 shrink-0" aria-hidden="true" />
                  <span class="min-w-0 truncate">{{ item.label }}</span>
                </RouterLink>
              </li>
            </ul>
          </div>
        </nav>

        <div class="border-t border-border p-4">
          <div class="flex items-center gap-3">
            <span
              class="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary"
              aria-hidden="true"
            >
              {{ initials }}
            </span>
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold">{{ auth.user?.name }}</p>
              <p class="truncate text-xs text-muted-strong">{{ roleLabel }}</p>
            </div>
          </div>
          <button
            type="button"
            class="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-border text-sm font-medium text-text transition-colors hover:bg-bg"
            @click="logout"
          >
            <LogOut class="size-4" aria-hidden="true" />
            Keluar
          </button>
        </div>
      </aside>

      <div class="min-w-0 flex-1">
        <div
          class="sticky top-0 z-30 hidden h-14 items-center justify-between border-b border-border bg-surface/95 px-6 backdrop-blur lg:flex"
        >
          <div class="flex min-w-0 items-center gap-2 text-sm text-muted-strong">
            <span>{{ roleLabel }}</span>
            <span aria-hidden="true" class="text-border-strong">/</span>
            <span class="truncate font-semibold text-text">
              {{ activeItem?.label ?? route.meta.title ?? 'Dashboard' }}
            </span>
          </div>
          <div class="flex items-center gap-3">
            <span
              v-if="primaryAction"
              class="hidden text-xs text-muted-strong xl:inline"
            >
              Alur terpadu: permintaan, layanan, dan transaksi dalam satu tempat.
            </span>
            <span class="text-sm font-medium text-text">{{ auth.user?.name }}</span>
          </div>
        </div>

        <main id="main" class="p-4 md:p-6 lg:p-8" tabindex="-1">
          <div class="mx-auto w-full max-w-6xl">
            <RouterView />
          </div>
        </main>
      </div>
    </div>

    <div v-if="menuOpen" class="fixed inset-0 z-50 lg:hidden">
      <div class="absolute inset-0 bg-text/40" aria-hidden="true" @click="menuOpen = false" />
      <aside
        id="app-sidebar"
        role="dialog"
        aria-modal="true"
        aria-label="Navigasi dashboard"
        class="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overscroll-contain bg-surface shadow-lift"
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
          <RouterLink
            v-if="primaryAction"
            :to="primaryAction.to"
            class="mb-4 flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-semibold text-on-primary"
            @click="menuOpen = false"
          >
            <PlusCircle class="size-4" aria-hidden="true" />
            {{ primaryAction.label }}
          </RouterLink>

          <div v-for="group in groups" :key="group.id" class="mb-4 last:mb-0">
            <p class="px-3 pb-1.5 text-xs font-semibold text-muted">{{ group.label }}</p>
            <ul class="space-y-0.5">
              <li v-for="item in group.items" :key="item.to">
                <RouterLink
                  :to="item.to"
                  :aria-current="isActive(item.to, item.exact) ? 'page' : undefined"
                  class="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium"
                  :class="
                    isActive(item.to, item.exact)
                      ? 'bg-primary-soft text-primary'
                      : 'text-muted-strong hover:bg-bg'
                  "
                  @click="menuOpen = false"
                >
                  <component :is="item.icon" class="size-4 shrink-0" aria-hidden="true" />
                  {{ item.label }}
                </RouterLink>
              </li>
            </ul>
          </div>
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
