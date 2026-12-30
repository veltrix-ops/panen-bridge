<script setup lang="ts">
/* Layout dashboard setelah login: topbar, sidebar per role, breadcrumb, dan logout. */
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { ChevronDown, ChevronLeft, LogOut, Menu, X } from '@lucide/vue'
import { NAV_GROUPS_BY_ROLE, type AppNavItem } from '../app/navigation'
import { buildBreadcrumbs } from '../app/breadcrumbs'
import BrandLogo from '../components/ui/BrandLogo.vue'
import AvatarInitials from '../components/ui/AvatarInitials.vue'
import NotificationBell from '../components/ui/NotificationBell.vue'
import DemoHint from '../components/ui/DemoHint.vue'
import ConfirmDialog from '../components/ui/ConfirmDialog.vue'
import { useAuthStore } from '../stores/auth'
import { pendingReviews, refreshNavBadges, unreadChats } from '../lib/navBadges'
import { confirmDiscard, forgetUnsaved, hasUnsaved } from '../lib/unsaved'
import GuideButton from '../components/guide/GuideButton.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const menuOpen = ref(false)
const logoutConfirm = ref(false)
/** Pilihan buka/tutup manual; tanpa pilihan, induk terbuka bila anaknya aktif. */
const toggled = ref<Record<string, boolean>>({})

/** Admin tidak punya notifikasi dan panduan. */
const hasHelp = computed(() => Boolean(auth.role) && auth.role !== 'admin')
const groups = computed(() => (auth.role ? NAV_GROUPS_BY_ROLE[auth.role] : []))
/* halaman fokus (route meta) tampil tanpa sidebar */
const focusPage = computed(() => Boolean(route.meta.focus))
const crumbs = computed(() =>
  auth.role ? buildBreadcrumbs(auth.role, route.path, String(route.meta.title ?? 'Detail')) : [],
)

/* exact dipakai biar menu induk tidak ikut nyala di halaman anak */
function isActive(to: string, exact?: boolean): boolean {
  if (exact) return route.path === to
  return route.path === to || route.path.startsWith(`${to}/`)
}

/* pilihan manual menang, default terbuka kalau anaknya aktif */
const isOpen = (item: AppNavItem) =>
  toggled.value[item.label] ?? Boolean(item.children?.some((child) => route.path === child.to))

function toggle(item: AppNavItem) {
  toggled.value = { ...toggled.value, [item.label]: !isOpen(item) }
}

function goBack() {
  // Riwayat browser dipakai bila ada; jika tidak, naik satu tingkat di breadcrumb.
  if (typeof router.options.history.state.back === 'string') router.back()
  else void router.push(crumbs.value.at(-2)?.to ?? auth.homePath)
}

/* cek isian belum disimpan dulu sebelum logout */
async function logout() {
  logoutConfirm.value = false
  if (hasUnsaved() && !(await confirmDiscard())) return
  forgetUnsaved()
  await auth.logout()
  await router.push('/')
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') menuOpen.value = false
}

/* angka notifikasi di menu chat dan riwayat */
function badge(to: string): number {
  if (to.endsWith('/chats')) return unreadChats.value
  if (to.endsWith('/history')) return pendingReviews.value
  return 0
}

/* refresh badge tiap pindah halaman */
watch(
  () => route.fullPath,
  () => {
    if (auth.user) void refreshNavBadges(auth.user.id)
  },
  { immediate: true },
)

