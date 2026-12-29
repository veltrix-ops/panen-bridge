import { ref } from 'vue'
import type { PendingReviewDto } from '../../shared/dto'
import { apiFetch } from './http'

interface ChatSummary {
  id: string
  incomingAt: string[]
}

/** Waktu pesan terakhir yang sudah dilihat per chat, hanya di browser ini. */
const storageKey = (userId: string) => `pb-chat-seen-${userId}`

function readSeen(userId: string): Record<string, string> {
  try {
    return JSON.parse(window.localStorage.getItem(storageKey(userId)) ?? '{}') as Record<string, string>
  } catch {
    return {}
  }
}

export const unreadChats = ref(0)
export const pendingReviews = ref(0)
let chats: ChatSummary[] = []
let viewer = ''

const newMessages = (chat: ChatSummary, seen: Record<string, string>) =>
  chat.incomingAt.filter((at) => at > (seen[chat.id] ?? '')).length

/** Jumlah pesan baru per chat, untuk menandai percakapan pada daftar chat. */
export function unreadByChat(userId: string, list: ChatSummary[]): Record<string, number> {
  const seen = readSeen(userId)
  return Object.fromEntries(list.map((chat) => [chat.id, newMessages(chat, seen)]))
}

function count() {
  const seen = readSeen(viewer)
  unreadChats.value = chats.reduce((total, chat) => total + newMessages(chat, seen), 0)
}

export function markChatSeen(userId: string, chatId: string, at: string) {
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify({ ...readSeen(userId), [chatId]: at }))
  } catch {
    // Penyimpanan diblokir: lencana akan muncul lagi setelah halaman dimuat ulang.
  }
  if (userId === viewer) count()
}

export async function refreshNavBadges(userId: string) {
  viewer = userId
  const [groupResult, privateResult, reviewResult] = await Promise.allSettled([
    apiFetch<{ data: ChatSummary[] }>('/group-chats'),
    apiFetch<{ data: ChatSummary[] }>('/private-chats'),
    apiFetch<{ data: PendingReviewDto[] }>('/reviews/pending'),
  ])
  chats = [
    ...(groupResult.status === 'fulfilled' ? groupResult.value.data : []),
    ...(privateResult.status === 'fulfilled' ? privateResult.value.data : []),
  ]
  pendingReviews.value = reviewResult.status === 'fulfilled' ? reviewResult.value.data.length : 0
  count()
}
