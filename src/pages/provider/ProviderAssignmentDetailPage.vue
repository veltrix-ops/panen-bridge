<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { ProviderAssignmentDetailDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney } from '../../lib/format'
import AppAlert from '../../components/ui/AppAlert.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import SectionCard from '../../components/ui/SectionCard.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

const route = useRoute()
const detail = ref<ProviderAssignmentDetailDto | null>(null)
const loading = ref(true)
const error = ref('')
const actionError = ref('')
const deciding = ref<'accept' | 'reject' | ''>('')
const rejectConfirm = ref(false)

const assignmentId = computed(() => String(route.params.id))
const regionLabel = computed(() => {
  if (!detail.value) return '-'
  return (
    [detail.value.districtName, detail.value.regencyName, detail.value.provinceName]
      .filter(Boolean)
      .join(', ') || 'Wilayah belum diisi'
  )
})
const primaryRequest = computed(() => detail.value?.serviceRequests[0] ?? null)
const needsQuotation = computed(
  () =>
    detail.value?.serviceRequests.filter(
      (request) => !request.myQuotation || request.myQuotation.status === 'rejected',
    ) ?? [],
)
const needsDecision = computed(() => {
  const value = detail.value
  if (!value || value.status !== 'assigned') return false
  if (value.serviceRequests.length === 0) return true
  return value.serviceRequests.some(
    (request) =>
      ['requested', 'quoted'].includes(request.status) &&
      (!request.myQuotation || request.myQuotation.status === 'rejected'),
  )
})

async function respond(action: 'accept' | 'reject') {
  actionError.value = ''
  deciding.value = action
  rejectConfirm.value = false
  try {
    await apiFetch(`/providers/assignments/${assignmentId.value}/${action}`, { method: 'POST' })
    await load()
  } catch (caught) {
    actionError.value =
      caught instanceof ApiError
        ? caught.message
        : action === 'accept'
          ? 'Penugasan gagal diterima.'
          : 'Penugasan gagal ditolak.'
  } finally {
    deciding.value = ''
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: ProviderAssignmentDetailDto }>(
      `/providers/assignments/${assignmentId.value}`,
    )
    detail.value = result.data
  } catch (caught) {
    detail.value = null
    error.value = caught instanceof ApiError ? caught.message : 'Detail penugasan gagal dimuat.'
  } finally {
    loading.value = false
  }
}

