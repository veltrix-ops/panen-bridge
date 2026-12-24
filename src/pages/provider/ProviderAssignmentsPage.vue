<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { ProviderAssignmentDto } from '../../../shared/dto'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'

const rows = ref<ProviderAssignmentDto[]>([])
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
    const result = await apiFetch<{ data: ProviderAssignmentDto[] }>('/providers/assignments')
    rows.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Penugasan gagal dimuat.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-primary">PanenPartner</p>
        <h1 class="mt-1 font-display text-2xl font-bold">Penugasan layanan</h1>
        <p class="mt-1 max-w-2xl text-sm text-muted-strong">
          Daftar request Buyer yang memilih perusahaan Anda sebagai Service Provider pada kategori
          layanan tertentu. Data penugasan di bawah adalah data demo.
        </p>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <p class="rounded-lg border border-warning-soft bg-warning-soft/50 p-4 text-sm">
      Service Provider bersifat opsional. Biaya layanan dibayar Buyer dan dicatat terpisah dari
      harga hasil panen.
    </p>

    <p
      v-if="loading"
      class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong"
    >
      Memuat penugasan...
    </p>
    <p
      v-else-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
    >
      {{ error }}
    </p>
    <EmptyState
      v-else-if="rows.length === 0"
      title="Belum ada penugasan"
      description="Penugasan muncul setelah Buyer memilih perusahaan Anda pada request."
    />
    <div v-else class="grid gap-3">
      <RouterLink
        v-for="row in rows"
        :key="row.id"
        :to="`/app/provider/assignments/${row.id}`"
        class="rounded-lg border border-border bg-surface p-4 hover:border-primary"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p class="text-xs font-semibold tracking-wide text-primary uppercase">
              Data demo · Penugasan
            </p>
            <h2 class="mt-1 font-display text-lg font-bold">{{ row.title }}</h2>
            <p class="mt-1 text-sm text-muted-strong">
              Kebutuhan: {{ row.commodity }} · {{ row.targetQuantity }} {{ row.unit }} · Tujuan
              {{ row.destination }}
            </p>
          </div>
          <div class="flex shrink-0 flex-col items-end gap-1">
            <StatusBadge v-bind="statusMeta('serviceAssignment', row.status)" />
            <StatusBadge v-bind="statusMeta('rfq', row.requestStatus)" />
            <StatusBadge v-if="row.poolStatus" v-bind="statusMeta('pool', row.poolStatus)" />
          </div>
        </div>
        <div class="mt-3 grid gap-1 text-sm text-muted-strong sm:grid-cols-2">
          <p>
            Kategori layanan: <span class="font-semibold text-text">{{ row.serviceType }}</span>
          </p>
          <p>Wilayah target: {{ regionLabel(row) }}</p>
          <p>Deadline: {{ row.deadline }}</p>
        </div>
        <p class="mt-3 text-sm font-semibold text-primary">Lihat detail penugasan & alur layanan</p>
      </RouterLink>
    </div>
  </section>
</template>
