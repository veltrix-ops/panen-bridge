<script setup lang="ts">
/** Tombol "Kembali ke atas" di landing page, nongkrong di pojok kanan bawah. */
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { ArrowUp } from '@lucide/vue'

const visible = ref(false)
// kabari parent biar tombol WhatsApp bisa geser, nggak tabrakan
const emit = defineEmits<{ toggle: [visible: boolean] }>()
watch(visible, (value) => emit('toggle', value))

// Muncul setelah lewat satu layar, ke arah mana pun digulir.
function onScroll() {
  visible.value = window.scrollY >= window.innerHeight
}

// scroll ke atas sekaligus pindahin fokus ke navbar, biar user keyboard nggak nyasar
function toTop() {
  // Halus atau langsung mengikuti scroll-behavior CSS (termasuk prefers-reduced-motion).
  window.scrollTo({ top: 0 })
  document.querySelector<HTMLElement>('header a[href="#top"]')?.focus({ preventScroll: true })
}

onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }))
onUnmounted(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <Transition name="pop">
    <button
      v-show="visible"
      type="button"
      aria-label="Kembali ke atas"
      class="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] z-40 flex size-14 items-center justify-center rounded-full border-2 border-white bg-primary text-on-primary shadow-lift transition-colors duration-150 hover:bg-primary-hover md:right-6"
      @click="toTop"
    >
      <ArrowUp class="size-7" :stroke-width="2.5" aria-hidden="true" />
    </button>
  </Transition>
</template>
