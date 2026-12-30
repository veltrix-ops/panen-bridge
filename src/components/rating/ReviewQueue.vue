<script setup lang="ts">
/* Antrean form rating untuk transaksi selesai; slot "empty" tampil kalau sudah habis. */
import { ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import type { PendingReviewDto } from '../../../shared/dto'
import { apiFetch, ApiError } from '../../lib/http'
import ConfirmDialog from '../ui/ConfirmDialog.vue'
import RatingStars from './RatingStars.vue'
import { useUnsavedGuard } from '../../lib/unsaved'
import { toast } from '../../lib/feedback'

const props = defineProps<{ items: PendingReviewDto[]; hideTitle?: boolean }>()
const emit = defineEmits<{ rated: [] }>()

const remaining = ref<PendingReviewDto[]>([])
const scores = ref<Record<string, number>>({})
const messages = ref<Record<string, string>>({})
const submitting = ref<string | null>(null)
const error = ref('')

/* salin ke state lokal biar item bisa dicoret tanpa ubah props */
watch(
  () => props.items,
  (items) => {
    remaining.value = [...items]
  },
  { immediate: true },
)

const skipping = ref<PendingReviewDto | null>(null)

/* lewati cuma menyembunyikan di layar, tidak kirim apa-apa ke server */
function skip(item: PendingReviewDto) {
  remaining.value = remaining.value.filter((entry) => entry.key !== item.key)
  skipping.value = null
}

/* kirim rating ke offer atau booking sesuai jenis aktivitas */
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
    toast('Ulasan terkirim')
    emit('rated')
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : 'Rating gagal dikirim.'
  } finally {
    submitting.value = null
  }
}

/* warning kalau mau pindah padahal form sudah terisi */
useUnsavedGuard(() =>
  remaining.value.some((item) => scores.value[item.key] || messages.value[item.key]?.trim()),
)
</script>

<template>
  <section v-if="remaining.length" class="space-y-3">
    <h2 v-if="!hideTitle" class="font-display text-lg font-bold">Menunggu rating Anda</h2>
    <p v-if="error" class="text-sm text-danger" role="alert">{{ error }}</p>

    <!-- satu form per lawan transaksi -->
    <div class="grid gap-3">
      <form
        v-for="item in remaining"
        :key="item.key"
        class="card flex flex-col items-start gap-3 p-4"
        @submit.prevent="submit(item)"
      >
        <div>
          <RouterLink
            :to="`/app/profile/${item.counterparty.userId}`"
            class="font-semibold hover:text-primary hover:underline"
          >
            {{ item.counterparty.name }}
          </RouterLink>
          <p class="text-sm text-muted">{{ item.title }}</p>
        </div>
        <RatingStars
          interactive
          :score="scores[item.key] ?? 0"
          label="Beri rating"
          @update:score="scores[item.key] = $event"
        />
        <label class="block w-full">
          <span class="field-label">Pesan <span class="font-normal text-muted">opsional</span></span>
          <textarea
            v-model="messages[item.key]"
            rows="3"
            maxlength="500"
            placeholder="Contoh: komunikasi cepat dan jelas"
            class="field-textarea"
          />
        </label>
        <div class="flex w-full justify-end gap-2">
          <button type="button" class="btn btn-secondary" :disabled="submitting === item.key" @click="skipping = item">
            Lewati
          </button>
          <button type="submit" class="btn btn-primary" :disabled="submitting === item.key">
            {{ submitting === item.key ? 'Mengirim...' : 'Kirim rating' }}
          </button>
        </div>
      </form>
    </div>

    <!-- konfirmasi sebelum lewati -->
    <ConfirmDialog
      :open="Boolean(skipping)"
      title="Lewati rating ini?"
      message="Rating bersifat opsional."
      confirm-label="Lewati"
      @confirm="skipping && skip(skipping)"
      @cancel="skipping = null"
    />
  </section>
  <slot v-else name="empty" />
</template>
