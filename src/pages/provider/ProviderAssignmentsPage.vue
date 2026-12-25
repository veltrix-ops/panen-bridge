<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { ProviderAssignmentDto, ServiceRequestSummaryDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate } from '../../lib/format'
import AppAlert from '../../components/ui/AppAlert.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

interface AssignmentRow extends ProviderAssignmentDto {
  serviceRequest: ServiceRequestSummaryDto | null
}

const rows = ref<AssignmentRow[]>([])
const loading = ref(true)
const error = ref('')

function regionLabel(row: ProviderAssignmentDto): string {
  return (
    [row.districtName, row.regencyName, row.provinceName].filter(Boolean).join(', ') ||
    'Wilayah belum diisi'
  )
}

onMounted(async () => {
  try {
    const [assignmentResult, requestResult] = await Promise.all([
      apiFetch<{ data: ProviderAssignmentDto[] }>('/providers/assignments'),
      apiFetch<{ data: ServiceRequestSummaryDto[] }>('/service-requests'),
    ])
    const requests = requestResult.data
    rows.value = assignmentResult.data.map((assignment) => ({
      ...assignment,
      serviceRequest:
        requests.find(
          (request) =>
            request.requestId === assignment.requestId &&
            request.serviceType === assignment.serviceType,
        ) ?? null,
    }))
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Penugasan gagal dimuat.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="space-y-5">
    <PageHeader
      eyebrow="PanenPartner"
      title="Penugasan layanan"
      description="Daftar RFQ Buyer yang memilih perusahaan Anda sebagai Service Provider pada kategori layanan tertentu."
    >
      <template #meta>
        <DemoTag label="Demo data" />
      </template>
      <template #actions>
        <RouterLink
          to="/app/provider/requests"
          class="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
        >
          Permintaan layanan
        </RouterLink>
      </template>
    </PageHeader>

    <p class="rounded-lg border border-warning-soft bg-warning-soft/50 p-4 text-sm">
      Service Provider bersifat opsional. Biaya layanan dibayar Buyer dan dicatat terpisah dari
      harga hasil panen.
    </p>

    <p v-if="loading" class="app-panel p-5 text-sm text-muted-strong">Memuat penugasan...</p>
    <AppAlert v-else-if="error" tone="danger" title="Penugasan tidak dapat dimuat">{{ error }}</AppAlert>
    <EmptyState
      v-else-if="rows.length === 0"
      title="Belum ada penugasan"
      description="Penugasan muncul setelah Buyer memilih perusahaan Anda pada request."
    />

    <div v-else class="grid gap-3">
      <article
        v-for="row in rows"
        :key="row.id"
        class="rounded-xl border border-border bg-surface p-4"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="text-xs font-semibold text-primary">Kategori {{ row.serviceType }}</p>
            <h2 class="mt-1 font-display text-lg font-bold">{{ row.title }}</h2>
            <p class="mt-1 text-sm text-muted-strong">
              {{ row.commodity }} · {{ row.targetQuantity }} {{ row.unit }} · Tujuan
              {{ row.destination }}
            </p>
          </div>
          <div class="flex shrink-0 flex-col items-end gap-1">
            <StatusBadge v-bind="statusMeta('serviceAssignment', row.status)" />
            <StatusBadge v-bind="statusMeta('rfq', row.requestStatus)" />
            <StatusBadge v-if="row.poolStatus" v-bind="statusMeta('pool', row.poolStatus)" />
          </div>
        </div>
        <div class="mt-3 grid gap-1 border-t border-border pt-3 text-sm text-muted-strong sm:grid-cols-2">
          <p>Wilayah target: {{ regionLabel(row) }}</p>
          <p>Deadline: {{ formatDate(row.deadline) }}</p>
          <p v-if="row.serviceRequest">
            Permintaan layanan:
            <StatusBadge
              v-bind="statusMeta('serviceRequest', row.serviceRequest.status)"
              class="align-middle"
            />
          </p>
          <p v-else>Permintaan layanan belum tersedia</p>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <RouterLink
            v-if="row.status === 'assigned' && (!row.serviceRequest || ['requested', 'quoted'].includes(row.serviceRequest.status))"
            :to="`/app/provider/assignments/${row.id}`"
            class="inline-flex h-9 items-center rounded-md bg-primary px-3 text-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            Terima / tolak penugasan
          </RouterLink>
          <RouterLink
            v-if="row.serviceRequest"
            :to="`/app/provider/requests/${row.serviceRequest.id}`"
            class="inline-flex h-9 items-center rounded-md border border-primary px-3 text-sm font-semibold text-primary hover:bg-primary-soft"
          >
            {{
              row.serviceRequest.myQuotation
                ? 'Lihat permintaan & quotation'
                : 'Beri quotation'
            }}
          </RouterLink>
          <RouterLink
            :to="`/app/provider/assignments/${row.id}`"
            class="inline-flex h-9 items-center rounded-md border border-border px-3 text-sm font-semibold hover:border-primary"
          >
            Detail penugasan
          </RouterLink>
        </div>
      </article>
    </div>
  </section>
</template>
