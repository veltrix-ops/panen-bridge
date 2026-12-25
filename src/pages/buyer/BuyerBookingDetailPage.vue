<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { ServiceBookingDetailDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatDateTime, formatMoney } from '../../lib/format'
import DemoTag from '../../components/ui/DemoTag.vue'
import PageHeader from '../../components/ui/PageHeader.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

const route = useRoute()
const detail = ref<ServiceBookingDetailDto | null>(null)
const loading = ref(true)
const error = ref('')

const bookingId = computed(() => String(route.params.id))

function reportValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '-'
  return String(value)
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: ServiceBookingDetailDto }>(`/bookings/${bookingId.value}`)
    detail.value = result.data
  } catch (caught) {
    detail.value = null
    error.value = caught instanceof ApiError ? caught.message : 'Detail booking gagal dimuat.'
  } finally {
    loading.value = false
  }
}

watch(bookingId, load)
onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-primary">Booking layanan</p>
        <h1 class="mt-1 font-display text-2xl font-bold">
          {{ detail?.serviceType || 'Detail booking' }}
        </h1>
        <p v-if="detail" class="mt-1 text-sm text-muted-strong">
          {{ detail.providerName }} · {{ detail.requestTitle }}
        </p>
      </div>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <StatusBadge v-if="detail" v-bind="statusMeta('booking', detail.status)" />
        <DemoTag label="Demo data" />
      </div>
    </header>

    <p
      v-if="loading"
      class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong"
    >
      Memuat booking...
    </p>
    <p
      v-else-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
    >
      {{ error }}
    </p>
    <template v-else-if="detail">
      <PageHeader
        back-to="/app/buyer/bookings"
        back-label="Kembali ke booking"
        eyebrow="Booking layanan"
        :title="detail.serviceType"
        :description="`${detail.providerName} · ${detail.requestTitle}`"
      >
        <template #meta>
          <StatusBadge v-bind="statusMeta('booking', detail.status)" />
          <DemoTag label="Demo data" />
        </template>
        <template #actions>
          <RouterLink
            :to="`/app/buyer/requests/${detail.requestId}`"
            class="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:border-primary"
          >
            Buka pusat transaksi
          </RouterLink>
        </template>
      </PageHeader>
      <div class="rounded-lg border border-border bg-surface p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <h2 class="font-display font-bold">Ringkasan booking</h2>
          <StatusBadge v-bind="statusMeta('booking', detail.status)" />
        </div>
        <dl class="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt class="text-xs text-muted-strong">Layanan</dt>
            <dd class="font-semibold">{{ detail.serviceType }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Service Provider</dt>
            <dd class="font-semibold">
              <RouterLink
                :to="`/app/buyer/partners/${detail.providerProfileId}`"
                class="text-primary hover:underline"
              >
                {{ detail.providerName }}
              </RouterLink>
            </dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Jadwal</dt>
            <dd class="font-semibold">{{ formatDate(detail.schedule) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Nilai layanan</dt>
            <dd class="font-semibold">{{ formatMoney(detail.quotationPrice, detail.currency) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Lokasi</dt>
            <dd class="font-semibold">{{ detail.location }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted-strong">Dibuat / diperbarui</dt>
            <dd class="font-semibold">
              {{ formatDate(detail.createdAt) }} / {{ formatDateTime(detail.updatedAt) }}
            </dd>
          </div>
          <div class="sm:col-span-2 lg:col-span-3">
            <dt class="text-xs text-muted-strong">Permintaan terkait</dt>
            <dd class="font-semibold">
              {{ detail.requestTitle }} · {{ detail.commodity }} · {{ detail.targetQuantity }}
              {{ detail.unit }} · Tujuan {{ detail.destination }}
            </dd>
          </div>
          <div class="sm:col-span-2 lg:col-span-3">
            <dt class="text-xs text-muted-strong">Ruang lingkup pekerjaan</dt>
            <dd class="mt-0.5">{{ detail.scopeOfWork || detail.requestScope || '-' }}</dd>
          </div>
          <div v-if="detail.quotationNotes" class="sm:col-span-2 lg:col-span-3">
            <dt class="text-xs text-muted-strong">Catatan quotation</dt>
            <dd class="mt-0.5">{{ detail.quotationNotes }}</dd>
          </div>
        </dl>
        <div v-if="detail.costBreakdown" class="mt-3 border-t border-border pt-3 text-sm">
          <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">
            Rincian biaya layanan
          </p>
          <ul class="mt-1 list-disc pl-5 text-muted-strong">
            <li v-for="(amount, label) in detail.costBreakdown" :key="label">
              {{ label }}: {{ formatMoney(amount, detail.currency) }}
            </li>
          </ul>
        </div>
        <p class="mt-3 text-xs text-muted-strong">
          Biaya layanan dicatat terpisah dari harga hasil panen.
          {{ detail.paymentStatus ? `Status pembayaran: ${detail.paymentStatus}.` : '' }}
        </p>
      </div>

      <div class="grid gap-3 md:grid-cols-2">
        <div class="rounded-lg border border-border bg-surface p-4 text-sm">
          <h2 class="font-display font-bold">Kontak Service Provider</h2>
          <dl class="mt-2 grid gap-1">
            <div>
              <dt class="inline text-xs font-semibold text-muted-strong">Perusahaan: </dt>
              <dd class="inline">{{ detail.providerName }}</dd>
            </div>
            <div v-if="detail.providerContact">
              <dt class="inline text-xs font-semibold text-muted-strong">Kontak: </dt>
              <dd class="inline">{{ detail.providerContact.contactPerson }}</dd>
            </div>
            <div v-if="detail.providerContact">
              <dt class="inline text-xs font-semibold text-muted-strong">Telepon: </dt>
              <dd class="inline">{{ detail.providerContact.phone }}</dd>
            </div>
            <div v-if="detail.providerContact">
              <dt class="inline text-xs font-semibold text-muted-strong">Verifikasi: </dt>
              <dd class="inline">
                {{ statusMeta('verification', detail.providerContact.verificationStatus).label }}
              </dd>
            </div>
          </dl>
        </div>
        <div class="rounded-lg border border-border bg-surface p-4 text-sm">
          <h2 class="font-display font-bold">Kontak Buyer</h2>
          <dl v-if="detail.buyerContact" class="mt-2 grid gap-1">
            <div>
              <dt class="inline text-xs font-semibold text-muted-strong">Perusahaan: </dt>
              <dd class="inline">{{ detail.buyerContact.companyName }}</dd>
            </div>
            <div>
              <dt class="inline text-xs font-semibold text-muted-strong">Kontak: </dt>
              <dd class="inline">{{ detail.buyerContact.contactPerson }}</dd>
            </div>
            <div>
              <dt class="inline text-xs font-semibold text-muted-strong">Telepon: </dt>
              <dd class="inline">{{ detail.buyerContact.phone }}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div class="rounded-lg border border-border bg-surface p-4">
        <h2 class="font-display font-bold">Laporan pekerjaan</h2>
        <p v-if="detail.reports.length === 0" class="mt-2 text-sm text-muted-strong">
          Belum ada laporan pekerjaan dari provider.
        </p>
        <div v-else class="mt-3 grid gap-3">
          <article
            v-for="report in detail.reports"
            :key="report.id"
            class="rounded-md border border-border p-3 text-sm"
          >
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p class="font-semibold">{{ report.submittedByName }}</p>
                <p class="text-xs text-muted-strong">
                  {{ formatDateTime(report.submittedAt || report.createdAt) }}
                </p>
              </div>
              <StatusBadge v-bind="statusMeta('serviceReport', report.status)" />
            </div>
            <dl class="mt-2 grid gap-1">
              <div>
                <dt class="inline text-xs font-semibold text-muted-strong">Pekerjaan: </dt>
                <dd class="inline">{{ reportValue(report.reportData.workPerformed) }}</dd>
              </div>
              <div>
                <dt class="inline text-xs font-semibold text-muted-strong">Kuantitas: </dt>
                <dd class="inline">{{ reportValue(report.reportData.quantityHandled) }}</dd>
              </div>
              <div>
                <dt class="inline text-xs font-semibold text-muted-strong">Temuan: </dt>
                <dd class="inline">{{ reportValue(report.reportData.findings) }}</dd>
              </div>
              <div>
                <dt class="inline text-xs font-semibold text-muted-strong">Catatan: </dt>
                <dd class="inline">{{ reportValue(report.reportData.notes) }}</dd>
              </div>
            </dl>
          </article>
        </div>
      </div>

      <div class="flex flex-wrap gap-3">
        <RouterLink
          :to="`/app/buyer/requests/${detail.requestId}`"
          class="rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover"
        >
          Pusat transaksi
        </RouterLink>
        <RouterLink
          to="/app/buyer/bookings"
          class="rounded-md border border-border px-4 py-2.5 text-sm font-semibold hover:border-primary"
        >
          Kembali ke booking
        </RouterLink>
        <RouterLink
          :to="`/app/buyer/pools/${detail.panenPoolId}`"
          class="rounded-md border border-border px-4 py-2.5 text-sm font-semibold hover:border-primary"
        >
          Lihat PanenPool
        </RouterLink>
        <RouterLink
          :to="`/app/buyer/proof/${detail.panenPoolId}`"
          class="rounded-md border border-border px-4 py-2.5 text-sm font-semibold hover:border-primary"
        >
          Lihat PanenProof
        </RouterLink>
      </div>
    </template>
  </section>
</template>
