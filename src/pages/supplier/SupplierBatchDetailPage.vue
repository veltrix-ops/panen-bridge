<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { SupplyBatchDetailDto } from '../../../shared/dto'
import { apiFetch, ApiError } from '../../lib/http'
import BatchDetailCard from '../../components/panenproof/BatchDetailCard.vue'
import DemoTag from '../../components/ui/DemoTag.vue'

const route = useRoute()
const batch = ref<SupplyBatchDetailDto | null>(null)
const loading = ref(true)
const error = ref('')

const batchId = computed(() => String(route.params.id))

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: SupplyBatchDetailDto }>(`/batches/${batchId.value}`)
    batch.value = result.data
  } catch (caught) {
    batch.value = null
    error.value = caught instanceof ApiError ? caught.message : 'Detail batch gagal dimuat.'
  } finally {
    loading.value = false
  }
}

watch(batchId, load)
onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-primary">PanenProof</p>
        <h1 class="mt-1 font-display text-2xl font-bold">
          {{ batch ? `Batch ${batch.code}` : 'Detail batch' }}
        </h1>
        <p class="mt-1 text-sm text-muted-strong">
          Hasil pemeriksaan mutu untuk batch milik supplier Anda.
        </p>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <div class="rounded-lg border border-warning-soft bg-warning-soft/50 p-4 text-sm">
      <p class="font-semibold">Catatan operasional, bukan sertifikat resmi</p>
      <p class="mt-1 text-muted-strong">
        PanenProof mencatat penerimaan dan hasil QC sebagai bukti operasional, bukan sertifikat resmi.
      </p>
    </div>

    <p
      v-if="loading"
      class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong"
    >
      Memuat batch...
    </p>
    <p
      v-else-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
    >
      {{ error }}
    </p>
    <BatchDetailCard v-else-if="batch" :batch="batch" />

    <RouterLink
      to="/app/supplier/batches"
      class="inline-flex text-sm font-semibold text-primary"
    >
      Kembali ke daftar batch
    </RouterLink>
  </section>
</template>
