<script setup lang="ts">
/** Ruang chat grup dan pribadi dalam satu halaman, plus kelola anggota grup. */
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { ChevronDown, MessageCircle, UserRoundPlus, UsersRound, X } from '@lucide/vue'
import { apiFetch, ApiError } from '../../lib/http'
import { useAuthStore } from '../../stores/auth'
import AvatarInitials from '../../components/ui/AvatarInitials.vue'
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
  groupChatId?: string | null
  title?: string
  requestId: string | null
  requestTitle: string | null
  poolId: string | null
  counterpart: string
  members: ChatMember[]
  createdAt: string
}

/* State halaman. */
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const chatId = computed(() => String(route.params.id))
const messages = ref<Message[]>([])
const chat = ref<ChatDetail | null>(null)
const body = ref('')
const loading = ref(true)
const loadingChat = ref(true)
const sending = ref(false)
const addingMember = ref(false)
const startingPrivateChat = ref('')
const loadingCandidates = ref(false)
const candidates = ref<ChatMember[]>([])
const candidateError = ref('')
const error = ref('')
const messageContainer = ref<HTMLElement | null>(null)
const candidateDialog = ref<HTMLDialogElement | null>(null)
const candidateDialogOpen = ref(false)
const membersDialog = ref<HTMLDialogElement | null>(null)
const membersDialogOpen = ref(false)
let timer: number | undefined

/* Area diturunin dari URL biar satu komponen bisa dipakai semua role. */
const area = computed(() => {
  if (route.path.includes('/supplier/')) return 'supplier'
  if (route.path.includes('/provider/')) return 'provider'
  return 'buyer'
})
/* Mode chat juga dari URL, nentuin base endpoint. */
const isPrivate = computed(() => route.path.includes('/chats/private/'))
const apiBase = computed(() => (isPrivate.value ? '/private-chats' : '/group-chats'))
const listPath = computed(
  () => `/app/${area.value}/chats${isPrivate.value ? '/private' : ''}`,
)
/* Cuma buyer di grup yang terkait request yang boleh nambah anggota. */
const canManageMembers = computed(
  () =>
    !isPrivate.value &&
    area.value === 'buyer' &&
    auth.user?.role === 'buyer' &&
    Boolean(chat.value?.requestId),
)
const privateCounterpart = computed(
  () => chat.value?.members.find((member) => member.id !== auth.user?.id) ?? null,
)
const pageTitle = computed(() =>
  isPrivate.value ? 'Chat pribadi' : chat.value?.title ?? 'Chat grup',
)
/* Link ke request asal, beda path tiap role. */
const contextPath = computed(() => {
  if (!chat.value?.requestId) return ''
  if (area.value === 'supplier') return `/app/supplier/requests/${chat.value.requestId}`
  if (area.value === 'provider') return '/app/provider/requests'
  return `/app/buyer/requests/${chat.value.requestId}`
})

function roleLabel(role: string): string {
  return ROLE_LABELS[role as keyof typeof ROLE_LABELS] ?? role
}

/* Auto-scroll ke pesan terbaru setelah DOM update. */
async function scrollToLatest() {
  await nextTick()
  const element = messageContainer.value
  if (element) element.scrollTop = element.scrollHeight
}

async function loadChat() {
  try {
    const result = await apiFetch<{ data: ChatDetail }>(`${apiBase.value}/${chatId.value}`)
    chat.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Detail percakapan gagal dimuat.'
  } finally {
    loadingChat.value = false
  }
}

