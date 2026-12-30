<script setup lang="ts">
/** Kotak error standar dengan tombol coba lagi (emit retry). */
withDefaults(defineProps<{ title?: string; message: string }>(), { title: 'Data gagal dimuat' })
const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="rounded-xl border border-danger/25 bg-danger-soft/30 px-6 py-8 text-center" role="alert">
    <p class="font-semibold text-text">{{ title }}</p>
    <p class="mx-auto mt-1 max-w-md text-sm text-muted-strong">{{ message }}</p>
    <button type="button" class="btn btn-secondary mt-4" @click="emit('retry')">Coba lagi</button>
  </div>
</template>
