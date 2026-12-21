<script setup lang="ts">
import { ref } from 'vue'
import { ChevronDown } from '@lucide/vue'
import { content } from '../../content/landing'

const items = content.faq.items
const openIndex = ref<number | null>(0)

function toggle(index: number) {
  openIndex.value = openIndex.value === index ? null : index
}
</script>

<template>
  <div class="divide-y divide-border rounded-lg border border-border bg-surface">
    <div v-for="(item, index) in items" :key="item.question">
      <h3>
        <button
          :id="`faq-button-${index}`"
          type="button"
          class="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-text transition-colors duration-150 hover:text-primary md:text-base"
          :aria-expanded="openIndex === index"
          :aria-controls="`faq-panel-${index}`"
          @click="toggle(index)"
        >
          {{ item.question }}
          <ChevronDown
            class="size-4 shrink-0 transition-transform duration-150"
            :class="openIndex === index ? 'rotate-180 text-primary' : 'text-muted-strong'"
            aria-hidden="true"
          />
        </button>
      </h3>
      <div
        v-show="openIndex === index"
        :id="`faq-panel-${index}`"
        role="region"
        :aria-labelledby="`faq-button-${index}`"
        class="px-5 pb-5 text-sm leading-relaxed text-muted-strong"
      >
        {{ item.answer }}
      </div>
    </div>
  </div>
</template>
