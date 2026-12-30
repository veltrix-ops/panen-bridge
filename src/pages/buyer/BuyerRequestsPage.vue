<!-- Daftar permintaan milik pembeli dengan tab filter. -->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { apiFetch, ApiError } from '../../lib/http'
import { isOpenRequest, needsDecision, type BuyerRequestItem } from '../../lib/requestCard'
import RequestCard from '../../components/buyer/RequestCard.vue'
import AppTabs from '../../components/ui/AppTabs.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import PoolSkeleton from '../../components/skeleton/PoolSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'

// Predikat per tab.
const FILTERS: Record<string, (row: BuyerRequestItem) => boolean> = {
  all: () => true,
  attention: needsDecision,
  active: isOpenRequest,
  done: (row) => !isOpenRequest(row),
}

const route = useRoute()
const router = useRouter()
const rows = ref<BuyerRequestItem[]>([])
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')
// Tab aktif disimpan di query URL biar bisa di-share dan tahan reload.
const tab = ref(String(route.query.tab ?? '') in FILTERS ? String(route.query.tab) : 'all')

const count = (id: string) => rows.value.filter(FILTERS[id]!).length
const tabs = computed(() => [
  { id: 'all', label: 'Semua', count: count('all') },
  { id: 'attention', label: 'Butuh tindakan', count: count('attention'), tone: 'warning' as const },
  { id: 'active', label: 'Aktif', count: count('active') },
  { id: 'done', label: 'Selesai', count: count('done') },
])
const filtered = computed(() => rows.value.filter(FILTERS[tab.value] ?? FILTERS.all!))

// Pindah tab pakai replace supaya history browser tidak numpuk.
function applyTab(next: string) {
  tab.value = next
  void router.replace({ query: next === 'all' ? {} : { tab: next } })
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: BuyerRequestItem[] }>('/buyer/requests')
    rows.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Permintaan gagal dimuat.'
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>

<template>
  <section class="space-y-4">
    <PageHeader title="Daftar permintaan">
          <!-- State: loading, error, kosong, atau isi -->
      <template #actions>
        <RouterLink to="/app/buyer/requests/create" class="btn btn-primary">Buat permintaan</RouterLink>
      </template>
    </PageHeader>

    <PoolSkeleton v-if="skeleton" variant="requests" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <EmptyState
      v-else-if="rows.length === 0"
      title="Belum ada permintaan"
      description="Buat permintaan pertama agar pemasok bisa mengirim penawaran."
    />
    <template v-else>
      <AppTabs
        :model-value="tab"
        :tabs="tabs"
        label="Filter permintaan"
        id-base="buyer-requests"
        @update:model-value="applyTab"
      />
      <EmptyState v-if="filtered.length === 0" title="Tidak ada permintaan di tab ini">
        <button type="button" class="btn btn-secondary" @click="applyTab('all')">Lihat semua</button>
      </EmptyState>
      <div v-else class="grid gap-3 md:grid-cols-2">
        <RequestCard v-for="row in filtered" :key="row.id" :row="row" />
      </div>
    </template>
  </section>
</template>
