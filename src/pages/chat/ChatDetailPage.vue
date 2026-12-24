<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import { useAuthStore } from '../../stores/auth'
import DemoTag from '../../components/ui/DemoTag.vue'
import { ROLE_LABELS } from '../../../shared/roles'

interface Message {
  id: string
  senderId: string
  senderName: string
  body: string
  createdAt: string
}

interface ChatMember {
  id: string
  name: string
  role: string
}

interface ChatDetail {
  id: string
  title: string
  requestId: string
  requestTitle: string
  poolId: string | null
  counterpart: string
  members: ChatMember[]
  createdAt: string
}

const route = useRoute()
const auth = useAuthStore()
const chatId = computed(() => String(route.params.id))
const messages = ref<Message[]>([])
const chat = ref<ChatDetail | null>(null)
const body = ref('')
const loading = ref(true)
const loadingChat = ref(true)
const sending = ref(false)
const error = ref('')
const messageContainer = ref<HTMLElement | null>(null)
let timer: number | undefined

const isSupplierArea = computed(() => route.path.includes('/supplier/'))
const chatListPath = computed(() => (isSupplierArea.value ? '/app/supplier/chats' : '/app/buyer/chats'))
const requestPath = computed(() => {
  if (!chat.value) return ''
  return isSupplierArea.value
    ? `/app/supplier/requests/${chat.value.requestId}`
    : `/app/buyer/requests/${chat.value.requestId}`
})

function roleLabel(role: string): string {
  return ROLE_LABELS[role as keyof typeof ROLE_LABELS] ?? role
}

async function scrollToLatest() {
  await nextTick()
  const element = messageContainer.value
  if (element) element.scrollTop = element.scrollHeight
}

async function loadChat() {
  try {
    const result = await apiFetch<{ data: ChatDetail }>(`/group-chats/${chatId.value}`)
    chat.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Detail percakapan gagal dimuat.'
  } finally {
    loadingChat.value = false
  }
}

async function loadMessages() {
  try {
    const result = await apiFetch<{ data: Message[] }>(`/group-chats/${chatId.value}/messages`)
    messages.value = result.data
    error.value = ''
    await scrollToLatest()
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Percakapan gagal dimuat.'
  } finally {
    loading.value = false
  }
}

async function sendMessage() {
  if (!body.value.trim() || sending.value) return
  sending.value = true
  try {
    await apiFetch(`/group-chats/${chatId.value}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body: body.value }),
    })
    body.value = ''
    await loadMessages()
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Pesan gagal dikirim.'
  } finally {
    sending.value = false
  }
}

onMounted(() => {
  void loadChat()
  void loadMessages()
  timer = window.setInterval(() => void loadMessages(), 5000)
})
onUnmounted(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p class="text-sm font-semibold text-primary">Percakapan transaksi</p>
        <h1 class="mt-1 font-display text-2xl font-bold">{{ chat?.title || 'Group Chat' }}</h1>
        <p v-if="chat" class="mt-2 text-sm text-muted-strong">
          Request:
          <RouterLink :to="requestPath" class="font-semibold text-primary hover:underline">{{ chat.requestTitle }}</RouterLink>
        </p>
        <p v-if="chat" class="mt-1 text-sm text-muted-strong">Lawan bicara: {{ chat.counterpart }}</p>
        <div v-if="chat?.members.length" class="mt-2 flex flex-wrap gap-2">
          <span
            v-for="member in chat.members"
            :key="member.id"
            class="rounded-full border border-border bg-surface px-2.5 py-1 text-xs text-muted-strong"
          >
            {{ member.name }} ({{ roleLabel(member.role) }})
          </span>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <RouterLink :to="chatListPath" class="text-sm font-semibold text-primary hover:underline">Semua chat</RouterLink>
        <DemoTag label="Demo data" />
      </div>
    </header>

    <p v-if="error" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
    <div class="rounded-lg border border-border bg-surface">
      <div ref="messageContainer" class="max-h-[520px] min-h-64 space-y-3 overflow-y-auto p-4">
        <p v-if="loading || loadingChat" class="text-sm text-muted-strong">Memuat pesan...</p>
        <p v-else-if="messages.length === 0" class="text-sm text-muted-strong">Belum ada pesan.</p>
        <div
          v-for="message in messages"
          :key="message.id"
          class="max-w-[82%] rounded-lg border p-3"
          :class="message.senderId === auth.user?.id ? 'ml-auto border-primary-soft bg-primary-soft' : 'border-border bg-bg'"
        >
          <p class="text-xs font-semibold">{{ message.senderName }}</p>
          <p class="mt-1 whitespace-pre-wrap text-sm">{{ message.body }}</p>
          <time class="mt-2 block text-right text-[11px] text-muted-strong">{{ new Date(message.createdAt).toLocaleString('id-ID') }}</time>
        </div>
      </div>
      <form class="border-t border-border p-3" @submit.prevent="sendMessage">
        <div class="flex gap-2">
          <textarea
            v-model="body"
            maxlength="2000"
            rows="2"
            class="min-h-11 flex-1 resize-none rounded-md border border-border px-3 py-2 text-sm"
            placeholder="Tulis pesan... (Enter untuk kirim, Shift+Enter untuk baris baru)"
            @keydown.enter.exact.prevent="sendMessage"
          />
          <button type="submit" :disabled="sending || !body.trim()" class="h-11 self-end rounded-md bg-primary px-4 text-sm font-semibold text-on-primary disabled:opacity-50">
            {{ sending ? 'Mengirim...' : 'Kirim' }}
          </button>
        </div>
        <p class="mt-1 text-right text-[11px] text-muted-strong">{{ body.length }}/2000</p>
      </form>
    </div>
  </section>
</template>
