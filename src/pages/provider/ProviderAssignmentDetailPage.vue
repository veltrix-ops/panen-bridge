<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { ProviderAssignmentDetailDto } from '../../../shared/dto'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatNumber } from '../../lib/format'
import { toast } from '../../lib/feedback'
import ConfirmDialog from '../../components/ui/ConfirmDialog.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import LoadingState from '../../components/ui/LoadingState.vue'
import PageHeader from '../../components/ui/PageHeader.vue'

const route = useRoute()
const router = useRouter()
const detail = ref<ProviderAssignmentDetailDto | null>(null)
const loading = ref(true)
const error = ref('')
const actionError = ref('')
const busy = ref(false)
const rejectOpen = ref(false)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await apiFetch<{ data: ProviderAssignmentDetailDto }>(`/providers/assignments/${route.params.id}`)
    const request = result.data.serviceRequests[0]
    // Penugasan yang sudah punya permintaan layanan dikerjakan di satu halaman saja.
    if (request) return void router.replace(`/app/provider/requests/${request.id}`)
    detail.value = result.data
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Detail penugasan gagal dimuat.'
  } finally {
    loading.value = false
  }
}

async function respond(action: 'accept' | 'reject') {
  busy.value = true
  actionError.value = ''
  try {
    await apiFetch(`/providers/assignments/${route.params.id}/${action}`, { method: 'POST' })
    toast(action === 'accept' ? 'Penugasan diterima' : 'Penugasan ditolak')
    await load()
  } catch (caught) {
    actionError.value = caught instanceof ApiError ? caught.message : 'Penugasan gagal diperbarui.'
  } finally {
    busy.value = false
    rejectOpen.value = false
  }
}
onMounted(load)
</script>

<template>
  <section class="space-y-4">
    <LoadingState v-if="loading" />
    <ErrorState v-else-if="error || !detail" :message="error" @retry="load" />

    <template v-else>
      <PageHeader :title="detail.title">
        <template v-if="detail.status === 'assigned'" #actions>
          <button type="button" class="btn btn-danger-quiet" :disabled="busy" @click="rejectOpen = true">Tolak</button>
          <button type="button" class="btn btn-primary" :disabled="busy" @click="respond('accept')">Terima penugasan</button>
        </template>
      </PageHeader>
      <p v-if="actionError" class="text-sm text-danger" role="alert">{{ actionError }}</p>

      <dl class="card grid gap-4 p-5 text-sm sm:grid-cols-2">
        <div>
          <dt class="text-muted">Layanan</dt>
          <dd class="font-semibold">{{ detail.serviceType }}</dd>
        </div>
        <div>
          <dt class="text-muted">Jumlah dan tujuan</dt>
          <dd class="font-semibold">{{ formatNumber(detail.targetQuantity) }} {{ detail.unit }} ke {{ detail.destination }}</dd>
        </div>
        <div>
          <dt class="text-muted">tenggat</dt>
          <dd class="font-semibold">{{ formatDate(detail.deadline) }}</dd>
        </div>
      </dl>
      <p class="text-sm text-muted">Penawaran harga bisa dikirim setelah pembeli melengkapi kebutuhan layanan.</p>

      <ConfirmDialog
        :open="rejectOpen"
        title="Tolak penugasan?"
        message="Pembeli akan melihat bahwa perusahaan Anda menolak penugasan ini."
        confirm-label="Tolak"
        danger
        :busy="busy"
        @confirm="respond('reject')"
        @cancel="rejectOpen = false"
      />
    </template>
  </section>
</template>
