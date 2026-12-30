/** Cegah isian form hilang gara-gara pindah halaman atau tutup tab. */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { Router } from 'vue-router'

/** Penjaga isian: setiap form mendaftarkan cara mengecek apakah ada isi yang belum dikirim. */
const checks = new Set<() => boolean>()

/* Resolver dialog konfirmasi, diisi selama dialog lagi terbuka. */
export const discardPrompt = ref<((discard: boolean) => void) | null>(null)

/* True kalau ada minimal satu form yang dirty. */
export const hasUnsaved = () => [...checks].some((isDirty) => isDirty())

/** Menampilkan dialog "buang isian?" dan menunggu jawaban. */
export function confirmDiscard(): Promise<boolean> {
  /* Kalau dialog sudah kebuka, navigasi berikutnya langsung ditolak. */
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

/* Composable: daftarin checker selama komponen hidup. */
export function useUnsavedGuard(isDirty: () => boolean) {
  onMounted(() => checks.add(isDirty))
  onBeforeUnmount(() => checks.delete(isDirty))
}

/* Dipasang sekali di router. */
export function installUnsavedGuard(router: Router) {
  // Perubahan query (ganti tab) tidak membuang isian, jadi hanya pindah halaman yang ditanya.
  router.beforeEach((to, from) => (to.path === from.path || !hasUnsaved() ? true : confirmDiscard()))
  // Muat ulang atau tutup tab hanya bisa memakai dialog bawaan browser.
  window.addEventListener('beforeunload', (event) => {
    if (hasUnsaved()) event.preventDefault()
  })
}
