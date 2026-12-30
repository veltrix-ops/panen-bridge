// Logic daftar kerja Mitra Layanan: gabung service request dan penugasan jadi satu list.
import type { ProviderAssignmentDto, ServiceRequestSummaryDto } from '../../shared/dto'
import { statusMeta, type StatusMeta } from '../../shared/status'
import { apiFetch } from './http'

/** Posisi pekerjaan dari kacamata Mitra. */
export type WorkStage = 'action' | 'waiting' | 'booked' | 'closed'

/** Satu baris pekerjaan yang siap dirender di UI. */
export interface WorkItem {
  key: string
  to: string
  stage: WorkStage
  meta: StatusMeta
  title: string
  serviceType: string
  buyer: string
  quantity: number
  unit: string
  schedule: string | null
  deadline: string
  price: number | null
  currency: string
}

// Status RFQ yang dianggap sudah tutup.
const CLOSED_REQUEST = ['closed', 'cancelled']

/** Satu status per pekerjaan: tahap paling jauh yang sudah dicapai Mitra Layanan. */
function stageOf(row: ServiceRequestSummaryDto): { stage: WorkStage; meta: StatusMeta } {
  if (row.booking) return { stage: 'booked', meta: statusMeta('booking', row.booking.status) }
  if (row.assignmentStatus === 'rejected') return { stage: 'closed', meta: { label: 'Anda tolak', tone: 'neutral' } }
  if (
    row.status === 'cancelled' ||
    row.status === 'declined' ||
    row.assignmentStatus === 'cancelled' ||
    CLOSED_REQUEST.includes(row.requestStatus)
  ) {
    return { stage: 'closed', meta: { label: 'Ditutup', tone: 'neutral' } }
  }
  if (row.myQuotation && row.myQuotation.status !== 'rejected') {
    return { stage: 'waiting', meta: { label: 'Menunggu pembeli', tone: 'neutral' } }
  }
  return { stage: 'action', meta: { label: 'Perlu penawaran', tone: 'warning' } }
}

/** Gabungan permintaan layanan dan penugasan yang belum punya permintaan, tanpa baris kembar. */
export function buildWorkItems(
  requests: ServiceRequestSummaryDto[],
  assignments: ProviderAssignmentDto[],
): WorkItem[] {
  const items: WorkItem[] = requests.map((row) => ({
    key: row.id,
    to: `/app/provider/requests/${row.id}`,
    ...stageOf(row),
    title: row.requestTitle,
    serviceType: row.serviceType,
    buyer: row.buyerCompanyName,
    quantity: row.targetQuantity,
    unit: row.unit,
    schedule: row.requiredSchedule,
    deadline: row.deadline,
    price: row.myQuotation?.price ?? null,
    currency: row.myQuotation?.currency ?? 'IDR',
  }))
    // Penugasan aktif yang belum punya service request ikut ditambahkan.
  for (const row of assignments) {
    if (row.status !== 'assigned' && row.status !== 'accepted') continue
    if (requests.some((item) => item.requestId === row.requestId && item.serviceType === row.serviceType)) continue
    const pending = row.status === 'assigned'
    items.push({
      key: `assignment-${row.id}`,
      to: `/app/provider/assignments/${row.id}`,
      stage: pending ? 'action' : 'waiting',
      meta: pending ? { label: 'Perlu keputusan', tone: 'warning' } : { label: 'Menunggu pembeli', tone: 'neutral' },
      title: row.title,
      serviceType: row.serviceType,
      buyer: '',
      quantity: row.targetQuantity,
      unit: row.unit,
      schedule: null,
      deadline: row.deadline,
      price: null,
      currency: 'IDR',
    })
  }
  return items
}

/** Fetch dua endpoint paralel lalu gabungkan. */
export async function fetchWorkItems(): Promise<WorkItem[]> {
  const [requests, assignments] = await Promise.all([
    apiFetch<{ data: ServiceRequestSummaryDto[] }>('/service-requests'),
    apiFetch<{ data: ProviderAssignmentDto[] }>('/providers/assignments'),
  ])
  return buildWorkItems(requests.data, assignments.data)
}
