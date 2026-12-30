<script setup lang="ts">
/** Tombol WhatsApp melayang. */
import { content } from '../../content/landing'

// shifted: beri ruang di kanan untuk tombol kembali ke atas.
defineProps<{ shifted?: boolean }>()
</script>

<!-- Ponsel: hanya ikon. Layar lebar: ikon dengan teks. Warna WhatsApp, agar tidak tertukar dengan tombol utama. -->
<template>
  <a
    :href="content.faq.whatsappUrl"
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Hubungi Kami lewat WhatsApp"
    class="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] z-40 flex h-14 min-w-14 items-center justify-center gap-2.5 rounded-full bg-[#25d366] text-white shadow-lift transition-[translate,background-color] duration-300 ease-out hover:bg-[#1fbe5b] md:right-6 md:border md:border-border md:bg-white md:pr-5 md:pl-2 md:text-text md:hover:bg-[#eefcf3]"
    :class="{ '-translate-x-[4.25rem]': shifted }"
  >
    <span class="flex size-10 items-center justify-center rounded-full bg-[#25d366] text-white">
      <svg viewBox="0 0 24 24" class="size-7" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.300-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.200 8.200 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.100l-.8 1c-.1.2-.3.2-.5.100a6.700 6.700 0 0 1-3.300-2.900c-.3-.4.300-.4.700-1.300.1-.2 0-.3 0-.5l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.100-.7.3-.3.300-.9.900-.9 2.200s.9 2.500 1.100 2.700c.1.2 1.800 2.800 4.500 3.900 1.700.7 2.300.8 3.200.6.500-.1 1.500-.6 1.800-1.200.2-.6.2-1.100.100-1.200-.1-.1-.3-.2-.5-.3Z" />
      </svg>
    </span>
    <span class="hidden text-base font-bold md:inline">Hubungi Kami</span>
  </a>
</template>
