<script setup lang="ts">
import { RouterView } from 'vue-router'
import SuccessFeedback from './components/ui/SuccessFeedback.vue'
import ConfirmDialog from './components/ui/ConfirmDialog.vue'
import { discardPrompt } from './lib/unsaved'
</script>

<template>
  <a href="#main" class="skip-link">Lewati ke konten utama</a>
  <RouterView />
  <SuccessFeedback />
  <ConfirmDialog
    :open="Boolean(discardPrompt)"
    title="Buang isian ini?"
    message="Isian yang belum dikirim akan hilang."
    confirm-label="Buang"
    danger
    @confirm="discardPrompt?.(true)"
    @cancel="discardPrompt?.(false)"
  />
</template>
