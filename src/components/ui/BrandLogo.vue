<!-- Logo landing; di dashboard berganti sesuai peran akun. -->
<script setup lang="ts">
import { computed } from 'vue'
import type { Role } from '../../../shared/roles'

const props = defineProps<{ role?: Role | null }>()

// Peran tanpa entry (atau belum login) pakai logo PanenBridge.
const PRODUCT_LOGOS: Partial<Record<Role, { file: string; name: string; width: number }>> = {
  buyer: { file: 'logo-panenpool', name: 'PanenPool', width: 133 },
  supplier: { file: 'logo-panenproof', name: 'PanenProof', width: 141 },
  service_provider: { file: 'logo-panenpartner', name: 'PanenPartner', width: 157 },
}

const logo = computed(
  () => (props.role && PRODUCT_LOGOS[props.role]) || { file: 'logo', name: 'PanenBridge', width: 180 },
)
</script>

<template>
  <span class="flex items-center gap-2.5">
    <img :src="`/images/${logo.file}.webp`" :alt="logo.name" :width="logo.width" :height="logo.file === 'logo' ? 40 : 32" class="w-auto" :class="logo.file === 'logo' ? 'h-10' : 'h-8'" />
  </span>
</template>
