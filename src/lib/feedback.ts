/** State global buat feedback UI: success dialog dan toast. */
import { ref } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

export interface SuccessDialogState {
  title: string
  message: string
  primary: { label: string; to: RouteLocationRaw }
  secondary: { label: string; to: RouteLocationRaw }
}

/** Aksi besar (membuat sesuatu): dialog berisi pilihan tujuan berikutnya. */
export const successDialog = ref<SuccessDialogState | null>(null)

/** Aksi kecil: pemberitahuan singkat yang hilang sendiri. */
export const toastMessage = ref('')
let timer: number | undefined

// toast baru nge-reset timer 3,5 detik.
export function toast(message: string) {
  window.clearTimeout(timer)
  toastMessage.value = message
  timer = window.setTimeout(() => (toastMessage.value = ''), 3500)
}
