<!-- Halaman PanenProof buyer: rekap kuantitas dan mutu per batch dalam satu pool. -->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import type { PanenProofDto } from '../../../shared/dto'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatNumber, formatPercent } from '../../lib/format'
import BatchDetailCard from '../../components/panenproof/BatchDetailCard.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import ProofSkeleton from '../../components/skeleton/ProofSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'

const route = useRoute()
const proof = ref<PanenProofDto | null>(null)
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')

const poolId = computed(() => String(route.params.id))

/** spesifikasi mutu (object) jadi satu kalimat */
const specification = computed(() =>
  Object.entries(proof.value?.request.qualitySpecification ?? {})
    .map(([key, value]) => `${key}: ${value}`)
    .join(', '),
)

/** ambil data proof berdasarkan ID pool di URL */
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
  <section class="space-y-4">
    <ProofSkeleton v-if="skeleton" variant="proof" />
    <ErrorState v-else-if="error || !proof" :message="error" @retry="load" />

    <template v-else>
      <PageHeader title="Bukti mutu" :description="proof.request.title" />
      <p class="text-sm text-muted">Catatan operasional, bukan sertifikat resmi atau jaminan mutu independen.</p>

      <!-- angka total pool -->
      <dl class="card grid grid-cols-2 gap-4 p-5 lg:grid-cols-4">
        <div>
          <dt class="text-sm text-muted">Diterima</dt>
          <dd class="font-display text-xl font-bold tabular-nums">{{ formatNumber(proof.totals.receivedQuantity) }} kg</dd>
        </div>
        <div>
          <dt class="text-sm text-muted">Lolos</dt>
          <dd class="font-display text-xl font-bold text-primary tabular-nums">{{ formatNumber(proof.totals.passedQuantity) }} kg</dd>
        </div>
        <div>
          <dt class="text-sm text-muted">Ditolak</dt>
          <dd class="font-display text-xl font-bold text-danger tabular-nums">{{ formatNumber(proof.totals.rejectedQuantity) }} kg</dd>
        </div>
        <div>
          <dt class="text-sm text-muted">Tingkat lolos</dt>
          <dd class="font-display text-xl font-bold tabular-nums">{{ formatPercent(proof.totals.passRate) }}</dd>
        </div>
      </dl>

      <p v-if="specification || proof.request.notes" class="text-sm text-muted-strong">
        {{ [specification, proof.request.notes].filter(Boolean).join('. ') }}
      </p>

      <!-- batch satu per satu, atau empty state -->
      <EmptyState
        v-if="proof.batches.length === 0"
        title="Belum ada batch"
        :description="`Batch muncul setelah pemasok mengirim pasokan. tenggat ${formatDate(proof.request.deadline)}.`"
      />
      <BatchDetailCard v-for="batch in proof.batches" :key="batch.id" :batch="batch" />
    </template>
  </section>
</template>
