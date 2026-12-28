import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/inter'
import './styles/main.css'
import App from './App.vue'
import { router } from './router'
import { installUnsavedGuard } from './lib/unsaved'

installUnsavedGuard(router)
createApp(App).use(createPinia()).use(router).mount('#app')