/* drawer mobile otomatis tutup setelah navigasi */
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

    <!-- topbar sticky -->
    <header class="sticky top-0 z-50 flex h-14 items-center gap-3 border-b border-border bg-surface px-4 lg:px-5">
      <button
        v-if="!focusPage"
        type="button"
        class="rounded-md p-1 hover:bg-surface-muted lg:hidden"
        :aria-expanded="menuOpen"
        aria-controls="app-sidebar"
        :aria-label="menuOpen ? 'Tutup navigasi' : 'Buka navigasi dashboard'"
        @click="menuOpen = !menuOpen"
      >
        <component :is="menuOpen ? X : Menu" class="size-5" aria-hidden="true" />
      </button>
      <RouterLink :to="auth.homePath" class="flex items-center">
        <BrandLogo :role="auth.role" />
      </RouterLink>
      <div class="ml-auto flex items-center gap-1">
        <NotificationBell v-if="hasHelp" />
        <GuideButton v-if="hasHelp" />
        <DemoHint />
      </div>
    </header>

    <div class="lg:flex">
    <!-- backdrop drawer di mobile -->
    <div
      v-if="!focusPage && menuOpen"
      class="fixed inset-x-0 bottom-0 top-14 z-30 bg-text/40 lg:hidden"
      aria-hidden="true"
      @click="menuOpen = false"
    />

    <!-- sidebar: drawer di mobile, sticky di desktop -->
    <aside
      v-if="!focusPage"
      id="app-sidebar"
      class="fixed bottom-0 left-0 top-14 z-40 w-72 shrink-0 flex-col border-r border-border bg-surface lg:sticky lg:flex lg:h-[calc(100dvh-3.5rem)]"
      :class="menuOpen ? 'flex' : 'hidden'"
    >
      <nav class="flex-1 overflow-y-auto px-3 py-3" aria-label="Navigasi dashboard">
        <div v-for="group in groups" :key="group.id" class="mb-4 last:mb-0">
          <p v-if="group.label" class="px-3 pb-1 text-xs font-semibold text-muted">{{ group.label }}</p>
          <ul class="space-y-1">
            <li v-for="item in group.items" :key="item.label">
              <!-- menu dengan submenu -->
              <template v-if="item.children">
                <button
                  type="button"
                  class="flex h-10 w-full items-center gap-2.5 rounded-md px-3 text-sm font-medium text-muted-strong hover:bg-bg hover:text-text"
                  :aria-expanded="isOpen(item)"
                  @click="toggle(item)"
                >
                  <component :is="item.icon" class="size-4 shrink-0" aria-hidden="true" />
                  {{ item.label }}
                  <ChevronDown
                    class="ml-auto size-4 transition-transform"
                    :class="isOpen(item) ? 'rotate-180' : ''"
                    aria-hidden="true"
                  />
                </button>
                <!-- garis konektor ala tree digambar pakai before/after -->
                <ul v-if="isOpen(item)" class="ml-5 mt-1">
                  <li
                    v-for="child in item.children"
                    :key="child.to"
                    class="relative pl-3 before:absolute before:left-0 before:top-0 before:h-1/2 before:w-2 before:border-b before:border-l before:border-border-strong after:absolute after:bottom-0 after:left-0 after:top-1/2 after:border-l after:border-border-strong last:after:hidden"
                  >
                    <RouterLink
                      :to="child.to"
                      :aria-current="route.path === child.to ? 'page' : undefined"
                      class="flex h-9 items-center rounded-md px-3 text-sm font-medium"
                      :class="
                        route.path === child.to
                          ? 'bg-primary-soft text-primary'
                          : 'text-muted-strong hover:bg-bg hover:text-text'
                      "
                    >
                      {{ child.label }}
                    </RouterLink>
                  </li>
                </ul>
              </template>
              <!-- menu biasa + badge -->
              <RouterLink
                v-else
                :to="item.to"
                :aria-current="isActive(item.to, item.exact) ? 'page' : undefined"
                class="flex h-10 items-center gap-2.5 rounded-md px-3 text-sm font-medium"
                :class="
                  isActive(item.to, item.exact)
                    ? 'bg-primary-soft text-primary'
                    : 'text-muted-strong hover:bg-bg hover:text-text'
                "
              >
                <component :is="item.icon" class="size-4 shrink-0" aria-hidden="true" />
                {{ item.label }}
                <span
                  v-if="badge(item.to)"
                  class="ml-auto flex h-5 min-w-5 items-center justify-center rounded-md bg-primary px-1.5 text-xs font-semibold text-white tabular-nums"
                >
                  {{ badge(item.to) }}
                  <span class="sr-only">{{ item.to.endsWith('/chats') ? 'chat baru' : 'ulasan perlu ditinjau' }}</span>
                </span>
              </RouterLink>
            </li>
          </ul>
        </div>
      </nav>

      <!-- info akun dan tombol keluar di bawah sidebar -->
      <div class="space-y-3 border-t border-border p-4">
        <div class="flex min-w-0 items-center gap-3">
          <AvatarInitials :name="auth.user?.name ?? ''" />
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold" :title="auth.user?.name">{{ auth.user?.name }}</p>
            <p class="truncate text-xs text-muted" :title="auth.user?.email">{{ auth.user?.email }}</p>
          </div>
        </div>
        <button type="button" class="btn btn-danger !h-11 w-full" @click="logoutConfirm = true">
          <LogOut class="size-4" aria-hidden="true" />
          Keluar
        </button>
      </div>
    </aside>

    <div class="min-w-0 flex-1">

      <!-- area konten utama -->
      <main id="main" class="pt-4 px-4 pb-10 md:px-6 lg:px-8" tabindex="-1">
        <div class="mx-auto w-full max-w-5xl space-y-4">
          <div class="space-y-2">
            <nav v-if="crumbs.length > 1" aria-label="Breadcrumb">
              <ol class="flex flex-wrap items-center gap-1.5 text-sm text-muted">
                <li v-for="(crumb, index) in crumbs" :key="crumb.label" class="flex items-center gap-1.5">
                  <span v-if="index > 0" aria-hidden="true">/</span>
                  <RouterLink
                    :to="crumb.to"
                    class="hover:text-primary hover:underline"
                    :class="index === crumbs.length - 1 ? 'font-semibold text-text' : ''"
                  >
                    {{ crumb.label }}
                  </RouterLink>
                </li>
              </ol>
            </nav>
            <!-- tombol kembali khusus halaman fokus -->
            <button v-if="focusPage" type="button" class="btn btn-ghost -ml-3.5 !px-2" @click="goBack">
              <ChevronLeft class="size-4" aria-hidden="true" />
              Kembali
            </button>
          </div>
          <RouterView />
        </div>
      </main>
    </div>
    </div>

    <!-- konfirmasi logout -->
    <ConfirmDialog
      :open="logoutConfirm"
      title="Keluar dari akun?"
      message="Sesi Anda akan diakhiri dan Anda kembali ke beranda. Masuk lagi untuk membuka dasbor."
      confirm-label="Keluar"
      danger
      @confirm="logout"
      @cancel="logoutConfirm = false"
    />
  </div>
</template>
