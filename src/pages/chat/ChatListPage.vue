<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { formatDateTime } from '../../lib/format'
import { apiFetch, ApiError } from '../../lib/http'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import LoadingState from '../../components/ui/LoadingState.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import { unreadByChat } from '../../lib/navBadges'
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
const auth = useAuthStore()
const unread = computed(() => (auth.user ? unreadByChat(auth.user.id, chats.value) : {}))
const error = ref('')
const area = computed(() => {
  if (route.path.includes('/provider/')) return '/app/provider'
  if (route.path.includes('/supplier/')) return '/app/supplier'
  return '/app/buyer'
})
const isPrivate = computed(() => route.path.includes('/chats/private'))
const listPath = computed(() => `${area.value}/chats${isPrivate.value ? '/private' : ''}`)
const groupPath = computed(() => `${area.value}/chats`)
const privatePath = computed(() => `${area.value}/chats/private`)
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
watch(isPrivate, load)
</script>

<template>
  <section class="space-y-4">
    <PageHeader :title="isPrivate ? 'Chat pribadi' : 'Chat grup'" />

    <nav class="flex flex-wrap gap-2" aria-label="Jenis chat">
      <RouterLink
        :to="groupPath"
        class="btn"
        :class="!isPrivate ? 'btn-primary' : 'btn-secondary'"
        :aria-current="!isPrivate ? 'page' : undefined"
      >
        Chat grup
      </RouterLink>
      <RouterLink
        :to="privatePath"
        class="btn"
        :class="isPrivate ? 'btn-primary' : 'btn-secondary'"
        :aria-current="isPrivate ? 'page' : undefined"
      >
        Chat pribadi
      </RouterLink>
    </nav>

    <LoadingState v-if="loading" />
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
    <ul v-else class="card divide-y divide-border">
      <li v-for="chat in chats" :key="chat.id">
        <RouterLink
          :to="`${listPath}/${chat.id}`"
          class="block border-l-4 p-4"
          :class="unread[chat.id] ? 'border-primary bg-primary-soft/50 hover:bg-primary-soft' : 'border-transparent hover:bg-bg'"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="truncate font-display text-base font-bold">
                {{ isPrivate ? chat.counterpart : chat.title }}
              </h2>
              <p class="truncate text-sm text-muted-strong">
                {{ isPrivate ? '' : chat.counterpart }}
              </p>
            </div>
            <time class="shrink-0 text-xs text-muted">{{ formatDateTime(chat.lastMessageAt) }}</time>
          </div>
          <div class="flex items-center justify-between gap-3">
            <p class="min-w-0 truncate text-sm" :class="unread[chat.id] ? 'font-semibold text-text' : 'text-muted-strong'">
              {{ chat.lastMessage || 'Belum ada pesan' }}
            </p>
            <span
              v-if="unread[chat.id]"
              class="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md bg-primary px-1.5 text-xs font-semibold text-white tabular-nums"
            >
              {{ unread[chat.id] }}
              <span class="sr-only">pesan baru</span>
            </span>
          </div>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>
