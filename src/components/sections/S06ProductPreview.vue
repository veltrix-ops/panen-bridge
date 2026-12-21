<script setup lang="ts">
import { content } from '../../content/landing'
import { demoBatches, demoOffers, demoTotals } from '../../data/demoData'
import { formatNumber } from '../../lib/format'
import AppContainer from '../ui/AppContainer.vue'
import DataTable from '../ui/DataTable.vue'
import DemoTag from '../ui/DemoTag.vue'
import ProgressMeter from '../ui/ProgressMeter.vue'
import SectionHeading from '../ui/SectionHeading.vue'
import StatusBadge from '../ui/StatusBadge.vue'

const copy = content.preview
const partner = copy.partnerCard

const resultTone = {
  passed: 'success',
  partially_passed: 'warning',
  rejected: 'danger',
} as const

const resultLabel = {
  passed: content.demo.badge.passed,
  partially_passed: content.demo.badge.partiallyPassed,
  rejected: content.demo.badge.rejected,
} as const
</script>

<template>
  <section id="preview" class="border-b border-border bg-surface py-16 md:py-24">
    <AppContainer>
      <SectionHeading :eyebrow="copy.eyebrow" :title="copy.h2" :lead="copy.lead" />

      <div class="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <figure
          role="img"
          :aria-label="`${copy.panels.pool.title}: pratinjau ilustratif progres pool dengan tiga metrik terpisah dan data demo`"
          class="flex min-w-0 flex-col rounded-lg border border-border bg-surface shadow-card"
        >
          <div class="flex items-start justify-between gap-3 border-b border-border p-4">
            <div>
              <p class="text-xs font-semibold tracking-wide text-primary uppercase">
                {{ copy.panels.pool.title }}
              </p>
              <p class="text-xs text-muted-strong">{{ copy.panels.pool.subtitle }}</p>
            </div>
            <DemoTag :label="content.demo.shortTag" />
          </div>

          <div class="flex-1 space-y-4 p-4">
            <ProgressMeter
              :label="content.howItWorks.metrics.committed.short"
              :value="demoTotals.committedKg"
              :target="demoTotals.targetKg"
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

          <div class="border-t border-border p-4">
            <table class="w-full border-collapse text-left text-xs">
              <caption class="sr-only">
                Pratinjau kontribusi pemasok (data demo)
              </caption>
              <thead>
                <tr class="text-muted-strong">
                  <th scope="col" class="pb-2 font-medium">Pemasok</th>
                  <th scope="col" class="pb-2 text-right font-medium">Diterima</th>
                  <th scope="col" class="pb-2 text-right font-medium">Lolos</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="offer in demoOffers" :key="offer.supplier" class="border-t border-border/70">
                  <th scope="row" class="py-2 font-medium text-text">{{ offer.supplier }}</th>
                  <td class="py-2 text-right text-muted-strong">{{ offer.receivedKg }} kg</td>
                  <td class="py-2 text-right text-muted-strong">{{ offer.passedKg }} kg</td>
                </tr>
              </tbody>
            </table>
          </div>
        </figure>

        <figure
          role="img"
          :aria-label="`${copy.panels.proof.title}: pratinjau ilustratif tabel batch dengan hasil pemeriksaan, data demo, catatan inspeksi operasional bukan sertifikat ekspor`"
          class="flex min-w-0 flex-col rounded-lg border border-border bg-surface shadow-card"
        >
          <div class="flex items-start justify-between gap-3 border-b border-border p-4">
            <div>
              <p class="text-xs font-semibold tracking-wide text-primary uppercase">
                {{ copy.panels.proof.title }}
              </p>
              <p class="text-xs text-muted-strong">{{ copy.panels.proof.subtitle }}</p>
            </div>
            <DemoTag :label="content.demo.shortTag" />
          </div>

          <div class="flex-1 p-4">
            <DataTable caption="Pratinjau batch PanenProof (data demo)">
              <thead>
                <tr class="text-muted-strong">
                  <th scope="col" class="pb-2 font-medium">{{ copy.proofColumns.batch }}</th>
                  <th scope="col" class="pb-2 font-medium">{{ copy.proofColumns.supplier }}</th>
                  <th scope="col" class="pb-2 text-right font-medium">{{ copy.proofColumns.passed }}</th>
                  <th scope="col" class="pb-2 text-right font-medium">{{ copy.proofColumns.rejected }}</th>
                  <th scope="col" class="pb-2 text-right font-medium">{{ copy.proofColumns.result }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="batch in demoBatches" :key="batch.code" class="border-t border-border/70">
                  <th scope="row" class="py-2.5 font-mono text-xs font-medium text-text">
                    {{ batch.code }}
                  </th>
                  <td class="py-2.5 text-muted-strong">{{ batch.supplier }}</td>
                  <td class="py-2.5 text-right text-muted-strong">{{ batch.passedKg }} kg</td>
                  <td class="py-2.5 text-right text-muted-strong">{{ batch.rejectedKg }} kg</td>
                  <td class="py-2.5 text-right">
                    <StatusBadge :tone="resultTone[batch.result]" :label="resultLabel[batch.result]" />
                  </td>
                </tr>
              </tbody>
            </DataTable>
          </div>

          <div class="border-t border-border p-4">
            <p class="text-xs leading-relaxed text-muted-strong">{{ copy.proofDisclaimer }}</p>
          </div>
        </figure>

        <figure
          role="img"
          :aria-label="`${copy.panels.partner.title}: pratinjau kartu mitra layanan dengan layanan, cakupan, kapasitas, status verifikasi, data demo`"
          class="flex min-w-0 flex-col rounded-lg border border-border bg-surface shadow-card"
        >
          <div class="flex items-start justify-between gap-3 border-b border-border p-4">
            <div>
              <p class="text-xs font-semibold tracking-wide text-primary uppercase">
                {{ copy.panels.partner.title }}
              </p>
              <p class="text-xs text-muted-strong">{{ copy.panels.partner.subtitle }}</p>
            </div>
            <DemoTag :label="content.demo.shortTag" />
          </div>

          <div class="flex-1 p-4">
            <p class="font-display text-base font-bold">{{ partner.name }}</p>
            <p class="text-sm text-muted-strong">{{ partner.type }}</p>
            <p class="mt-1 text-xs text-muted-strong">{{ partner.location }}</p>

            <dl class="mt-4 space-y-3 text-sm">
              <div>
                <dt class="text-xs font-semibold tracking-wide text-muted-strong uppercase">
                  {{ partner.servicesLabel }}
                </dt>
                <dd class="text-muted-strong">{{ partner.services }}</dd>
              </div>
              <div>
                <dt class="text-xs font-semibold tracking-wide text-muted-strong uppercase">
                  {{ partner.coverageLabel }}
                </dt>
                <dd class="text-muted-strong">{{ partner.coverage }}</dd>
              </div>
              <div>
                <dt class="text-xs font-semibold tracking-wide text-muted-strong uppercase">
                  {{ partner.capacityLabel }}
                </dt>
                <dd class="text-muted-strong">{{ partner.capacity }}</dd>
              </div>
              <div>
                <dt class="text-xs font-semibold tracking-wide text-muted-strong uppercase">
                  {{ partner.verificationLabel }}
                </dt>
                <dd>
                  <StatusBadge tone="neutral" :label="partner.verification" />
                </dd>
              </div>
            </dl>
          </div>

          <div class="border-t border-border p-4">
            <p class="text-xs leading-relaxed text-muted-strong">{{ partner.ratingNote }}</p>
          </div>
        </figure>
      </div>
    </AppContainer>
  </section>
</template>
