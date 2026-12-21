<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowLeft, ArrowRight } from '@lucide/vue'
import { content } from '../../content/landing'
import { demoRequest, demoSteps } from '../../data/demoData'
import ProgressMeter from '../ui/ProgressMeter.vue'

const copy = content.howItWorks
const steps = copy.steps
const targetKg = demoRequest.targetKg
const activeIndex = ref(3)

const activeCopy = computed(() => steps[activeIndex.value])
const activeMetrics = computed(() => demoSteps[activeIndex.value])

function selectStep(index: number) {
  activeIndex.value = Math.min(Math.max(index, 0), steps.length - 1)
}
</script>

<template>
  <div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
    <div>
      <ol class="space-y-2" :aria-label="copy.stepperLabel">
        <li v-for="(step, index) in steps" :key="step.title">
          <button
            type="button"
            class="flex w-full items-start gap-4 rounded-md border p-4 text-left transition-colors duration-150"
            :class="
              index === activeIndex
                ? 'border-primary bg-primary-soft/50'
                : 'border-border bg-surface hover:border-primary/40'
            "
            :aria-current="index === activeIndex ? 'step' : undefined"
            @click="selectStep(index)"
          >
            <span
              class="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
              :class="
                index === activeIndex ? 'bg-primary text-on-primary' : 'bg-border text-muted-strong'
              "
              aria-hidden="true"
            >
              {{ index + 1 }}
            </span>
            <span class="min-w-0">
              <span class="block text-sm font-semibold text-text">
                {{ copy.stepLabel }} {{ index + 1 }} — {{ step.title }}
              </span>
              <span class="mt-1 block text-sm leading-relaxed text-muted-strong">
                {{ step.body }}
              </span>
            </span>
          </button>
        </li>
      </ol>
    </div>

    <div class="lg:sticky lg:top-24 lg:self-start">
      <div class="rounded-lg border border-border bg-surface shadow-card">
        <div class="border-b border-border p-5">
          <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">
            {{ copy.stepLabel }} {{ activeIndex + 1 }} / {{ steps.length }}
          </p>
          <p class="mt-1 font-display text-lg font-bold" aria-live="polite">
            {{ activeCopy.title }}
          </p>
        </div>

        <div class="space-y-4 p-5">
          <ProgressMeter
            :label="copy.metrics.committed.short"
            :value="activeMetrics.committedKg"
            :target="targetKg"
            tone="primary"
          />
          <ProgressMeter
            :label="copy.metrics.received.short"
            :value="activeMetrics.receivedKg"
            :target="targetKg"
            tone="accent"
          />
          <ProgressMeter
            :label="copy.metrics.qcPassed.short"
            :value="activeMetrics.qcPassedKg"
            :target="targetKg"
            tone="warning"
          />
        </div>

        <div class="border-t border-border p-5">
          <p class="text-sm leading-relaxed text-muted-strong">{{ activeCopy.detail }}</p>
          <p class="mt-3 text-xs leading-relaxed text-muted-strong">{{ copy.metricCaption }}</p>

          <div class="mt-4 flex items-center gap-2">
            <button
              type="button"
              class="inline-flex h-10 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium text-text disabled:opacity-50"
              :disabled="activeIndex === 0"
              @click="selectStep(activeIndex - 1)"
            >
              <ArrowLeft class="size-4" aria-hidden="true" />
              {{ copy.previous }}
            </button>
            <button
              type="button"
              class="inline-flex h-10 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium text-text disabled:opacity-50"
              :disabled="activeIndex === steps.length - 1"
              @click="selectStep(activeIndex + 1)"
            >
              {{ copy.next }}
              <ArrowRight class="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
