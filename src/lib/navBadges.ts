/** State badge navigasi: chat belum dibaca dan rating yang masih pending. */
import { ref } from 'vue'
import type { PendingReviewDto } from '../../shared/dto'
import { apiFetch } from './http'

interface ChatSummary {
  id: string
  incomingAt: string[]
}

/** Waktu pesan terakhir yang sudah dilihat per chat, hanya di browser ini. */
const storageKey = (userId: string) => `pb-chat-seen-${userId}`

/** baca "terakhir dilihat" dari localStorage, aman kalau diblokir atau rusak */
function readSeen(userId: string): Record<string, string> {
  try {
    return JSON.parse(window.localStorage.getItem(storageKey(userId)) ?? '{}') as Record<string, string>
  } catch {
    return {}
  }
}

/** ref global, dipakai langsung oleh komponen navigasi */
export const unreadChats = ref(0)
export const unreadGroupChats = ref(0)
export const unreadPrivateChats = ref(0)
export const pendingReviews = ref(0)
let groupChats: ChatSummary[] = []
let privateChats: ChatSummary[] = []
let viewer = ''

/** pesan dari orang lain yang lebih baru dari waktu terakhir dilihat */
const newMessages = (chat: ChatSummary, seen: Record<string, string>) =>
  chat.incomingAt.filter((at) => at > (seen[chat.id] ?? '')).length

/** Jumlah pesan baru per chat, untuk menandai percakapan pada daftar chat. */
export function unreadByChat(userId: string, list: ChatSummary[]): Record<string, number> {
  const seen = readSeen(userId)
  return Object.fromEntries(list.map((chat) => [chat.id, newMessages(chat, seen)]))
}

/** hitung ulang total badge chat */
function count() {
  const seen = readSeen(viewer)
  const sum = (list: ChatSummary[]) => list.reduce((total, chat) => total + newMessages(chat, seen), 0)
  unreadGroupChats.value = sum(groupChats)
  unreadPrivateChats.value = sum(privateChats)
  unreadChats.value = unreadGroupChats.value + unreadPrivateChats.value
}

/** tandai chat sudah dibaca lalu refresh badge */
export function markChatSeen(userId: string, chatId: string, at: string) {
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify({ ...readSeen(userId), [chatId]: at }))
  } catch {
    // Penyimpanan diblokir: lencana akan muncul lagi setelah halaman dimuat ulang.
  }
  if (userId === viewer) count()
}

/** allSettled: satu endpoint gagal, badge lain tetap jalan */
export async function refreshNavBadges(userId: string) {
  viewer = userId
  const [groupResult, privateResult, reviewResult] = await Promise.allSettled([
    apiFetch<{ data: ChatSummary[] }>('/group-chats'),
    apiFetch<{ data: ChatSummary[] }>('/private-chats'),
    apiFetch<{ data: PendingReviewDto[] }>('/reviews/pending'),
  ])
  groupChats = groupResult.status === 'fulfilled' ? groupResult.value.data : []
  privateChats = privateResult.status === 'fulfilled' ? privateResult.value.data : []
  pendingReviews.value = reviewResult.status === 'fulfilled' ? reviewResult.value.data.length : 0
  count()
}
