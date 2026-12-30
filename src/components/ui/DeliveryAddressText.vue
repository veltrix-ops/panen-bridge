<script setup lang="ts">
/** Tampilkan alamat pengiriman lengkap, satu baris per bagian. */
import { fullAddressLines, type DeliveryAddress } from '../../../shared/address'

defineProps<{ address: DeliveryAddress }>()
</script>

<template>
  <address class="not-italic">
    <span v-for="line in fullAddressLines(address)" :key="line" class="block">{{ line }}</span>
  </address>
</template>
