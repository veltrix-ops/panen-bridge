<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import { useAuthStore } from '../../stores/auth'
import DemoTag from '../../components/ui/DemoTag.vue'

interface Message {
  id: string
  senderId: string
  senderName: string
  body: string
  createdAt: string
}

const route = useRoute()
const auth = useAuthStore()
const chatId = computed(() => String(route.params.id))
const messages = ref<Message[]>([])
const body = ref('')
const loading = ref(true)
const sending = ref(false)
const error = ref('')
let timer: number | undefined

async function loadMessages() {
  try {
    const result = await apiFetch<{ data: Message[] }>(`/group-chats/${chatId.value}/messages`)
    messages.value = result.data
    error.value = ''
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Percakapan gagal dimuat.'
  } finally {
    loading.value = false
  }
}

async function sendMessage() {
  if (!body.value.trim()) return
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
  void loadMessages()
  timer = window.setInterval(() => void loadMessages(), 5000)
})
onUnmounted(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<template>
  <section class="space-y-5">
    <header class="flex items-start justify-between gap-4">
      <div>
        <p class="text-sm font-semibold text-primary">Percakapan transaksi</p>
        <h1 class="mt-1 font-display text-2xl font-bold">Group Chat</h1>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <p v-if="error" class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger">{{ error }}</p>
    <div class="rounded-lg border border-border bg-surface">
      <div class="max-h-[520px] min-h-64 space-y-3 overflow-y-auto p-4">
        <p v-if="loading" class="text-sm text-muted-strong">Memuat pesan...</p>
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
      <form class="flex gap-2 border-t border-border p-3" @submit.prevent="sendMessage">
        <textarea
          v-model="body"
          maxlength="2000"
          rows="2"
          class="min-h-11 flex-1 resize-none rounded-md border border-border px-3 py-2 text-sm"
          placeholder="Tulis pesan..."
        />
        <button type="submit" :disabled="sending || !body.trim()" class="h-11 self-end rounded-md bg-primary px-4 text-sm font-semibold text-on-primary disabled:opacity-50">
          {{ sending ? 'Mengirim...' : 'Kirim' }}
        </button>
      </form>
    </div>
  </section>
</template>
