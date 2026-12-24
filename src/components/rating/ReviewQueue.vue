<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import type { PendingReviewDto } from '../../../shared/dto'
import { ROLE_LABELS } from '../../../shared/roles'
import { apiFetch, ApiError } from '../../lib/http'
import DemoTag from '../ui/DemoTag.vue'
import RatingStars from './RatingStars.vue'

const props = defineProps<{ items: PendingReviewDto[] }>()
const emit = defineEmits<{ rated: [] }>()

const remaining = ref<PendingReviewDto[]>([])
const scores = ref<Record<string, number>>({})
const messages = ref<Record<string, string>>({})
const submitting = ref<string | null>(null)
const error = ref('')

watch(
  () => props.items,
  (items) => {
    remaining.value = [...items]
  },
  { immediate: true },
)

const countLabel = computed(() =>
  remaining.value.length === 1 ? '1 tugas rating' : `${remaining.value.length} tugas rating`,
)

function skip(item: PendingReviewDto) {
  remaining.value = remaining.value.filter((entry) => entry.key !== item.key)
}

async function submit(item: PendingReviewDto) {
  const score = scores.value[item.key]
  if (!score) {
    error.value = 'Pilih bintang 1-5 terlebih dahulu.'
    return
  }
  error.value = ''
  submitting.value = item.key
  try {
    await apiFetch('/reviews', {
      method: 'POST',
      body: JSON.stringify({
        score,
        message: messages.value[item.key] ?? '',
        ...(item.activityType === 'offer'
          ? { relatedOfferId: item.activityId }
          : { relatedBookingId: item.activityId }),
      }),
    })
    remaining.value = remaining.value.filter((entry) => entry.key !== item.key)
    emit('rated')
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Rating gagal dikirim.'
  } finally {
    submitting.value = null
  }
}
</script>

<template>
  <section v-if="remaining.length" class="rounded-lg border border-primary/30 bg-primary-soft/20 p-4">
    <header class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <p class="text-sm font-semibold text-primary">Tugas rating opsional</p>
        <p class="text-xs text-muted-strong">
          {{ countLabel }} — boleh di-skip tanpa memblokir transaksi.
        </p>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <p v-if="error" class="mt-3 rounded-md bg-danger-soft p-2 text-sm text-danger">{{ error }}</p>

    <div class="mt-3 grid gap-3">
      <article
        v-for="item in remaining"
        :key="item.key"
        class="rounded-md border border-border bg-surface p-3"
      >
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p class="font-semibold">{{ item.title }}</p>
            <p class="text-xs text-muted-strong">
              Nilai {{ item.counterparty.name }} ({{ ROLE_LABELS[item.counterparty.role] }})
            </p>
          </div>
          <RouterLink
            :to="`/app/profile/${item.counterparty.userId}`"
            class="text-sm font-semibold text-primary hover:underline"
          >
            Lihat profil
          </RouterLink>
        </div>

        <div class="mt-3 flex flex-wrap items-center gap-3">
          <RatingStars
            interactive
            :score="scores[item.key] ?? 0"
            label="Beri rating"
            @update:score="scores[item.key] = $event"
          />
          <input
            v-model="messages[item.key]"
            type="text"
            maxlength="500"
            placeholder="Pesan opsional (maks 500 karakter)"
            class="h-11 min-w-0 flex-1 rounded-md border border-border px-3 text-sm"
          />
          <button
            type="button"
            class="h-11 rounded-md bg-primary px-4 text-sm font-semibold text-on-primary disabled:opacity-50"
            :disabled="submitting === item.key"
            @click="submit(item)"
          >
            {{ submitting === item.key ? 'Mengirim...' : 'Kirim rating' }}
          </button>
          <button
            type="button"
            class="h-11 rounded-md border border-border px-4 text-sm font-semibold text-muted-strong"
            :disabled="submitting === item.key"
            @click="skip(item)"
          >
            Lewati
          </button>
        </div>
      </article>
    </div>
  </section>
</template>