/* Dipanggil juga oleh polling, sekalian tandain chat sudah dibaca. */
async function loadMessages() {
  try {
    const result = await apiFetch<{ data: Message[] }>(
      `${apiBase.value}/${chatId.value}/messages`,
    )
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
    await apiFetch(`${apiBase.value}/${chatId.value}/messages`, {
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

/* Supplier yang bisa ditambahkan ke grup. */
async function loadCandidates() {
  if (!canManageMembers.value) return
  loadingCandidates.value = true
  candidateError.value = ''
  candidates.value = []
  try {
    const result = await apiFetch<{ data: ChatMember[] }>(
      `/group-chats/${chatId.value}/candidates`,
    )
    candidates.value = result.data
  } catch (caught) {
    candidateError.value =
      caught instanceof ApiError ? caught.message : 'Daftar pemasok gagal dimuat.'
  } finally {
    loadingCandidates.value = false
  }
}

/* Dialog native, showModal sudah handle focus trap. */
function openCandidateDialog() {
  if (!canManageMembers.value || candidateDialog.value?.open) return
  candidateDialog.value?.showModal()
  candidateDialogOpen.value = true
  void loadCandidates()
}

function closeCandidateDialog() {
  candidateDialog.value?.close()
  candidateDialogOpen.value = false
}

/* Klik backdrop: target-nya elemen dialog itu sendiri. */
function closeCandidateDialogOnBackdrop(event: MouseEvent) {
  if (event.target === candidateDialog.value) closeCandidateDialog()
}

function openMembersDialog() {
  if (membersDialog.value?.open) return
  membersDialog.value?.showModal()
  membersDialogOpen.value = true
}

function closeMembersDialog() {
  membersDialog.value?.close()
  membersDialogOpen.value = false
}

function closeMembersDialogOnBackdrop(event: MouseEvent) {
  if (event.target === membersDialog.value) closeMembersDialog()
}

async function addMember(candidate: ChatMember) {
  addingMember.value = true
  candidateError.value = ''
  try {
    await apiFetch(`/group-chats/${chatId.value}/members`, {
      method: 'POST',
      body: JSON.stringify({ userId: candidate.id }),
    })
    await Promise.all([loadChat(), loadCandidates()])
    closeCandidateDialog()
  } catch (caught) {
    candidateError.value =
      caught instanceof ApiError ? caught.message : 'Anggota gagal ditambahkan.'
  } finally {
    addingMember.value = false
  }
}

/* Buka atau buat chat pribadi dengan anggota grup. */
async function startPrivateChat(member: ChatMember) {
  startingPrivateChat.value = member.id
  error.value = ''
  try {
    const result = await apiFetch<{ data: { id: string } }>('/private-chats', {
      method: 'POST',
      body: JSON.stringify({ groupChatId: chatId.value, userId: member.id }),
    })
    await router.push(`/app/${area.value}/chats/private/${result.data.id}`)
  } catch (caught) {
    error.value =
      caught instanceof ApiError ? caught.message : 'Chat pribadi gagal dibuka.'
  } finally {
    startingPrivateChat.value = ''
  }
}

/* Enter kirim, Shift+Enter baris baru. */
function handleComposerKeydown(event: KeyboardEvent) {
  if (
    event.key !== 'Enter' ||
    event.shiftKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey
  ) {
    return
  }
  event.preventDefault()
  /* Jangan kirim pas IME lagi compose (keyCode 229) atau key ditahan. */
  if (event.isComposing || event.keyCode === 229 || event.repeat) return
  void sendMessage()
}

/* Reset total waktu pindah percakapan. */
async function reloadConversation() {
  chat.value = null
  messages.value = []
  error.value = ''
  candidateError.value = ''
  loading.value = true
  loadingChat.value = true
  await Promise.all([loadChat(), loadMessages()])
}

watch([chatId, isPrivate], () => void reloadConversation())

/* Belum realtime, jadi polling tiap 5 detik. */
onMounted(() => {
  void reloadConversation()
  timer = window.setInterval(() => void loadMessages(), 5000)
})
onUnmounted(() => {
  if (timer) window.clearInterval(timer)
})

useUnsavedGuard(() => Boolean(body.value.trim()))
</script>

<template>
  <section class="space-y-5">
    <PageHeader :title="pageTitle">
      <template v-if="chat" #actions>
        <div class="flex flex-wrap gap-2">
          <RouterLink :to="listPath" class="btn btn-soft">Kembali ke chat</RouterLink>
          <RouterLink v-if="!isPrivate && contextPath" :to="contextPath" class="btn btn-soft">
            Lihat permintaan
          </RouterLink>
        </div>
      </template>
    </PageHeader>
    <!-- Kartu profil lawan bicara (chat pribadi). -->
    <section
      v-if="isPrivate && privateCounterpart"
      class="card flex items-center justify-start gap-4 p-5 sm:gap-5 sm:p-6"
      aria-label="Profil lawan bicara"
    >
      <RouterLink
        :to="`/app/profile/${privateCounterpart.id}`"
        :aria-label="`Lihat profil ${privateCounterpart.name}`"
        :title="`Lihat profil ${privateCounterpart.name}`"
        class="group shrink-0 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <AvatarInitials
          :name="privateCounterpart.name"
          size="lg"
          class="transition-shadow group-hover:ring-4 group-hover:ring-primary-soft"
        />
      </RouterLink>
      <h2 class="min-w-0 break-words font-display text-lg font-bold sm:text-xl">
        {{ privateCounterpart.name }}
      </h2>
    </section>
    <!-- Bar anggota grup. -->
    <section
      v-else-if="!isPrivate && chat?.members.length"
      class="card space-y-3 p-4"
      aria-label="Anggota percakapan"
    >
      <div class="flex items-center justify-between gap-3">
        <button
          id="group-members-trigger"
          type="button"
          class="btn btn-ghost min-w-0 justify-start !h-11 !px-3"
          :aria-label="`Lihat anggota grup, ${chat.members.length} anggota`"
          aria-haspopup="dialog"
          aria-controls="group-members-dialog"
          :aria-expanded="membersDialogOpen"
          @click="openMembersDialog"
        >
          <UsersRound class="size-4 shrink-0" aria-hidden="true" />
          <span>Anggota grup</span>
          <span class="rounded-md bg-surface-muted px-2 py-0.5 text-xs tabular-nums">
            {{ chat.members.length }}
          </span>
          <ChevronDown class="size-4 shrink-0" aria-hidden="true" />
        </button>
        <button
          v-if="canManageMembers"
          id="add-group-member-trigger"
          type="button"
          class="btn btn-secondary ml-auto !h-10 !w-10 !min-h-10 !p-0"
          aria-label="Tambah anggota grup"
          title="Tambah anggota grup"
          aria-haspopup="dialog"
          aria-controls="add-group-member-dialog"
          :aria-expanded="candidateDialogOpen"
          @click="openCandidateDialog"
        >
          <UserRoundPlus class="size-4" aria-hidden="true" />
        </button>
      </div>
    </section>

    <!-- Modal daftar anggota. -->
    <dialog
      ref="membersDialog"
      id="group-members-dialog"
      class="m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-lift backdrop:bg-text/40"
      aria-labelledby="group-members-title"
      @close="membersDialogOpen = false"
      @keydown.esc.stop.prevent="closeMembersDialog"
      @click="closeMembersDialogOnBackdrop"
    >
      <div class="flex items-start gap-3 border-b border-border bg-primary-soft/40 p-5">
        <span class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface text-primary shadow-sm">
          <UsersRound class="size-5" aria-hidden="true" />
        </span>
        <div class="min-w-0 flex-1">
          <h2 id="group-members-title" class="font-display text-lg font-bold">
            Anggota grup
          </h2>
          <p class="mt-1 text-sm text-muted-strong">
            {{ chat?.members.length ?? 0 }} anggota dalam percakapan ini.
          </p>
        </div>
        <button
          type="button"
          class="btn btn-ghost !h-10 !w-10 !min-h-10 !p-0"
          aria-label="Tutup daftar anggota"
          autofocus
          @click="closeMembersDialog"
        >
          <X class="size-4" aria-hidden="true" />
        </button>
      </div>
      <ul class="max-h-[min(60dvh,28rem)] space-y-2 overflow-y-auto p-5">
        <li
          v-for="member in chat?.members ?? []"
          :key="member.id"
          class="flex items-center gap-3 rounded-xl border border-border bg-surface p-3"
        >
          <AvatarInitials :name="member.name" size="sm" />
          <div class="min-w-0 flex-1">
            <RouterLink
              :to="`/app/profile/${member.id}`"
              class="block truncate text-sm font-semibold hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {{ member.name }}
            </RouterLink>
            <p class="text-xs text-muted-strong">{{ roleLabel(member.role) }}</p>
          </div>
          <button
            v-if="member.id !== auth.user?.id"
            type="button"
            class="btn btn-ghost !h-10 !w-10 !min-h-10 !p-0"
            :aria-label="`Mulai chat pribadi dengan ${member.name}`"
            :title="`Mulai chat pribadi dengan ${member.name}`"
            :disabled="startingPrivateChat === member.id"
            :aria-busy="startingPrivateChat === member.id"
            @click="startPrivateChat(member)"
          >
            <MessageCircle class="size-4" aria-hidden="true" />
          </button>
        </li>
      </ul>
      <div class="flex justify-end border-t border-border bg-bg/40 px-5 py-3">
        <button type="button" class="btn btn-secondary" @click="closeMembersDialog">
          Selesai
        </button>
      </div>
    </dialog>

    <!-- Modal tambah anggota. -->
    <dialog
      ref="candidateDialog"
      id="add-group-member-dialog"
      class="m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-lift backdrop:bg-text/40"
      aria-labelledby="add-group-member-title"
      @close="candidateDialogOpen = false"
      @keydown.esc.stop.prevent="closeCandidateDialog"
      @click="closeCandidateDialogOnBackdrop"
    >
      <div class="flex items-start gap-3 border-b border-border bg-primary-soft/40 p-5">
        <span class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface text-primary shadow-sm">
          <UserRoundPlus class="size-5" aria-hidden="true" />
        </span>
        <div class="min-w-0 flex-1">
          <h2 id="add-group-member-title" class="font-display text-lg font-bold">
            Tambah anggota grup
          </h2>
          <p class="mt-1 text-sm text-muted-strong">
            Pilih pemasok yang sudah mengajukan penawaran aktif pada permintaan ini.
          </p>
        </div>
        <button
          type="button"
          class="btn btn-ghost !h-10 !w-10 !min-h-10 !p-0"
          aria-label="Tutup dialog tambah anggota"
          autofocus
          @click="closeCandidateDialog"
        >
          <X class="size-4" aria-hidden="true" />
        </button>
      </div>
      <div class="max-h-[min(60dvh,28rem)] space-y-3 overflow-y-auto p-5">
        <p class="text-sm text-muted-strong">
          Anggota baru dapat membaca riwayat percakapan grup sebelumnya.
        </p>
        <p v-if="candidateError" class="text-sm text-danger" role="alert">{{ candidateError }}</p>
        <p v-if="loadingCandidates" class="py-5 text-center text-sm text-muted-strong" role="status">
          Memuat pemasok yang bisa ditambahkan...
        </p>
        <ul v-else-if="candidates.length" class="space-y-2">
          <li
            v-for="candidate in candidates"
            :key="candidate.id"
            class="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 transition-colors hover:border-primary-soft hover:bg-primary-soft/20"
          >
            <AvatarInitials :name="candidate.name" size="sm" />
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-semibold">{{ candidate.name }}</p>
              <p class="text-xs text-muted-strong">{{ roleLabel(candidate.role) }}</p>
            </div>
            <button
              type="button"
              class="btn btn-primary !min-h-10 !px-3 text-sm"
              :disabled="addingMember"
              @click="addMember(candidate)"
            >
              {{ addingMember ? 'Menambahkan...' : 'Tambahkan' }}
            </button>
          </li>
        </ul>
        <p v-else-if="!candidateError" class="rounded-xl border border-dashed border-border-strong bg-bg/50 px-4 py-6 text-center text-sm text-muted-strong">
          Belum ada pemasok lain dengan penawaran aktif untuk ditambahkan.
        </p>
      </div>
      <div class="flex justify-end border-t border-border bg-bg/40 px-5 py-3">
        <button type="button" class="btn btn-secondary" @click="closeCandidateDialog">
          Selesai
        </button>
      </div>
    </dialog>

    <p
      v-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
      role="alert"
    >
      {{ error }}
    </p>

    <!-- Thread pesan dan composer. -->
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
              : 'border-border bg-surface-muted'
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
            @keydown="handleComposerKeydown"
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
