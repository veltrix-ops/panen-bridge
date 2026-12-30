<!-- Kartu permintaan pembeli: status, tenggat, dan progress kuantitas. Seluruh kartu bisa diklik. -->
<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { formatDate } from '../../lib/format'
import { requestStatus, type BuyerRequestItem } from '../../lib/requestCard'
import { CLOSED_CARD, TONE_CARD } from '../../lib/tone'
import StatusBadge from '../ui/StatusBadge.vue'
import TargetBar from '../ui/TargetBar.vue'

const props = defineProps<{ row: BuyerRequestItem }>()
const status = computed(() => requestStatus(props.row))
</script>

<template>
  <RouterLink
    :to="`/app/buyer/requests/${row.id}`"
    class="block rounded-xl border p-4 transition-colors hover:border-primary"
    :class="row.status === 'closed' ? CLOSED_CARD : TONE_CARD[status.tone]"
  >
    <div class="flex items-start justify-between gap-3">
      <h2 class="min-w-0 font-display text-base font-bold">{{ row.title }}</h2>
      <StatusBadge v-bind="status" />
    </div>
    <p class="mt-1 text-sm text-muted-strong">
      {{ row.destination }}, deadline {{ formatDate(row.deadline) }}
    </p>
    <TargetBar class="mt-3" :value="row.committedQuantity" :target="row.targetQuantity" label="terkumpul" />
  </RouterLink>
</template>
