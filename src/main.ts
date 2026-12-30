// Entry point SPA: font, CSS global, Pinia, router, lalu mount.
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/inter'
import './styles/main.css'
import App from './App.vue'
import { router } from './router'
import { installUnsavedGuard } from './lib/unsaved'
import { dismissSplash } from './lib/splash'

// Guard "ada perubahan belum disimpan" dipasang sebelum app jalan.
installUnsavedGuard(router)
const app = createApp(App).use(createPinia()).use(router)
// Tunggu halaman pertama siap supaya splash logo tidak diganti layar kosong.
router.isReady().finally(() => {
  app.mount('#app')
  dismissSplash()
})
