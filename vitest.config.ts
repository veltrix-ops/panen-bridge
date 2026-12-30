/* Config Vitest: env jsdom + plugin Vue. */
import 'dotenv/config'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // Aset publik (/images/...) dibiarkan sebagai URL; di Windows gagal bila diubah jadi import.
  plugins: [vue({ template: { transformAssetUrls: { includeAbsolute: false } } })],
  test: {
    environment: 'jsdom',
  },
})
