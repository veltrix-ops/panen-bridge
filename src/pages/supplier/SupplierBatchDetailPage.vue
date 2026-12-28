<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import type { SupplyBatchDetailDto } from '../../../shared/dto'
import { apiFetch, ApiError } from '../../lib/http'
import BatchDetailCard from '../../components/panenproof/BatchDetailCard.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import InfoTip from '../../components/ui/InfoTip.vue'
import LoadingState from '../../components/ui/LoadingState.vue'
import PageHeader from '../../components/ui/PageHeader.vue'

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
  <section class="space-y-4">
    <PageHeader :title="batch ? `Batch ${batch.code}` : 'Detail batch'">
      <template #meta>
        <InfoTip
          label="Tentang hasil mutu"
          text="Hasil pemeriksaan mutu di PanenBridge adalah catatan operasional, bukan sertifikat resmi."
        />
      </template>
    </PageHeader>

    <LoadingState v-if="loading" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <BatchDetailCard v-else-if="batch" :batch="batch" hide-title />
  </section>
</template>
