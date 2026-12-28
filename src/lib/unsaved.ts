import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { Router } from 'vue-router'

/** Penjaga isian: setiap form mendaftarkan cara mengecek apakah ada isi yang belum dikirim. */
const checks = new Set<() => boolean>()

export const discardPrompt = ref<((discard: boolean) => void) | null>(null)

export const hasUnsaved = () => [...checks].some((isDirty) => isDirty())

/** Menampilkan dialog "buang isian?" dan menunggu jawaban. */
export function confirmDiscard(): Promise<boolean> {
  if (discardPrompt.value) return Promise.resolve(false)
  return new Promise((resolve) => {
    discardPrompt.value = (discard) => {
      discardPrompt.value = null
      resolve(discard)
    }
  })
}

/** Dipakai setelah pengguna setuju keluar, agar navigasi tidak bertanya dua kali. */
export const forgetUnsaved = () => checks.clear()

export function useUnsavedGuard(isDirty: () => boolean) {
  onMounted(() => checks.add(isDirty))
  onBeforeUnmount(() => checks.delete(isDirty))
}

export function installUnsavedGuard(router: Router) {
  // Perubahan query (ganti tab) tidak membuang isian, jadi hanya pindah halaman yang ditanya.
  router.beforeEach((to, from) => (to.path === from.path || !hasUnsaved() ? true : confirmDiscard()))
  // Muat ulang atau tutup tab hanya bisa memakai dialog bawaan browser.
  window.addEventListener('beforeunload', (event) => {
    if (hasUnsaved()) event.preventDefault()
  })
}
