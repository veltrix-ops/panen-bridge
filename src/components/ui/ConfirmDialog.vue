<script setup lang="ts">
/** Dialog konfirmasi berbasis <dialog> native; fokus dan Esc sudah diurus browser. */
import { nextTick, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    message?: string
    confirmLabel?: string
    cancelLabel?: string
    danger?: boolean
    busy?: boolean
    /** Dialog informasi saja: tanpa tombol konfirmasi. */
    readonly?: boolean
  }>(),
  { message: '', confirmLabel: 'Ya, lanjutkan', cancelLabel: 'Batal', danger: false, busy: false, readonly: false },
)
const emit = defineEmits<{ confirm: []; cancel: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)

// sinkronkan prop open dengan showModal/close
watch(
  () => props.open,
  async (open) => {
    await nextTick()
    const element = dialog.value
    if (!element) return
    if (open && !element.open) element.showModal?.()
    if (!open && element.open) element.close?.()
  },
  { immediate: true },
)
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface p-5 text-text shadow-lift backdrop:bg-text/40"
    @cancel.prevent="emit('cancel')"
    @click.self="emit('cancel')"
  >
    <!-- Esc dan klik backdrop = batal, state open tetap dipegang parent; isi cuma dirender saat terbuka -->
    <template v-if="open">
      <h2 class="font-display text-lg font-bold">{{ title }}</h2>
      <p v-if="message" class="mt-1.5 text-sm text-muted-strong">{{ message }}</p>
      <div v-if="$slots.default" class="mt-3"><slot /></div>
      <div class="mt-5 flex justify-end gap-2">
        <button type="button" class="btn btn-secondary" :disabled="busy" @click="emit('cancel')">
          {{ readonly ? 'Tutup' : cancelLabel }}
        </button>
        <button
          v-if="!readonly"
          type="button"
          class="btn"
          :class="danger ? 'btn-danger' : 'btn-primary'"
          :disabled="busy"
          @click="emit('confirm')"
        >
          {{ busy ? 'Memproses...' : confirmLabel }}
        </button>
      </div>
    </template>
  </dialog>
</template>
