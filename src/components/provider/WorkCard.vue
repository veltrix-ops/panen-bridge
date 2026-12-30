<!-- Kartu satu pekerjaan provider: adapter dari WorkItem ke ProviderCard. -->
<script setup lang="ts">
import { formatDate, formatMoney, formatNumber } from '../../lib/format'
import type { WorkItem } from '../../lib/providerWork'
import ProviderCard from './ProviderCard.vue'

defineProps<{ item: WorkItem }>()
</script>

<template>
  <ProviderCard
    :to="item.to"
    :meta="item.meta"
    :title="item.title"
    :subtitle="[item.serviceType, item.buyer, `${formatNumber(item.quantity)} ${item.unit}`].filter(Boolean).join(', ')"
    :value="item.price === null ? '' : formatMoney(item.price, item.currency)"
    :note="item.schedule ? `Jadwal ${formatDate(item.schedule)}` : `Deadline ${formatDate(item.deadline)}`"
  />
</template>
