/** Notifikasi lonceng di sisi client untuk buyer, supplier, dan provider. */
import { computed, ref } from 'vue'
import type { PendingReviewDto, ServiceBookingSummaryDto } from '../../shared/dto'
import { apiFetch } from './http'
import { formatDate, formatNumber } from './format'
import type { MyContribution } from './contribution'
import { fetchWorkItems, type WorkItem } from './providerWork'
import { useAuthStore } from '../stores/auth'
import { isOpenRequest, needsDecision, type BuyerRequestItem } from './requestCard'

export interface AppNotification {
  id: string
  title: string
  body: string
  to: string
}

// status booking yang dianggap masih jalan
const RUNNING = ['scheduled', 'in_progress', 'report_submitted', 'accepted_by_client']
const STORAGE_KEY = 'pb-read-notifications'

/** Diturunkan dari data yang ada; belum ada tabel notifikasi di server. */
export function buildBuyerNotifications(
  requests: BuyerRequestItem[],
  bookings: ServiceBookingSummaryDto[],
  reviews: PendingReviewDto[],
): AppNotification[] {
  const list: AppNotification[] = []
  for (const row of requests) {
    for (const change of row.offerChanges ?? []) {
      const difference = change.pendingQuantity - change.initialQuantity
      list.push({
        id: `change-${change.offerId}-${change.pendingQuantity}`,
        title: difference
          ? `${change.supplierName} ${difference > 0 ? 'menambah' : 'mengurangi'} ${formatNumber(Math.abs(difference))} kg`
          : `${change.supplierName} mengubah kontribusi`,
        body: `Awal ${formatNumber(change.initialQuantity)} kg, diajukan ${formatNumber(change.pendingQuantity)} kg. ${row.title}`,
        to: `/app/buyer/requests/${row.id}?tab=offers`,
      })
    }
  }
  // cukup satu keputusan tertunda, biar lonceng nggak kebanjiran
  const decision = requests.find(needsDecision)
  if (decision) {
    const offers = decision.pendingOfferCount
    list.push({
      id: `decision-${decision.id}-${offers}-${decision.pendingQuotationCount}`,
      title: offers
        ? `${offers} penawaran menunggu keputusan`
        : `${decision.pendingQuotationCount} harga layanan menunggu keputusan`,
      body: decision.title,
      to: `/app/buyer/requests/${decision.id}?tab=${offers ? 'offers' : 'services'}`,
    })
  }
  if (reviews.length) {
    list.push({
      id: `reviews-${reviews.length}`,
      title: `${reviews.length} riwayat perlu diulas`,
      body: reviews[0]!.title,
      to: '/app/buyer/history/reviews',
    })
  }
  const booking = bookings.find((row) => RUNNING.includes(row.status))
  if (booking) {
    list.push({
      id: `booking-${booking.id}-${booking.status}`,
      title: `Booking ${booking.serviceType} berjalan`,
      body: `${booking.providerName}, ${formatDate(booking.schedule)}`,
      to: `/app/buyer/bookings/${booking.id}`,
    })
  }
  // Pengingat deadline mengisi sisa tempat sampai tiga notifikasi.
  const nearest = requests.filter(isOpenRequest).sort((a, b) => a.deadline.localeCompare(b.deadline))[0]
  if (nearest && list.length < 3) {
    list.push({
      id: `deadline-${nearest.id}-${nearest.deadline}`,
      title: `Deadline ${formatDate(nearest.deadline)}`,
      body: nearest.title,
      to: `/app/buyer/requests/${nearest.id}`,
    })
  }
  return list
}

