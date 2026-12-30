<script setup lang="ts">
/** Accordion FAQ: maksimal satu jawaban terbuka, item pertama terbuka dari awal. */
import { ref } from 'vue'
import { Minus, Plus } from '@lucide/vue'
import { content } from '../../content/landing'

const items = content.faq.items
const openIndex = ref<number | null>(0)

// klik item yang lagi terbuka = tutup
function toggle(index: number) {
  openIndex.value = openIndex.value === index ? null : index
}
</script>

<template>
  <ul class="space-y-3">
    <li
      v-for="(item, index) in items"
      :key="item.question"
      class="rounded-2xl transition-colors duration-300 ease-out"
      :class="openIndex === index ? 'bg-primary-soft/60' : 'bg-surface hover:bg-primary-soft/30'"
    >
      <h3>
        <button
          :id="`faq-button-${index}`"
          type="button"
          class="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-base font-semibold text-text md:px-6 md:text-lg"
          :aria-expanded="openIndex === index"
          :aria-controls="`faq-panel-${index}`"
          @click="toggle(index)"
        >
          {{ item.question }}
          <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-bg text-primary" aria-hidden="true">
            <Minus v-if="openIndex === index" class="size-4" />
            <Plus v-else class="size-4" />
          </span>
        </button>
      </h3>
      <!-- Height animates with grid-template-rows, so opening and closing ease instead of snapping. -->
      <!-- inert: isi panel yang tertutup nggak bisa di-tab dan di-skip screen reader -->
      <div
        :id="`faq-panel-${index}`"
        role="region"
        :aria-labelledby="`faq-button-${index}`"
        class="grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        :class="openIndex === index ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
        :inert="openIndex !== index"
      >
        <div class="overflow-hidden">
          <p class="max-w-xl px-5 pb-5 text-base leading-relaxed text-muted-strong md:px-6">
            {{ item.answer }}
          </p>
        </div>
      </div>
    </li>
  </ul>
</template>
