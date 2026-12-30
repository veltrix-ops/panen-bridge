<script setup lang="ts">
/** Daftar chat grup/pribadi dengan badge pesan belum dibaca. */
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { formatDate } from '../../lib/format'
import { apiFetch, ApiError } from '../../lib/http'
import AvatarInitials from '../../components/ui/AvatarInitials.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import ListSkeleton from '../../components/skeleton/ListSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'
import { unreadByChat, unreadGroupChats, unreadPrivateChats } from '../../lib/navBadges'
import { useAuthStore } from '../../stores/auth'

interface ChatItem {
  id: string
  title?: string
  requestId?: string | null
  poolId: string | null
  counterpart: string
  lastMessage: string | null
  lastMessageAt: string
  incomingAt: string[]
}

const route = useRoute()
const chats = ref<ChatItem[]>([])
const loading = ref(true)
const skeleton = useSkeleton(loading)
const auth = useAuthStore()
const unread = computed(() => (auth.user ? unreadByChat(auth.user.id, chats.value) : {}))
const error = ref('')
/* Prefix path sesuai role dari URL. */
const area = computed(() => {
  if (route.path.includes('/provider/')) return '/app/provider'
  if (route.path.includes('/supplier/')) return '/app/supplier'
  return '/app/buyer'
})
const isPrivate = computed(() => route.path.includes('/chats/private'))
const listPath = computed(() => `${area.value}/chats${isPrivate.value ? '/private' : ''}`)
const groupPath = computed(() => `${area.value}/chats`)
const privatePath = computed(() => `${area.value}/chats/private`)
const GROUP_ICON =
  'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z'
const USER_ICON = 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'
const tabs = computed(() => [
  { to: groupPath.value, label: 'Chat grup', icon: GROUP_ICON, active: !isPrivate.value, count: unreadGroupChats.value },
  { to: privatePath.value, label: 'Chat pribadi', icon: USER_ICON, active: isPrivate.value, count: unreadPrivateChats.value },
])
/* Hari ini tampil jam saja, selain itu tanggal. */
function chatTime(value: string): string {
  const date = new Date(value)
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    : formatDate(value)
}
/* Endpoint ikut tab aktif. */
async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: ChatItem[] }>(
      isPrivate.value ? '/private-chats' : '/group-chats',
    )
    chats.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Chat gagal dimuat.'
  } finally {
    loading.value = false
  }
}
onMounted(load)
/* Tab grup dan pribadi share komponen, jadi reload manual. */
watch(isPrivate, load)
</script>

<template>
  <section class="space-y-4">
    <PageHeader :title="isPrivate ? 'Chat pribadi' : 'Chat grup'" />

    <!-- Tab jenis chat. -->
    <nav class="flex gap-1 shadow-[inset_0_-1px_0_var(--color-border)]" aria-label="Jenis chat">
      <RouterLink
        v-for="tab in tabs"
        :key="tab.to"
        :to="tab.to"
        class="inline-flex min-h-11 flex-1 items-center justify-center gap-2 border-b-2 px-4 text-sm font-semibold transition-colors sm:flex-none"
        :class="
          tab.active
            ? 'border-primary text-primary'
            : 'border-transparent text-muted-strong hover:border-border-strong hover:text-text'
        "
        :aria-current="tab.active ? 'page' : undefined"
      >
        <!-- Ikon solid; Lucide hanya punya versi outline. -->
        <svg class="size-5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path :d="tab.icon" />
        </svg>
        {{ tab.label }}
        <span
          v-if="tab.count"
          class="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-white tabular-nums"
        >
          {{ tab.count }}
          <span class="sr-only">pesan baru</span>
        </span>
      </RouterLink>
    </nav>

    <ListSkeleton v-if="skeleton" variant="chats" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <EmptyState
      v-else-if="chats.length === 0"
      :title="isPrivate ? 'Belum ada chat pribadi' : 'Belum ada chat grup'"
      :description="
        isPrivate
          ? 'Buka profil pengguna lain untuk memulai chat pribadi.'
          : 'Buat grup bersama dari profil pengguna lain, atau gunakan grup yang terkait permintaan.'
      "
    />
    <!-- List percakapan: avatar, nama + waktu, pesan terakhir + jumlah belum dibaca. -->
    <ul v-else class="card divide-y divide-border overflow-hidden">
      <li v-for="chat in chats" :key="chat.id">
        <RouterLink :to="`${listPath}/${chat.id}`" class="flex items-center gap-3 px-4 py-3 hover:bg-bg">
          <AvatarInitials v-if="isPrivate" :name="chat.counterpart" />
          <span v-else class="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
            <svg class="size-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path :d="GROUP_ICON" />
            </svg>
          </span>
          <div class="min-w-0 flex-1">
            <div class="flex items-baseline justify-between gap-3">
              <h2 class="truncate font-display text-base font-bold">
                {{ isPrivate ? chat.counterpart : chat.title }}
              </h2>
              <time
                class="shrink-0 text-xs"
                :class="unread[chat.id] ? 'font-semibold text-primary' : 'text-muted'"
                :datetime="chat.lastMessageAt"
              >
                {{ chatTime(chat.lastMessageAt) }}
              </time>
            </div>
            <div class="flex h-6 items-center justify-between gap-3">
              <p class="min-w-0 truncate text-sm" :class="unread[chat.id] ? 'font-semibold text-text' : 'text-muted-strong'">
                {{ chat.lastMessage || 'Belum ada pesan' }}
              </p>
              <span
                v-if="unread[chat.id]"
                class="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-white tabular-nums"
              >
                {{ unread[chat.id] }}
                <span class="sr-only">pesan baru</span>
              </span>
            </div>
          </div>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>
