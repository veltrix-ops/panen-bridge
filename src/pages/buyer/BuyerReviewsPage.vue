<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { PendingReviewDto } from '../../../shared/dto'
import { apiFetch, ApiError } from '../../lib/http'
import ReviewQueue from '../../components/rating/ReviewQueue.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import LoadingState from '../../components/ui/LoadingState.vue'
import PageHeader from '../../components/ui/PageHeader.vue'

const pending = ref<PendingReviewDto[]>([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: PendingReviewDto[] }>('/reviews/pending')
    pending.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Ulasan gagal dimuat.'
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>

<template>
  <section class="space-y-4">
    <PageHeader title="Tinjau ulasan" />

    <LoadingState v-if="loading" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <ReviewQueue v-else :items="pending" hide-title>
      <template #empty>
        <EmptyState title="Tidak ada ulasan tertunda">
          <RouterLink to="/app/buyer/history" class="btn btn-secondary">Lihat riwayat</RouterLink>
        </EmptyState>
      </template>
    </ReviewQueue>
  </section>
</template>
