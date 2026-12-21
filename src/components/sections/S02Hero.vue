<script setup lang="ts">
import { ArrowRight, ShieldCheck } from '@lucide/vue'
import { content } from '../../content/landing'
import { demoOffers, demoRequest, demoTotals } from '../../data/demoData'
import { formatNumber } from '../../lib/format'
import AppButton from '../ui/AppButton.vue'
import AppContainer from '../ui/AppContainer.vue'
import DemoTag from '../ui/DemoTag.vue'
import ProgressMeter from '../ui/ProgressMeter.vue'
import StatusBadge from '../ui/StatusBadge.vue'

const hero = content.hero
const panel = hero.panel
</script>

<template>
  <section id="top" class="border-b border-border bg-surface">
    <AppContainer>
      <div class="grid items-center gap-12 py-14 lg:grid-cols-2 lg:py-20">
        <div>
          <p class="text-xs font-semibold tracking-[0.08em] text-primary">
            {{ hero.eyebrow }}
          </p>
          <h1
            class="mt-4 font-display text-4xl leading-[1.15] font-bold tracking-tight text-balance md:text-5xl"
          >
            {{ hero.h1 }}
          </h1>
          <p class="mt-5 max-w-xl text-base leading-relaxed text-muted-strong md:text-lg">
            {{ hero.sub }}
          </p>

          <div class="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <AppButton href="#join" size="lg">{{ hero.ctaPrimary }}</AppButton>
            <AppButton href="#how-it-works" variant="secondary" size="lg">
              {{ hero.ctaSecondary }}
              <ArrowRight class="size-4" aria-hidden="true" />
            </AppButton>
          </div>

          <p class="mt-4 flex items-center gap-2 text-sm text-muted-strong">
            <ShieldCheck class="size-4 shrink-0 text-primary" aria-hidden="true" />
            {{ hero.micro }}
          </p>
        </div>

        <div class="rounded-lg border border-border bg-surface shadow-lift">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
            <div>
              <p class="text-sm font-semibold text-text">{{ panel.title }}</p>
              <p class="text-xs text-muted-strong">
                {{ demoRequest.code }} · {{ panel.subtitle }}
              </p>
            </div>
            <DemoTag :label="content.demo.shortTag" />
          </div>

          <div class="space-y-4 p-5">
            <ProgressMeter
              :label="content.howItWorks.metrics.committed.short"
              :value="demoTotals.committedKg"
              :target="demoTotals.targetKg"
              tone="primary"
            />
            <ProgressMeter
              :label="content.howItWorks.metrics.received.short"
              :value="demoTotals.receivedKg"
              :target="demoTotals.targetKg"
              tone="accent"
            />
            <ProgressMeter
              :label="content.howItWorks.metrics.qcPassed.short"
              :value="demoTotals.passedKg"
              :target="demoTotals.targetKg"
              tone="warning"
              :caption="`${formatNumber(demoTotals.passRate)}% tingkat lolos`"
            />
          </div>

          <div class="border-t border-border p-5">
            <table class="w-full border-collapse text-left text-xs">
              <caption class="sr-only">
                {{ panel.tableCaption }}
              </caption>
              <thead>
                <tr class="text-muted-strong">
                  <th scope="col" class="pb-2 font-medium">{{ panel.columns.supplier }}</th>
                  <th scope="col" class="pb-2 text-right font-medium">
                    {{ panel.columns.received }}
                  </th>
                  <th scope="col" class="pb-2 text-right font-medium">
                    {{ panel.columns.passed }}
                  </th>
                  <th scope="col" class="pb-2 text-right font-medium">
                    {{ panel.columns.status }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="offer in demoOffers"
                  :key="offer.supplier"
                  class="border-t border-border/70"
                >
                  <th scope="row" class="py-2 font-medium text-text">{{ offer.supplier }}</th>
                  <td class="py-2 text-right text-muted-strong">{{ offer.receivedKg }} kg</td>
                  <td class="py-2 text-right text-muted-strong">{{ offer.passedKg }} kg</td>
                  <td class="py-2 text-right">
                    <StatusBadge
                      :tone="offer.rejectedKg > 0 ? 'warning' : 'success'"
                      :label="offer.rejectedKg > 0 ? 'Lolos sebagian' : 'Lolos'"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
            <p class="mt-3 text-xs leading-relaxed text-muted-strong">{{ panel.metricsCaption }}</p>
          </div>
        </div>
      </div>
    </AppContainer>
  </section>
</template>
