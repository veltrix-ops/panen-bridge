<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { gsap } from 'gsap'
import { canScrollAnimate } from '../../lib/scroll'
import type { DemoOffer } from '../../data/demoData'
import { formatKg } from '../../lib/format'

const props = defineProps<{ offers: DemoOffer[] }>()

const root = ref<HTMLElement | null>(null)
let ctx: gsap.Context | undefined

const legend = [
  { label: 'Ditawarkan', cls: 'bg-border' },
  { label: 'Diterima', cls: 'bg-accent' },
  { label: 'Lolos QC', cls: 'bg-primary' },
]

function pct(value: number, max: number): number {
  return Math.round((value / max) * 1000) / 10
}

const max = Math.max(...props.offers.map((o) => o.offeredKg))

function canAnimate(): boolean {
  return canScrollAnimate()
}

// Every bar grows from 0 to its width when the chart scrolls into view.
onMounted(() => {
  if (!root.value || !canAnimate()) return
  ctx = gsap.context(() => {
    gsap.fromTo(
      '[data-bar]',
      { scaleX: 0 },
      {
        scaleX: 1,
        duration: 1.4,
        ease: 'power2.out',
        stagger: 0.15,
        scrollTrigger: { trigger: root.value, start: 'top 90%', once: true },
      },
    )
  }, root.value)
})

onUnmounted(() => {
  ctx?.revert()
})
</script>

<template>
  <div ref="root">
    <ul class="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-muted-strong">
      <li v-for="item in legend" :key="item.label" class="flex items-center gap-2">
        <span class="size-2.5 rounded-full" :class="item.cls" aria-hidden="true" />
        {{ item.label }}
      </li>
    </ul>

    <ul class="mt-6 space-y-5">
      <li v-for="offer in props.offers" :key="offer.supplier">
        <div class="flex items-baseline justify-between gap-3 text-sm">
          <span class="font-medium text-text">{{ offer.supplier }}</span>
          <span class="tabular-nums text-muted-strong">{{ formatKg(offer.passedKg) }} lolos</span>
        </div>
        <div
          class="relative mt-2 h-3 w-full rounded-full bg-border/50"
          role="img"
          :aria-label="`${offer.supplier}: ditawarkan ${formatKg(offer.offeredKg)}, diterima ${formatKg(offer.receivedKg)}, lolos QC ${formatKg(offer.passedKg)}`"
        >
          <div data-bar class="absolute inset-y-0 left-0 origin-left rounded-full bg-border" :style="{ width: `${pct(offer.offeredKg, max)}%` }" />
          <div data-bar class="absolute inset-y-0 left-0 origin-left rounded-full bg-accent" :style="{ width: `${pct(offer.receivedKg, max)}%` }" />
          <div data-bar class="absolute inset-y-0 left-0 origin-left rounded-full bg-primary" :style="{ width: `${pct(offer.passedKg, max)}%` }" />
        </div>
      </li>
    </ul>
  </div>
</template>
