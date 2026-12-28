<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import { useAuthStore } from '../../stores/auth'
import PageHeader from '../../components/ui/PageHeader.vue'
import { ROLE_LABELS } from '../../../shared/roles'
import { markChatSeen } from '../../lib/navBadges'
import { useUnsavedGuard } from '../../lib/unsaved'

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

const area = computed(() => {
  if (route.path.includes('/supplier/')) return 'supplier'
  if (route.path.includes('/provider/')) return 'provider'
  return 'buyer'
})
const contextPath = computed(() => {
  if (!chat.value) return ''
  if (area.value === 'supplier') return `/app/supplier/requests/${chat.value.requestId}`
  if (area.value === 'provider') return '/app/provider/requests'
  return `/app/buyer/requests/${chat.value.requestId}`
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
    const last = messages.value.at(-1)
    if (last && auth.user) markChatSeen(auth.user.id, chatId.value, last.createdAt)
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

useUnsavedGuard(() => Boolean(body.value.trim()))
</script>

<template>
  <section class="space-y-5">
    <PageHeader :title="chat?.title || 'Percakapan'">
      <template v-if="chat" #actions>
        <RouterLink :to="contextPath" class="btn btn-soft">
          Lihat permintaan
        </RouterLink>
      </template>
    </PageHeader>
    <p v-if="chat?.members.length" class="text-sm text-muted">
      {{ chat.members.map((member) => `${member.name} (${roleLabel(member.role)})`).join(', ') }}
    </p>

    <p
      v-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
      role="alert"
    >
      {{ error }}
    </p>

    <div class="overflow-hidden rounded-xl border border-border bg-surface">
      <div
        ref="messageContainer"
        class="max-h-[520px] min-h-64 space-y-3 overflow-y-auto bg-bg/40 p-4"
        aria-live="polite"
        aria-label="Daftar pesan"
      >
        <p v-if="loading || loadingChat" class="text-sm text-muted-strong">Memuat pesan...</p>
        <p v-else-if="messages.length === 0" class="text-sm text-muted-strong">Belum ada pesan.</p>
        <div
          v-for="message in messages"
          :key="message.id"
          class="max-w-[82%] rounded-lg border p-3"
          :class="
            message.senderId === auth.user?.id
              ? 'ml-auto border-primary-soft bg-primary-soft'
              : 'border-border bg-surface'
          "
        >
          <p class="text-xs font-semibold">{{ message.senderName }}</p>
          <p class="mt-1 whitespace-pre-wrap text-sm">{{ message.body }}</p>
          <time class="mt-2 block text-right text-[11px] text-muted-strong">
            {{ new Date(message.createdAt).toLocaleString('id-ID') }}
          </time>
        </div>
      </div>
      <form class="border-t border-border p-3" @submit.prevent="sendMessage">
        <label for="chat-message" class="sr-only">Tulis pesan</label>
        <div class="flex gap-2">
          <textarea
            id="chat-message"
            v-model="body"
            maxlength="2000"
            rows="2"
            class="min-h-11 flex-1 resize-none rounded-md border border-border bg-surface px-3 py-2 text-sm"
            placeholder="Tulis pesan"
            @keydown.enter.exact.prevent="sendMessage"
          />
          <button
            type="submit"
            :disabled="sending || !body.trim()"
            class="btn btn-primary !h-11 self-end"
          >
            {{ sending ? 'Mengirim...' : 'Kirim' }}
          </button>
        </div>
      </form>
    </div>
  </section>
</template>
