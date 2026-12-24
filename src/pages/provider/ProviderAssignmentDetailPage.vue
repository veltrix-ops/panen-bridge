<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { ProviderAssignmentDetailDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatMoney } from '../../lib/format'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

const route = useRoute()
const detail = ref<ProviderAssignmentDetailDto | null>(null)
const loading = ref(true)
const error = ref('')

const assignmentId = computed(() => String(route.params.id))
const regionLabel = computed(() => {
  if (!detail.value) return '-'
  return (
    [detail.value.districtName, detail.value.regencyName, detail.value.provinceName]
      .filter(Boolean)
      .join(', ') || 'Wilayah belum diisi'
  )
})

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
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-primary">Penugasan layanan</p>
        <h1 class="mt-1 font-display text-2xl font-bold">
          {{ detail?.title || 'Detail penugasan' }}
        </h1>
        <p v-if="detail" class="mt-1 text-sm text-muted-strong">
          {{ detail.providerCompanyName }} · Kategori {{ detail.serviceType }}
        </p>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <p
      v-if="loading"
      class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong"
    >
      Memuat detail penugasan...
    </p>
    <p
      v-else-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
    >
      {{ error }}
    </p>
    <template v-else-if="detail">
      <div class="rounded-lg border border-border bg-surface p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <h2 class="font-display font-bold">Informasi penugasan</h2>
          <div class="flex flex-wrap gap-2">
            <StatusBadge v-bind="statusMeta('serviceAssignment', detail.status)" />
            <StatusBadge v-bind="statusMeta('rfq', detail.requestStatus)" />
            <StatusBadge v-if="detail.poolStatus" v-bind="statusMeta('pool', detail.poolStatus)" />
          </div>
        </div>
        <dl class="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt class="text-xs text-muted-strong">Kategori layanan</dt>
            <dd class="font-semibold">{{ detail.serviceType }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Kebutuhan request</dt>
            <dd class="font-semibold">
              {{ detail.commodity }} · {{ detail.targetQuantity }} {{ detail.unit }}
            </dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Tujuan pengiriman</dt>
            <dd class="font-semibold">{{ detail.destination }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Wilayah target</dt>
            <dd class="font-semibold">{{ regionLabel }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Deadline request</dt>
            <dd class="font-semibold">{{ formatDate(detail.deadline) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Dibuat</dt>
            <dd class="font-semibold">{{ formatDate(detail.createdAt) }}</dd>
          </div>
        </dl>
        <p class="mt-3 rounded-md bg-warning-soft/50 p-3 text-xs">
          Penugasan hanya tersedia untuk perusahaan Anda. Service Provider bersifat opsional dan
          biaya layanan dicatat terpisah dari harga hasil panen.
        </p>
      </div>

      <div class="rounded-lg border border-border bg-surface p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-display font-bold">Service request terkait</h2>
          <RouterLink to="/app/provider/requests" class="text-sm font-semibold text-primary">
            Semua permintaan layanan
          </RouterLink>
        </div>
        <EmptyState
          v-if="detail.serviceRequests.length === 0"
          class="mt-3"
          title="Belum ada service request"
          description="Buyer belum membuat permintaan layanan untuk kategori ini pada pool terkait."
        />
        <div v-else class="mt-3 grid gap-3">
          <RouterLink
            v-for="request in detail.serviceRequests"
            :key="request.id"
            :to="`/app/provider/requests/${request.id}`"
            class="rounded-md border border-border p-3 hover:border-primary"
          >
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p class="font-semibold">{{ request.serviceType }} · {{ request.requestTitle }}</p>
                <p class="mt-1 text-sm text-muted-strong">
                  {{ request.location }} · Jadwal {{ request.requiredSchedule || '-' }} · Buyer
                  {{ request.buyerCompanyName }}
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
            </div>
            <p v-if="request.myQuotation" class="mt-2 text-xs text-muted-strong">
              Quotation Anda: {{ formatMoney(request.myQuotation.price, request.myQuotation.currency) }}
            </p>
          </RouterLink>
        </div>
      </div>

      <div class="rounded-lg border border-border bg-surface p-4">
        <h2 class="font-display font-bold">Booking terkait</h2>
        <EmptyState
          v-if="detail.bookings.length === 0"
          class="mt-3"
          title="Belum ada booking"
          description="Booking dibuat setelah Buyer menerima quotation Anda."
        />
        <div v-else class="mt-3 grid gap-3">
          <RouterLink
            v-for="booking in detail.bookings"
            :key="booking.id"
            :to="`/app/provider/bookings/${booking.id}`"
            class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 hover:border-primary"
          >
            <div>
              <p class="font-semibold">{{ booking.serviceType }} · {{ booking.buyerCompanyName }}</p>
              <p class="text-sm text-muted-strong">
                {{ booking.requestTitle }} · Jadwal {{ booking.schedule || '-' }} ·
                {{ formatMoney(booking.quotationPrice, booking.currency) }}
              </p>
            </div>
            <StatusBadge v-bind="statusMeta('booking', booking.status)" />
          </RouterLink>
        </div>
      </div>
    </template>

    <RouterLink to="/app/provider/assignments" class="inline-flex text-sm font-semibold text-primary">
      Kembali ke daftar penugasan
    </RouterLink>
  </section>
</template>
