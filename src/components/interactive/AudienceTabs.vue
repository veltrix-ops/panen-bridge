<script setup lang="ts">
import { ref } from 'vue'
import { Check } from '@lucide/vue'
import { content } from '../../content/landing'
import { selectRoleAndScroll } from '../../lib/joinIntent'
import AppButton from '../ui/AppButton.vue'

const tabs = content.audiences.tabs
const activeIndex = ref(0)
const tablistRef = ref<HTMLElement | null>(null)

function selectTab(index: number) {
  activeIndex.value = index
}

function focusTab(index: number) {
  const buttons = tablistRef.value?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
  buttons?.[index]?.focus()
}

function onKeydown(event: KeyboardEvent) {
  const count = tabs.length
  let nextIndex = activeIndex.value

  switch (event.key) {
    case 'ArrowRight':
      nextIndex = (activeIndex.value + 1) % count
      break
    case 'ArrowLeft':
      nextIndex = (activeIndex.value - 1 + count) % count
      break
    case 'Home':
      nextIndex = 0
      break
    case 'End':
      nextIndex = count - 1
      break
    default:
      return
  }

  event.preventDefault()
  selectTab(nextIndex)
  focusTab(nextIndex)
}
</script>

<template>
  <div>
    <div
      ref="tablistRef"
      class="flex flex-wrap gap-2"
      role="tablist"
      :aria-label="content.audiences.tabsLabel"
      @keydown="onKeydown"
    >
      <button
        v-for="(tab, index) in tabs"
        :id="`tab-${tab.id}`"
        :key="tab.id"
        type="button"
        role="tab"
        :aria-selected="index === activeIndex"
        :aria-controls="`panel-${tab.id}`"
        :tabindex="index === activeIndex ? 0 : -1"
        class="h-11 rounded-md border px-4 text-sm font-semibold transition-colors duration-150"
        :class="
          index === activeIndex
            ? 'border-primary bg-primary text-on-primary'
            : 'border-border bg-surface text-muted-strong hover:border-primary/40 hover:text-primary'
        "
        @click="selectTab(index)"
      >
        {{ tab.label }}
      </button>
    </div>

    <div
      v-for="(tab, index) in tabs"
      v-show="index === activeIndex"
      :id="`panel-${tab.id}`"
      :key="tab.id"
      role="tabpanel"
      :aria-labelledby="`tab-${tab.id}`"
      tabindex="0"
      class="mt-6 rounded-lg border border-border bg-surface p-6 md:p-8"
    >
      <h3 class="font-display text-xl font-bold md:text-2xl">{{ tab.headline }}</h3>

      <ul class="mt-5 space-y-3">
        <li v-for="benefit in tab.benefits" :key="benefit" class="flex gap-3 text-sm text-muted-strong">
          <Check class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          {{ benefit }}
        </li>
      </ul>

      <p class="mt-6 border-t border-border pt-4 text-sm text-muted-strong">
        <span class="font-semibold text-text">{{ content.audiences.flowLabel }}:</span>
        {{ tab.flow }}
      </p>

      <AppButton class="mt-6" @click="selectRoleAndScroll(tab.id)">
        {{ tab.cta }}
      </AppButton>
    </div>
  </div>
</template>
