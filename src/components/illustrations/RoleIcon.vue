<script setup lang="ts">
// One flat line illustration per join role, so each choice is recognisable at a glance.
/* props: satu ikon per role di form join */
defineProps<{ role: 'buyer' | 'supplier' | 'partner' }>()
</script>

<template>
  <svg viewBox="0 0 48 48" class="size-10" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
    <!-- buyer: basket of produce -->
    <g v-if="role === 'buyer'">
      <path d="M8 20h32l-3 16a4 4 0 0 1-4 3H15a4 4 0 0 1-4-3Z" />
      <path d="M16 20l6-10M32 20l-6-10" />
      <path d="M18 28v5M24 28v5M30 28v5" />
    </g>
    <!-- supplier: field with sprout -->
    <g v-else-if="role === 'supplier'">
      <path d="M6 40h36" />
      <path d="M24 40V22" />
      <path d="M24 26c0-6-4-9-10-9 0 6 4 9 10 9Z" />
      <path d="M24 22c0-5 3-9 9-9 0 5-3 9-9 9Z" />
    </g>
    <!-- partner: warehouse -->
    <g v-else>
      <path d="M6 20 24 8l18 12v20H6Z" />
      <path d="M16 40V28h16v12" />
      <path d="M20 20h8" />
    </g>
  </svg>
</template>