// supplier: komitmen, hasil perubahan, penolakan, review, lalu peluang terdekat
export function buildSupplierNotifications(
  offers: MyContribution[],
  requests: { id: string; title: string; deadline: string }[],
  reviews: PendingReviewDto[],
): AppNotification[] {
  const list: AppNotification[] = []
  for (const offer of offers) {
    const to = `/app/supplier/contributions/${offer.id}`
    if (offer.status === 'accepted') {
      list.push({ id: `commit-${offer.id}`, title: 'Konfirmasi komitmen Anda', body: offer.title, to })
    }
    if (offer.changeDecision) {
      list.push({
        id: `change-${offer.id}-${offer.changeDecision}-${offer.offeredQuantity}`,
        title: `Perubahan ${offer.changeDecision === 'accepted' ? 'diterima' : 'ditolak'} buyer`,
        body: offer.title,
        to,
      })
    }
    if (offer.status === 'rejected') {
      list.push({ id: `rejected-${offer.id}`, title: 'Kontribusi ditolak', body: offer.title, to })
    }
  }
  if (reviews.length) {
    list.push({
      id: `reviews-${reviews.length}`,
      title: `${reviews.length} riwayat perlu diulas`,
      body: reviews[0]!.title,
      to: '/app/supplier/history',
    })
  }
  // cuma tawarkan permintaan yang belum pernah dia offer
  const offered = new Set(offers.map((offer) => offer.requestId))
  const open = requests
    .filter((row) => !offered.has(row.id))
    .sort((a, b) => a.deadline.localeCompare(b.deadline))[0]
  if (open && list.length < 3) {
    list.push({
      id: `deadline-${open.id}-${open.deadline}`,
      title: `Permintaan ditutup ${formatDate(open.deadline)}`,
      body: open.title,
      to: `/app/supplier/requests/${open.id}`,
    })
  }
  return list
}

// provider: tugas yang butuh aksi plus status booking
export function buildProviderNotifications(
  work: WorkItem[],
  bookings: ServiceBookingSummaryDto[],
): AppNotification[] {
  const list: AppNotification[] = work
    .filter((item) => item.stage === 'action')
    .map((item) => ({ id: `work-${item.key}`, title: `${item.meta.label}: ${item.serviceType}`, body: item.title, to: item.to }))
  for (const row of bookings) {
    const to = `/app/provider/bookings/${row.id}`
    if (row.status === 'in_progress') {
      list.push({ id: `report-${row.id}`, title: 'Laporan pekerjaan belum dikirim', body: row.requestTitle, to })
    } else if (row.status === 'scheduled') {
      list.push({ id: `booking-${row.id}`, title: `Booking dijadwalkan ${formatDate(row.schedule)}`, body: row.requestTitle, to })
    }
  }
  return list
}

// null = belum pernah disimpan (kunjungan pertama); try/catch karena storage bisa diblokir
function readStored(): string[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as string[]) : null
  } catch {
    return null
  }
}

// state di level module, jadi dibagi semua komponen yang pakai composable ini
const items = ref<AppNotification[]>([])
const readIds = ref<string[] | null>(readStored())

/** Kunjungan pertama: booking dan pengingat deadline dianggap sudah dibaca karena hanya informasi. */
const isRead = (id: string) => (readIds.value ? readIds.value.includes(id) : /^(booking|deadline)-/.test(id))

// simpan hanya id yang masih ada, plus yang baru dibaca
function markRead(ids: string[]) {
  const known = items.value.map((item) => item.id).filter(isRead)
  readIds.value = [...new Set([...(readIds.value ?? []), ...known, ...ids])]
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(readIds.value))
  } catch {
    // Penyimpanan diblokir: status baca hanya bertahan selama halaman terbuka.
  }
}

// fetch sesuai role lalu susun ulang notifikasinya
async function refresh() {
  try {
    if (useAuthStore().role === 'service_provider') {
      const [work, bookings] = await Promise.all([
        fetchWorkItems(),
        apiFetch<{ data: ServiceBookingSummaryDto[] }>('/bookings'),
      ])
      items.value = buildProviderNotifications(work, bookings.data)
      return
    }
    if (useAuthStore().role === 'supplier') {
      const [offers, requests, reviews] = await Promise.all([
        apiFetch<{ data: MyContribution[] }>('/offers/my'),
        apiFetch<{ data: { id: string; title: string; deadline: string }[] }>('/pools/requests'),
        apiFetch<{ data: PendingReviewDto[] }>('/reviews/pending'),
      ])
      items.value = buildSupplierNotifications(offers.data, requests.data, reviews.data)
      return
    }
    const [requests, bookings, reviews] = await Promise.all([
      apiFetch<{ data: BuyerRequestItem[] }>('/buyer/requests'),
      apiFetch<{ data: ServiceBookingSummaryDto[] }>('/bookings'),
      apiFetch<{ data: PendingReviewDto[] }>('/reviews/pending'),
    ])
    items.value = buildBuyerNotifications(requests.data, bookings.data, reviews.data)
  } catch {
    // Lonceng bukan fitur utama; daftar lama dipertahankan bila gagal.
  }
}

// composable yang dipakai UI
export function useNotifications() {
  return {
    items,
    unread: computed(() => items.value.filter((item) => !isRead(item.id)).length),
    isRead,
    markRead,
    refresh,
  }
}
