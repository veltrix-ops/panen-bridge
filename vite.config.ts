/** Config Vite: Vue + Tailwind, dev server dengan proxy /api ke backend port 8787. */
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const whatsappNumber = process.env.VITE_WHATSAPP_NUMBER ?? env.VITE_WHATSAPP_NUMBER
  /* build produksi sengaja digagalkan kalau nomor WhatsApp belum diisi */
  if (command === 'build' && !whatsappNumber?.trim()) {
    throw new Error('VITE_WHATSAPP_NUMBER is required to build the frontend. Set it in the hosting environment and redeploy.')
  }

  return {
    plugins: [vue(), tailwindcss()],
    server: {
      host: '0.0.0.0',
      strictPort: true,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:8787',
          changeOrigin: false,
        },
      },
    },
  }
})
