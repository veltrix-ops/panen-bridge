<script setup lang="ts">
/* Daftar permintaan layanan buat provider, dikelompokkan per tahap kerja. */
import { computed, onMounted, ref } from 'vue'
import { fetchWorkItems, type WorkItem, type WorkStage } from '../../lib/providerWork'
import { ApiError } from '../../lib/http'
import WorkCard from '../../components/provider/WorkCard.vue'
import AppTabs from '../../components/ui/AppTabs.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import PartnerSkeleton from '../../components/skeleton/PartnerSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import PageHeader from '../../components/ui/PageHeader.vue'

type Tab = 'all' | WorkStage

const items = ref<WorkItem[]>([])
const tab = ref<Tab>('all')
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')

/* filter item per tab, dipakai juga buat hitungan badge */
const of = (id: Tab) => (id === 'all' ? items.value : items.value.filter((item) => item.stage === id))
const tabs = computed(() =>
  (
    [
      ['all', 'Semua'],
      ['action', 'Perlu tindakan'],
      ['waiting', 'Menunggu pembeli'],
      ['booked', 'Jadi booking'],
      ['closed', 'Ditutup'],
    ] as const
  ).map(([id, label]) => ({ id, label, count: of(id).length })),
)

async function load() {
  loading.value = true
  error.value = ''
  try {
    /* kalau ada yang perlu tindakan, langsung buka tab itu */
    items.value = await fetchWorkItems()
    if (of('action').length) tab.value = 'action'
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Permintaan layanan gagal dimuat.'
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>

<template>
  <section class="space-y-4">
    <PageHeader title="Permintaan layanan" />

    <PartnerSkeleton v-if="skeleton" variant="work" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <template v-else>
      <AppTabs :model-value="tab" :tabs="tabs" label="Tahap permintaan" id-base="provider-work" @update:model-value="tab = $event as Tab" />
      <!-- isi panel tab aktif -->
      <div :id="`provider-work-panel-${tab}`" role="tabpanel" :aria-labelledby="`provider-work-tab-${tab}`">
        <EmptyState
          v-if="of(tab).length === 0"
          :title="tab === 'all' ? 'Belum ada permintaan layanan' : 'Tidak ada permintaan pada tahap ini'"
          :description="tab === 'all' ? 'Permintaan muncul setelah pembeli memilih perusahaan Anda.' : ''"
        />
        <div v-else class="grid gap-3 md:grid-cols-2">
          <WorkCard v-for="item in of(tab)" :key="item.key" :item="item" />
        </div>
      </div>
    </template>
  </section>
</template>
