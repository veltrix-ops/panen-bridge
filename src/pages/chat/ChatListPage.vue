<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import EmptyState from '../../components/ui/EmptyState.vue'
import DemoTag from '../../components/ui/DemoTag.vue'

interface ChatItem {
  id: string
  title: string
  requestId: string
  requestTitle: string
  poolId: string | null
  counterpart: string
  lastMessage: string | null
  lastMessageAt: string
}

const route = useRoute()
const chats = ref<ChatItem[]>([])
const loading = ref(true)
const error = ref('')
const base = route.path.includes('/buyer/') ? '/app/buyer/chats' : '/app/supplier/chats'

onMounted(async () => {
  try {
    const result = await apiFetch<{ data: ChatItem[] }>('/group-chats')
    chats.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Chat gagal dimuat.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="space-y-5">
    <header class="flex items-start justify-between gap-4">
      <div>
        <p class="text-sm font-semibold text-primary">Komunikasi transaksi</p>
        <h1 class="mt-1 font-display text-2xl font-bold">Chat</h1>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <p v-if="loading" class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong">Memuat chat...</p>
    <p v-else-if="error" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
    <EmptyState v-else-if="chats.length === 0" title="Belum ada chat" description="Chat dapat dibuat Buyer setelah ada penawaran Supplier." />

    <div v-else class="space-y-3">
      <RouterLink
        v-for="chat in chats"
        :key="chat.id"
        :to="`${base}/${chat.id}`"
        class="block rounded-lg border border-border bg-surface p-4 transition-colors hover:border-primary"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 class="font-display text-base font-bold">{{ chat.title }}</h2>
            <p class="mt-1 text-sm text-muted-strong">{{ chat.counterpart }}</p>
          </div>
          <time class="shrink-0 text-xs text-muted-strong">{{ new Date(chat.lastMessageAt).toLocaleString('id-ID') }}</time>
        </div>
        <p class="mt-3 line-clamp-2 text-sm">{{ chat.lastMessage || 'Belum ada pesan.' }}</p>
        <p class="mt-2 text-xs text-primary">Request: {{ chat.requestTitle }}</p>
      </RouterLink>
    </div>
  </section>
</template>