watch(assignmentId, load)
onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <p v-if="loading" class="app-panel p-5 text-sm text-muted-strong">
      Memuat detail penugasan...
    </p>
    <AppAlert v-else-if="error" tone="danger" title="Penugasan tidak dapat dimuat">
      {{ error }}
    </AppAlert>

    <template v-else-if="detail">
      <PageHeader
        back-to="/app/provider/assignments"
        back-label="Kembali ke penugasan"
        eyebrow="Penugasan layanan"
        :title="detail.title"
        :description="`${detail.providerCompanyName} · kategori ${detail.serviceType}. Penugasan ini berasal dari RFQ Buyer dan terhubung ke permintaan layanan pada transaksi yang sama.`"
      >
        <template #meta>
          <StatusBadge v-bind="statusMeta('serviceAssignment', detail.status)" />
          <StatusBadge v-bind="statusMeta('rfq', detail.requestStatus)" />
          <StatusBadge v-if="detail.poolStatus" v-bind="statusMeta('pool', detail.poolStatus)" />
          <DemoTag label="Demo data" />
        </template>
        <template #actions>
          <RouterLink
            v-if="primaryRequest"
            :to="`/app/provider/requests/${primaryRequest.id}`"
            class="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            {{ needsQuotation.length ? 'Beri quotation' : 'Lihat permintaan layanan' }}
          </RouterLink>
          <RouterLink
            to="/app/provider/requests"
            class="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
          >
            Semua permintaan
          </RouterLink>
        </template>
      </PageHeader>

      <AppAlert v-if="actionError" tone="danger" title="Aksi penugasan gagal">
        {{ actionError }}
      </AppAlert>

      <AppAlert
        v-if="needsDecision"
        tone="warning"
        title="Penugasan baru menunggu keputusan perusahaan Anda"
      >
        Tinjau kebutuhan Buyer, lalu terima untuk mengirim quotation atau tolak bila kapasitas tidak
        tersedia. Menolak penugasan akan menandai permintaan layanan terkait sebagai ditolak.
        <template #actions>
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary disabled:opacity-50"
              :disabled="Boolean(deciding)"
              @click="respond('accept')"
            >
              {{ deciding === 'accept' ? 'Memproses...' : 'Terima penugasan' }}
            </button>
            <button
              v-if="!rejectConfirm"
              type="button"
              class="rounded-md border border-danger px-3 py-1.5 text-xs font-semibold text-danger disabled:opacity-50"
              :disabled="Boolean(deciding)"
              @click="rejectConfirm = true"
            >
              Tolak penugasan
            </button>
            <template v-else>
              <button
                type="button"
                class="rounded-md bg-danger px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                :disabled="Boolean(deciding)"
                @click="respond('reject')"
              >
                {{ deciding === 'reject' ? 'Menolak...' : 'Ya, tolak' }}
              </button>
              <button
                type="button"
                class="rounded-md border border-border px-3 py-1.5 text-xs font-semibold"
                :disabled="Boolean(deciding)"
                @click="rejectConfirm = false"
              >
                Batal
              </button>
            </template>
          </div>
        </template>
      </AppAlert>

      <AppAlert v-if="detail.status === 'rejected'" tone="danger" title="Penugasan ditolak">
        Perusahaan Anda menolak penugasan ini. Buyer dapat melihat status tersebut pada transaksi.
      </AppAlert>

      <div v-if="needsQuotation.length" class="space-y-2">
        <AppAlert
          tone="warning"
          :title="`${needsQuotation.length} permintaan layanan menunggu quotation`"
        >
          Layanan ini sudah ditugaskan ke perusahaan Anda. Kirim quotation pada permintaan layanan
          untuk melanjutkan ke booking.
          <template #actions>
            <RouterLink
              :to="`/app/provider/requests/${needsQuotation[0]?.id}`"
              class="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary"
            >
              Buka permintaan
            </RouterLink>
          </template>
        </AppAlert>
      </div>

      <div class="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <SectionCard title="Informasi penugasan">
          <dl class="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt class="text-xs text-muted-strong">Kategori layanan</dt>
              <dd class="mt-0.5 font-semibold">{{ detail.serviceType }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-strong">Kebutuhan request</dt>
              <dd class="mt-0.5 font-semibold">
                {{ detail.commodity }} · {{ detail.targetQuantity }} {{ detail.unit }}
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted-strong">Tujuan pengiriman</dt>
              <dd class="mt-0.5 font-semibold">{{ detail.destination }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-strong">Wilayah target</dt>
              <dd class="mt-0.5 font-semibold">{{ regionLabel }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-strong">Deadline request</dt>
              <dd class="mt-0.5 font-semibold">{{ formatDate(detail.deadline) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-strong">Dibuat</dt>
              <dd class="mt-0.5 font-semibold">{{ formatDate(detail.createdAt) }}</dd>
            </div>
          </dl>
          <template #footer>
            <p class="text-xs leading-relaxed text-muted-strong">
              Penugasan hanya tersedia untuk perusahaan Anda. Service Provider bersifat opsional dan
              biaya layanan dicatat terpisah dari harga hasil panen.
            </p>
          </template>
        </SectionCard>

        <SectionCard
          title="Booking terkait"
          description="Booking dibuat setelah Buyer menerima quotation Anda."
          padding="none"
        >
          <EmptyState
            v-if="detail.bookings.length === 0"
            class="m-4"
            title="Belum ada booking"
            description="Kirim quotation pada permintaan layanan untuk memulai booking."
          />
          <ul v-else class="divide-y divide-border">
            <li v-for="booking in detail.bookings" :key="booking.id">
              <RouterLink
                :to="`/app/provider/bookings/${booking.id}`"
                class="block p-4 transition-colors hover:bg-bg"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p class="text-sm font-semibold">
                      {{ booking.serviceType }} · {{ booking.buyerCompanyName }}
                    </p>
                    <p class="mt-1 text-xs text-muted-strong">
                      Jadwal {{ formatDate(booking.schedule) }} ·
                      {{ formatMoney(booking.quotationPrice, booking.currency) }}
                    </p>
                  </div>
                  <StatusBadge v-bind="statusMeta('booking', booking.status)" />
                </div>
              </RouterLink>
            </li>
          </ul>
        </SectionCard>
      </div>

      <SectionCard
        title="Permintaan layanan terkait"
        description="Permintaan yang dibuat dari kebutuhan layanan pada RFQ ini."
        padding="none"
      >
        <template #actions>
          <RouterLink to="/app/provider/requests" class="text-sm font-semibold text-primary hover:underline">
            Semua permintaan layanan
          </RouterLink>
        </template>
        <EmptyState
          v-if="detail.serviceRequests.length === 0"
          class="m-4"
          title="Belum ada service request"
          description="RFQ ini dibuat sebelum kebutuhan layanan otomatis tersedia. Buyer dapat menambahkan permintaan layanan agar Anda dapat mengirim quotation."
        />
        <ul v-else class="divide-y divide-border">
          <li v-for="request in detail.serviceRequests" :key="request.id">
            <RouterLink
              :to="`/app/provider/requests/${request.id}`"
              class="flex flex-wrap items-start justify-between gap-3 p-4 transition-colors hover:bg-bg"
            >
              <div class="min-w-0">
                <p class="text-sm font-semibold">
                  {{ request.serviceType }} · {{ request.requestTitle }}
                </p>
                <p class="mt-1 text-sm text-muted-strong">
                  {{ request.location }} · Jadwal {{ formatDate(request.requiredSchedule) }} ·
                  Buyer {{ request.buyerCompanyName }}
                </p>
                <p v-if="request.myQuotation" class="mt-1 text-xs text-muted-strong">
                  Quotation Anda:
                  {{ formatMoney(request.myQuotation.price, request.myQuotation.currency) }}
                </p>
              </div>
              <div class="flex shrink-0 flex-col items-end gap-1">
                <StatusBadge v-bind="statusMeta('serviceRequest', request.status)" />
                <StatusBadge
                  v-if="request.myQuotation"
                  v-bind="statusMeta('quotation', request.myQuotation.status)"
                />
                <StatusBadge
                  v-if="request.booking"
                  v-bind="statusMeta('booking', request.booking.status)"
                />
              </div>
            </RouterLink>
          </li>
        </ul>
      </SectionCard>
    </template>
  </section>
</template>
