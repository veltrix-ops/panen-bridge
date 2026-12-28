<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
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
  title: string
  requestId: string
  requestTitle: string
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
const base = computed(() => {
  if (route.path.includes('/provider/')) return '/app/provider/chats'
  if (route.path.includes('/supplier/')) return '/app/supplier/chats'
  return '/app/buyer/chats'
})
async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: ChatItem[] }>('/group-chats')
    chats.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Chat gagal dimuat.'
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>

<template>
  <section class="space-y-4">
    <PageHeader title="Chat" />

    <LoadingState v-if="loading" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <EmptyState
      v-else-if="chats.length === 0"
      title="Belum ada chat"
      description="Chat dibuat pembeli dari halaman permintaan."
    />
    <ul v-else class="card divide-y divide-border">
      <li v-for="chat in chats" :key="chat.id">
        <RouterLink
          :to="`${base}/${chat.id}`"
          class="block border-l-4 p-4"
          :class="unread[chat.id] ? 'border-primary bg-primary-soft/50 hover:bg-primary-soft' : 'border-transparent hover:bg-bg'"
        >
          <div class="flex items-start justify-between gap-3">
            <h2 class="min-w-0 truncate font-display text-base font-bold">{{ chat.title }}</h2>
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
