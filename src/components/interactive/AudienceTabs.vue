<script setup lang="ts">
/** Tab per audiens di landing: pill geser, navigasi keyboard, dan CTA ke form join. */
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { content } from '../../content/landing'
import { selectRoleAndScroll } from '../../lib/joinIntent'
import AppButton from '../ui/AppButton.vue'

const tabs = content.audiences.tabs
const activeIndex = ref(0)
const tablistRef = ref<HTMLElement | null>(null)
const indicatorStyle = ref({ left: '0px', width: '0px' })

// The white pill slides under the active tab and stretches while it moves.
function updateIndicator() {
  const button = tablistRef.value?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[activeIndex.value]
  if (!button) return
  indicatorStyle.value = { left: `${button.offsetLeft}px`, width: `${button.offsetWidth}px` }
}

// tunggu DOM update dulu baru ukur posisi tab
watch(activeIndex, () => nextTick(updateIndicator))
onMounted(() => {
  updateIndicator()
  window.addEventListener('resize', updateIndicator)
})
onUnmounted(() => window.removeEventListener('resize', updateIndicator))

function selectTab(index: number) {
  activeIndex.value = index
}

// fokus ikut pindah saat navigasi pakai keyboard
function focusTab(index: number) {
  const buttons = tablistRef.value?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
  buttons?.[index]?.focus()
}

// pola ARIA tabs: panah muter, Home/End ke ujung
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
    <div class="flex justify-center">
      <div
        ref="tablistRef"
        class="relative flex max-w-full overflow-x-auto rounded-full bg-[#F3F4F6] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="tablist"
        :aria-label="content.audiences.tabsLabel"
        @keydown="onKeydown"
      >
        <!-- pill indikator, posisi dan lebarnya diatur dari JS -->
        <span
          class="absolute top-1 bottom-1 rounded-full bg-primary transition-[left,width] duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)]"
          :style="indicatorStyle"
          aria-hidden="true"
        />
        <button
          v-for="(tab, index) in tabs"
          :id="`tab-${tab.id}`"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="index === activeIndex"
          :aria-controls="`panel-${tab.id}`"
          :tabindex="index === activeIndex ? 0 : -1"
          class="relative z-10 shrink-0 rounded-full px-5 py-2.5 text-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:text-base"
          :class="index === activeIndex ? 'font-semibold text-white' : 'font-medium text-[#4B5563] hover:bg-[#E5E7EB]'"
          @click="selectTab(index)"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <!-- semua panel tetap di DOM (v-show) biar aria-controls selalu valid -->
    <div
      v-for="(tab, index) in tabs"
      v-show="index === activeIndex"
      :id="`panel-${tab.id}`"
      :key="tab.id"
      role="tabpanel"
      :aria-labelledby="`tab-${tab.id}`"
      tabindex="0"
      class="pt-8"
    >
      <h3 class="mx-auto max-w-2xl text-center font-display text-2xl leading-tight font-medium text-balance text-muted-strong md:text-3xl">
        {{ tab.headline }}
      </h3>

      <!-- Steps joined by a thin green line: a row on desktop, a vertical line on mobile. -->
      <ol class="relative mt-8 grid gap-10 md:grid-cols-3 md:gap-8">
        <span
          class="absolute top-3 bottom-3 left-[13px] w-px bg-primary/35 md:top-[13px] md:right-[15.7%] md:bottom-auto md:left-[15.7%] md:h-px md:w-auto"
          aria-hidden="true"
        />
        <li
          v-for="(benefit, step) in tab.benefits"
          :key="benefit"
          class="relative pl-12 md:pt-12 md:pl-0 md:text-center"
        >
          <span
            class="absolute top-0 left-0 grid size-7 place-items-center md:left-1/2 md:-translate-x-1/2 rounded-full border border-primary bg-bg text-xs font-semibold text-primary tabular-nums"
            aria-hidden="true"
          >
            {{ step + 1 }}
          </span>
          <p class="text-base leading-relaxed text-muted-strong md:text-lg">{{ benefit }}</p>
        </li>
      </ol>


      <div class="mt-8 flex justify-center">
        <AppButton @click="selectRoleAndScroll(tab.id)">
          {{ tab.cta }}
        </AppButton>
      </div>
    </div>
  </div>
</template>
