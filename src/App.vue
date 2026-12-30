<script setup lang="ts">
/* Root component: router view + toast sukses + dialog "buang isian" global. */
import { computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import SuccessFeedback from './components/ui/SuccessFeedback.vue'
import ConfirmDialog from './components/ui/ConfirmDialog.vue'
import { discardPrompt } from './lib/unsaved'

const route = useRoute()
/** Di landing page satu-satunya isian adalah formulir bergabung. */
const onLanding = computed(() => route.path === '/')

/* user batal membuang: tutup dialog, di landing balik fokus ke form join */
function keepEditing() {
  discardPrompt.value?.(false)
  if (!onLanding.value) return
  // Ditunda agar dialog sudah tertutup dan tidak mengembalikan fokus ke tombol pemicunya.
  setTimeout(() => {
    document.getElementById('join')?.scrollIntoView()
    document.getElementById('join-name')?.focus({ preventScroll: true })
  })
}
</script>

<template>
  <a href="#main" class="skip-link">Lewati ke konten utama</a>
  <RouterView />
  <SuccessFeedback />
  <!-- dialog konfirmasi saat mau pindah padahal ada isian belum disimpan -->
  <ConfirmDialog
    :open="Boolean(discardPrompt)"
    :title="onLanding ? 'Tinggalkan formulir?' : 'Buang isian ini?'"
    :message="
      onLanding
        ? 'Anda sedang mengisi formulir bergabung. Yakin ingin meninggalkannya? Isian yang belum dikirim akan terhapus.'
        : 'Isian yang belum dikirim akan hilang.'
    "
    :cancel-label="onLanding ? 'Kembali ke formulir' : 'Batal'"
    confirm-label="Buang"
    danger
    @confirm="discardPrompt?.(true)"
    @cancel="keepEditing"
  />
</template>
