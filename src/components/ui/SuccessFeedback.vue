<script setup lang="ts">
/** Host global buat feedback sukses: dialog modal dan toast, state-nya dari lib/feedback. */
import { nextTick, ref, watch } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'
import { Check, CircleCheck } from '@lucide/vue'
import { successDialog, toastMessage } from '../../lib/feedback'

const router = useRouter()
const dialog = ref<HTMLDialogElement | null>(null)

/* Sinkronin state reaktif ke API native dialog. */
watch(successDialog, async (state) => {
  await nextTick()
  const element = dialog.value
  if (!element) return
  if (state && !element.open) element.showModal?.()
  if (!state && element.open) element.close?.()
})

/* Tutup dialog dulu baru navigasi. */
function go(to: RouteLocationRaw) {
  successDialog.value = null
  void router.push(to)
}
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface p-6 text-center text-text shadow-lift backdrop:bg-text/40"
    aria-labelledby="success-title"
    @cancel.prevent="successDialog && go(successDialog.primary.to)"
  >
    <!-- Escape di-prevent dan diarahkan ke aksi utama, jadi user nggak nyangkut tanpa tujuan. -->
    <template v-if="successDialog">
      <span class="success-mark mx-auto flex size-16 items-center justify-center rounded-full bg-primary text-white">
        <Check class="size-8" aria-hidden="true" />
      </span>
      <h2 id="success-title" class="mt-4 font-display text-lg font-bold">{{ successDialog.title }}</h2>
      <p class="mt-1 text-sm text-muted-strong">{{ successDialog.message }}</p>
      <div class="mt-5 space-y-2">
        <button type="button" class="btn btn-primary w-full" @click="go(successDialog.primary.to)">
          {{ successDialog.primary.label }}
        </button>
        <button type="button" class="btn btn-secondary w-full" @click="go(successDialog.secondary.to)">
          {{ successDialog.secondary.label }}
        </button>
      </div>
    </template>
  </dialog>

  <!-- Toast di bawah layar, role status biar dibacain screen reader. -->
  <div class="pointer-events-none fixed inset-x-0 bottom-4 z-60 flex justify-center px-4" role="status">
    <Transition name="pop">
      <p
        v-if="toastMessage"
        class="flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white shadow-lift"
      >
        <CircleCheck class="size-5 shrink-0" aria-hidden="true" />
        {{ toastMessage }}
      </p>
    </Transition>
  </div>
</template>

<style scoped>
/* Animasi pop kecil buat ikon centang. */
.success-mark {
  animation: success-mark 260ms ease-out;
}

@keyframes success-mark {
  from {
    opacity: 0;
    transform: scale(0.6);
  }
}
</style>
