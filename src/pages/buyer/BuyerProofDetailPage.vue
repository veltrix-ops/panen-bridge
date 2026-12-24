<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { PanenProofDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatNumber, formatPercent } from '../../lib/format'
import BatchDetailCard from '../../components/panenproof/BatchDetailCard.vue'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

const route = useRoute()
const proof = ref<PanenProofDto | null>(null)
const loading = ref(true)
const error = ref('')

const poolId = computed(() => String(route.params.id))

const regionLabel = computed(() => {
  const request = proof.value?.request
  if (!request) return '-'
  return (
    [request.districtName, request.regencyName, request.provinceName].filter(Boolean).join(', ') ||
    '-'
  )
})

const specificationEntries = computed(() =>
  Object.entries(proof.value?.request.qualitySpecification ?? {}),
)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: PanenProofDto }>(`/pools/${poolId.value}/proof`)
    proof.value = result.data
  } catch (caught) {
    proof.value = null
    error.value = caught instanceof ApiError ? caught.message : 'PanenProof gagal dimuat.'
  } finally {
    loading.value = false
  }
}

watch(poolId, load)
onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-primary">PanenProof</p>
        <h1 class="mt-1 font-display text-2xl font-bold">
          {{ proof?.request.title || 'Detail PanenProof' }}
        </h1>
        <p v-if="proof" class="mt-1 text-sm text-muted-strong">
          {{ proof.request.commodity }} · Target {{ formatNumber(proof.request.targetQuantity) }}
          {{ proof.request.unit }} · {{ proof.request.destination }}
        </p>
      </div>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <StatusBadge v-if="proof" v-bind="statusMeta('rfq', proof.request.status)" />
        <StatusBadge v-if="proof" v-bind="statusMeta('pool', proof.pool.status)" />
        <DemoTag label="Demo data" />
      </div>
    </header>

    <p
      v-if="loading"
      class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong"
    >
      Memuat PanenProof...
    </p>
    <p
      v-else-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
    >
      {{ error }}
    </p>
    <template v-else-if="proof">
      <div class="rounded-lg border border-warning-soft bg-warning-soft/50 p-4 text-sm">
        <p class="font-semibold">Catatan operasional, bukan sertifikat resmi</p>
        <p class="mt-1 text-muted-strong">
          PanenProof mencatat penerimaan batch dan hasil pemeriksaan mutu sebagai bukti operasional
          internal. Dokumen ini bukan sertifikat resmi atau jaminan mutu independen.
        </p>
      </div>

      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <article class="rounded-lg border border-border bg-surface p-4">
          <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">Received</p>
          <p class="mt-2 font-display text-2xl font-bold">
            {{ formatNumber(proof.totals.receivedQuantity) }} {{ proof.request.unit }}
          </p>
          <p class="mt-1 text-xs text-muted-strong">Dari {{ proof.batches.length }} batch</p>
        </article>
        <article class="rounded-lg border border-border bg-surface p-4">
          <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">Passed</p>
          <p class="mt-2 font-display text-2xl font-bold text-primary">
            {{ formatNumber(proof.totals.passedQuantity) }} {{ proof.request.unit }}
          </p>
          <p class="mt-1 text-xs text-muted-strong">Lolos pemeriksaan mutu</p>
        </article>
        <article class="rounded-lg border border-border bg-surface p-4">
          <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">Rejected</p>
          <p class="mt-2 font-display text-2xl font-bold text-danger">
            {{ formatNumber(proof.totals.rejectedQuantity) }} {{ proof.request.unit }}
          </p>
          <p class="mt-1 text-xs text-muted-strong">Tidak lolos pemeriksaan mutu</p>
        </article>
        <article class="rounded-lg border border-border bg-surface p-4">
          <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">Pass rate</p>
          <p class="mt-2 font-display text-2xl font-bold">
            {{ formatPercent(proof.totals.passRate) }}
          </p>
          <p class="mt-1 text-xs text-muted-strong">Dihitung dari total passed / received</p>
        </article>
      </div>

      <div class="rounded-lg border border-border bg-surface p-4">
        <h2 class="font-display font-bold">Konteks permintaan</h2>
        <div class="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <p><span class="text-muted-strong">Wilayah target:</span> {{ regionLabel }}</p>
          <p><span class="text-muted-strong">Deadline:</span> {{ proof.request.deadline }}</p>
          <p>
            <span class="text-muted-strong">Komitmen:</span>
            {{ formatNumber(proof.totals.committedQuantity) }} {{ proof.request.unit }}
          </p>
          <p>
            <span class="text-muted-strong">Shortfall:</span>
            {{ formatNumber(proof.totals.shortfallQuantity) }} {{ proof.request.unit }}
          </p>
        </div>
        <div v-if="specificationEntries.length" class="mt-3 text-sm">
          <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">
            Spesifikasi mutu
          </p>
          <dl class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-muted-strong">
            <div v-for="[key, value] in specificationEntries" :key="key" class="flex gap-1">
              <dt class="font-semibold">{{ key }}:</dt>
              <dd>{{ value }}</dd>
            </div>
          </dl>
        </div>
        <p v-if="proof.request.notes" class="mt-2 text-sm text-muted-strong">
          Catatan: {{ proof.request.notes }}
        </p>
        <div v-if="proof.serviceAssignments.length" class="mt-3 border-t border-border pt-3">
          <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">
            Service Provider terpilih (opsional)
          </p>
          <ul class="mt-2 grid gap-1.5 text-sm">
            <li
              v-for="assignment in proof.serviceAssignments"
              :key="assignment.serviceType"
              class="flex flex-wrap items-center justify-between gap-2"
            >
              <span>
                <span class="font-semibold">{{ assignment.serviceType }}</span> ·
                {{ assignment.companyName }}
              </span>
              <StatusBadge v-bind="statusMeta('serviceAssignment', assignment.status)" />
            </li>
          </ul>
          <p class="mt-2 text-xs text-muted-strong">
            Service Provider bersifat opsional. Biaya layanan dibayar Buyer dan dicatat terpisah dari
            harga hasil panen.
          </p>
        </div>
      </div>

      <div>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-display text-lg font-bold">Detail per batch</h2>
          <p class="text-xs text-muted-strong">
            Ringkasan di atas sama dengan jumlah detail batch di bawah.
          </p>
        </div>
        <EmptyState
          v-if="proof.batches.length === 0"
          class="mt-3"
          title="Belum ada batch"
          description="Batch akan muncul setelah supplier mengirimkan pasokan ke pool ini."
        />
        <div v-else class="mt-3 grid gap-4">
          <BatchDetailCard v-for="batch in proof.batches" :key="batch.id" :batch="batch" />
        </div>
      </div>

      <div class="flex flex-wrap gap-3">
        <RouterLink
          :to="`/app/buyer/pools/${poolId}`"
          class="rounded-md border border-border px-4 py-2.5 text-sm font-semibold hover:border-primary"
        >
          Kembali ke PanenPool
        </RouterLink>
        <RouterLink
          :to="`/app/buyer/requests/${proof.request.id}`"
          class="rounded-md border border-border px-4 py-2.5 text-sm font-semibold hover:border-primary"
        >
          Lihat permintaan (RFQ)
        </RouterLink>
      </div>
    </template>
  </section>
</template>
