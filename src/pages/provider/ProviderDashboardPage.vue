<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, CalendarCheck2, ClipboardList, FileText, Wrench } from '@lucide/vue'
import type {
  ProviderAssignmentDto,
  ServiceBookingSummaryDto,
  ServiceRequestSummaryDto,
} from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney } from '../../lib/format'
import { useAuthStore } from '../../stores/auth'
import AppAlert from '../../components/ui/AppAlert.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import SectionCard from '../../components/ui/SectionCard.vue'
import StatTile from '../../components/ui/StatTile.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

interface UnifiedItem {
  id: string
  serviceRequest: ServiceRequestSummaryDto
  assignment: ProviderAssignmentDto | null
}

const auth = useAuthStore()
const assignments = ref<ProviderAssignmentDto[]>([])
const serviceRequests = ref<ServiceRequestSummaryDto[]>([])
const bookings = ref<ServiceBookingSummaryDto[]>([])
const loading = ref(true)
const error = ref('')

const quotableRequests = computed(() =>
  serviceRequests.value.filter(
    (row) =>
      row.assignmentStatus === 'accepted' &&
      (row.status === 'requested' || row.status === 'quoted') &&
      (!row.myQuotation || row.myQuotation.status === 'rejected'),
  ),
)
const activeBookings = computed(() =>
  bookings.value.filter((row) =>
    ['scheduled', 'in_progress', 'report_submitted', 'accepted_by_client'].includes(row.status),
  ),
)
const bookingsNeedingReport = computed(() =>
  bookings.value.filter((row) => ['scheduled', 'in_progress'].includes(row.status)),
)
const activeAssignments = computed(() =>
  assignments.value.filter((row) => row.status === 'assigned' || row.status === 'accepted'),
)
const pendingDecisionAssignments = computed(() =>
  assignments.value.filter((assignment) => {
    if (assignment.status !== 'assigned') return false
    const serviceRequest = serviceRequests.value.find(
      (row) =>
        row.requestId === assignment.requestId &&
        row.serviceType === assignment.serviceType,
    )
    if (!serviceRequest) return true
    return (
      ['requested', 'quoted'].includes(serviceRequest.status) &&
      (!serviceRequest.myQuotation || serviceRequest.myQuotation.status === 'rejected')
    )
  }),
)
const unified = computed<UnifiedItem[]>(() => {
  const items: UnifiedItem[] = serviceRequests.value.map((serviceRequest) => ({
    id: serviceRequest.id,
    serviceRequest,
    assignment:
      assignments.value.find(
        (assignment) =>
          assignment.requestId === serviceRequest.requestId &&
          assignment.serviceType === serviceRequest.serviceType,
      ) ?? null,
  }))
  for (const assignment of assignments.value) {
    const linked = serviceRequests.value.some(
      (request) =>
        request.requestId === assignment.requestId &&
        request.serviceType === assignment.serviceType,
    )
    if (linked) continue
    items.push({
      id: `assignment-${assignment.id}`,
      serviceRequest: {
        id: '',
        panenPoolId: assignment.poolId ?? '',
        buyerProfileId: '',
        buyerCompanyName: 'Buyer',
        serviceType: assignment.serviceType,
        location: assignment.destination,
        requiredSchedule: null,
        scope: null,
        status: 'requested',
        createdAt: assignment.createdAt,
        poolStatus: assignment.poolStatus ?? '',
        requestId: assignment.requestId,
        requestTitle: assignment.title,
        commodity: assignment.commodity,
        targetQuantity: assignment.targetQuantity,
        unit: assignment.unit,
        destination: assignment.destination,
        deadline: assignment.deadline,
        requestStatus: assignment.requestStatus,
        provinceName: assignment.provinceName,
        regencyName: assignment.regencyName,
        districtName: assignment.districtName,
        assignedProviderName: null,
        assignmentStatus: assignment.status,
        myQuotation: null,
        quotationCount: 0,
        booking: null,
      },
      assignment,
    })
  }
  return items
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [assignmentResult, requestResult, bookingResult] = await Promise.all([
      apiFetch<{ data: ProviderAssignmentDto[] }>('/providers/assignments'),
      apiFetch<{ data: ServiceRequestSummaryDto[] }>('/service-requests'),
      apiFetch<{ data: ServiceBookingSummaryDto[] }>('/bookings'),
    ])
    assignments.value = assignmentResult.data
    serviceRequests.value = requestResult.data
    bookings.value = bookingResult.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Dashboard provider gagal dimuat.'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <section class="space-y-6">
    <PageHeader
      eyebrow="Area mitra layanan"
      title="Dashboard Provider"
      :description="`Halo${auth.user ? `, ${auth.user.name}` : ''}. Penugasan dari RFQ Buyer, permintaan yang perlu di-quote, dan booking aktif ada di satu tempat.`"
    >
      <template #meta>
        <DemoTag label="Demo data" />
      </template>
      <template #actions>
        <RouterLink
          to="/app/provider/requests"
          class="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover"
        >
          Permintaan layanan
        </RouterLink>
        <RouterLink
          to="/app/provider/assignments"
          class="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
        >
          Semua penugasan
        </RouterLink>
      </template>
    </PageHeader>

    <AppAlert v-if="error" tone="danger" title="Dashboard tidak dapat dimuat">{{ error }}</AppAlert>

    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatTile
        label="Penugasan aktif"
        :value="activeAssignments.length"
        :hint="`${pendingDecisionAssignments.length} menunggu keputusan`"
        :icon="ClipboardList"
        to="/app/provider/assignments"
      />
      <StatTile
        label="Perlu quotation"
        :value="quotableRequests.length"
        hint="Permintaan layanan tanpa quotation aktif"
        :icon="FileText"
        :tone="quotableRequests.length > 0 ? 'warning' : 'neutral'"
        to="/app/provider/requests"
      />
      <StatTile
        label="Booking berjalan"
        :value="activeBookings.length"
        hint="Terjadwal, berjalan, atau menunggu laporan"
        :icon="CalendarCheck2"
        to="/app/provider/bookings"
      />
      <StatTile
        label="Perlu laporan"
        :value="bookingsNeedingReport.length"
        hint="Booking aktif yang belum ditutup"
        :icon="Wrench"
        :tone="bookingsNeedingReport.length > 0 ? 'warning' : 'neutral'"
        to="/app/provider/bookings"
      />
    </div>

    <AppAlert
      v-if="pendingDecisionAssignments.length > 0"
      tone="warning"
      :title="`${pendingDecisionAssignments.length} penugasan baru menunggu keputusan Anda`"
    >
      Terima penugasan agar dapat mengirim quotation, atau tolak bila kapasitas tidak tersedia.
      <template #actions>
        <RouterLink
          :to="`/app/provider/assignments/${pendingDecisionAssignments[0]?.id}`"
          class="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary"
        >
          Tinjau penugasan
          <ArrowRight class="size-3.5" aria-hidden="true" />
        </RouterLink>
      </template>
    </AppAlert>
    <AppAlert
      v-if="quotableRequests.length > 0"
      tone="warning"
      :title="`${quotableRequests.length} permintaan layanan menunggu quotation Anda`"
    >
      Buyer sudah memilih perusahaan Anda pada RFQ. Kirim quotation agar transaksi dapat berlanjut ke
      booking.
      <template #actions>
        <RouterLink
          :to="`/app/provider/requests/${quotableRequests[0]?.id}`"
          class="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary"
        >
          Beri quotation
          <ArrowRight class="size-3.5" aria-hidden="true" />
        </RouterLink>
      </template>
    </AppAlert>

    <p v-if="loading" class="app-panel p-5 text-sm text-muted-strong">Memuat dashboard...</p>

    <template v-else>
      <SectionCard
        title="Penugasan & permintaan layanan"
        description="Setiap penugasan dari RFQ terhubung ke permintaan layanan yang dapat di-quote."
        padding="none"
      >
        <template #actions>
          <RouterLink to="/app/provider/assignments" class="text-sm font-semibold text-primary hover:underline">
            Semua penugasan
          </RouterLink>
        </template>
        <EmptyState
          v-if="unified.length === 0"
          class="m-4"
          title="Belum ada penugasan"
          description="Penugasan muncul setelah Buyer memilih perusahaan Anda pada RFQ."
        />
        <ul v-else class="divide-y divide-border">
          <li v-for="item in unified.slice(0, 5)" :key="item.id">
            <div class="flex flex-wrap items-start justify-between gap-3 p-4">
              <div class="min-w-0">
                <p class="text-xs font-semibold text-primary">{{ item.serviceRequest.serviceType }}</p>
                <h3 class="mt-0.5 font-display text-base font-bold">
                  {{ item.serviceRequest.requestTitle }}
                </h3>
                <p class="mt-1 text-sm text-muted-strong">
                  Buyer {{ item.serviceRequest.buyerCompanyName }} ·
                  {{ item.serviceRequest.commodity }} ·
                  {{ item.serviceRequest.targetQuantity }} {{ item.serviceRequest.unit }}
                </p>
                <p class="mt-1 text-xs text-muted-strong">
                  Deadline {{ formatDate(item.serviceRequest.deadline) }} ·
                  {{
                    item.serviceRequest.myQuotation
                      ? `Quotation Anda: ${formatMoney(
                          item.serviceRequest.myQuotation.price,
                          item.serviceRequest.myQuotation.currency,
                        )}`
                      : 'Belum ada quotation dari perusahaan Anda'
                  }}
                </p>
                <div class="mt-2 flex flex-wrap gap-1.5">
                  <StatusBadge
                    v-bind="statusMeta('serviceRequest', item.serviceRequest.status)"
                  />
                  <StatusBadge
                    v-if="item.serviceRequest.myQuotation"
                    v-bind="statusMeta('quotation', item.serviceRequest.myQuotation.status)"
                  />
                  <StatusBadge
                    v-if="item.serviceRequest.booking"
                    v-bind="statusMeta('booking', item.serviceRequest.booking.status)"
                  />
                </div>
              </div>
              <div class="flex shrink-0 flex-col gap-2">
                <RouterLink
                  v-if="item.serviceRequest.id"
                  :to="`/app/provider/requests/${item.serviceRequest.id}`"
                  class="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-semibold text-on-primary hover:bg-primary-hover"
                >
                  {{
                    item.serviceRequest.myQuotation
                      ? 'Lihat permintaan'
                      : 'Beri quotation'
                  }}
                </RouterLink>
                <RouterLink
                  v-if="item.assignment"
                  :to="`/app/provider/assignments/${item.assignment.id}`"
                  class="inline-flex h-9 items-center justify-center rounded-md border border-border px-3 text-sm font-semibold hover:border-primary"
                >
                  Detail penugasan
                </RouterLink>
              </div>
            </div>
          </li>
        </ul>
      </SectionCard>

      <SectionCard
        title="Booking layanan terbaru"
        description="Booking dibuat otomatis setelah Buyer menerima quotation Anda."
        padding="none"
      >
        <template #actions>
          <RouterLink to="/app/provider/bookings" class="text-sm font-semibold text-primary hover:underline">
            Semua booking
          </RouterLink>
        </template>
        <EmptyState
          v-if="bookings.length === 0"
          class="m-4"
          title="Belum ada booking"
          description="Kirim quotation pada permintaan layanan untuk mendapatkan booking."
        />
        <ul v-else class="divide-y divide-border">
          <li v-for="booking in bookings.slice(0, 4)" :key="booking.id">
            <RouterLink
              :to="`/app/provider/bookings/${booking.id}`"
              class="flex flex-wrap items-start justify-between gap-3 p-4 transition-colors hover:bg-bg"
            >
              <div class="min-w-0">
                <p class="text-sm font-semibold">{{ booking.serviceType }}</p>
                <p class="mt-1 text-sm text-muted-strong">
                  {{ booking.requestTitle }} · Buyer {{ booking.buyerCompanyName }}
                </p>
                <p class="mt-1 text-xs text-muted-strong">
                  Jadwal {{ formatDate(booking.schedule) }} ·
                  {{ formatMoney(booking.quotationPrice, booking.currency) }}
                </p>
              </div>
              <StatusBadge v-bind="statusMeta('booking', booking.status)" />
            </RouterLink>
          </li>
        </ul>
      </SectionCard>

      <p class="rounded-lg border border-warning-soft bg-warning-soft/50 p-4 text-sm">
        Service Provider bersifat opsional bagi Buyer. Biaya layanan dibayar Buyer dan dicatat
        terpisah dari harga hasil panen. Perusahaan Anda hanya melihat penugasan dan permintaan yang
        memilih layanan Anda.
      </p>
    </template>
  </section>
</template>
