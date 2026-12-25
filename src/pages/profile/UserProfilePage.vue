<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import type { RatingDto, UserProfileDto } from '../../../shared/dto'
import { ROLE_LABELS } from '../../../shared/roles'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatNumber, formatPercent } from '../../lib/format'
import DemoTag from '../../components/ui/DemoTag.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import RatingStars from '../../components/rating/RatingStars.vue'
import RatingSummaryComponent from '../../components/rating/RatingSummary.vue'

const route = useRoute()
const userId = computed(() => (route.params.userId ? String(route.params.userId) : null))

const profile = ref<UserProfileDto | null>(null)
const ratings = ref<RatingDto[]>([])
const loading = ref(true)
const error = ref('')

const details = computed(() => {
  const value = profile.value
  if (!value) return [] as { label: string; value: string }[]
  const entries: { label: string; value: string }[] = []
  if (value.profile.companyName) entries.push({ label: 'Perusahaan', value: value.profile.companyName })
  if (value.profile.supplierName) entries.push({ label: 'Nama pemasok', value: value.profile.supplierName })
  if (value.profile.supplierType) entries.push({ label: 'Jenis usaha', value: value.profile.supplierType })
  if (value.profile.businessType) entries.push({ label: 'Bidang usaha', value: value.profile.businessType })
  if (value.profile.location) entries.push({ label: 'Lokasi', value: value.profile.location })
  if (value.profile.country) entries.push({ label: 'Negara', value: value.profile.country })
  if (value.profile.estimatedCapacity !== null && value.profile.estimatedCapacity !== undefined) {
    entries.push({
      label: 'Kapasitas',
      value: `${formatNumber(value.profile.estimatedCapacity)} ${value.profile.capacityUnit ?? 'kg'}`,
    })
  }
  if (value.profile.description) entries.push({ label: 'Deskripsi', value: value.profile.description })
  return entries
})

const stats = computed(() => {
  const value = profile.value?.stats
  if (!value) return [] as { label: string; value: string }[]
  const entries: { label: string; value: string }[] = []
  if (value.requests !== undefined) entries.push({ label: 'Permintaan', value: String(value.requests) })
  if (value.closedTransactions !== undefined) {
    entries.push({ label: 'Transaksi tertutup', value: String(value.closedTransactions) })
  }
  if (value.contributions !== undefined) {
    entries.push({ label: 'Kontribusi', value: String(value.contributions) })
  }
  if (value.receivedQuantity !== undefined) {
    entries.push({ label: 'Diterima', value: `${formatNumber(value.receivedQuantity)} kg` })
  }
  if (value.passRate !== undefined) {
    entries.push({ label: 'Pass rate', value: formatPercent(value.passRate) })
  }
  if (value.bookingsCompleted !== undefined) {
    entries.push({ label: 'Booking selesai', value: String(value.bookingsCompleted) })
  }
  return entries
})

const reviewTypeLabels: Record<string, string> = {
  supplier: 'Pemasok',
  buyer: 'Pembeli',
  service_provider: 'Mitra Layanan',
}

async function load() {
  loading.value = true
  error.value = ''
  profile.value = null
  ratings.value = []
  try {
    const profileResult = await apiFetch<{ data: UserProfileDto }>(
      userId.value ? `/profiles/${userId.value}` : '/profiles/me',
    )
    profile.value = profileResult.data
    const ratingsResult = await apiFetch<{ data: RatingDto[] }>(
      `/profiles/${profileResult.data.user.id}/ratings`,
    )
    ratings.value = ratingsResult.data
  } catch (caught) {
    error.value =
      caught instanceof ApiError
        ? caught.status === 404
          ? 'Profil tidak ditemukan atau tidak tersedia untuk peran ini.'
          : caught.message
        : 'Profil gagal dimuat.'
  } finally {
    loading.value = false
  }
}

watch(userId, load)
onMounted(load)
</script>

<template>
  <section class="space-y-5">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-sm font-semibold text-primary">Profil pengguna</p>
        <h1 class="mt-1 font-display text-2xl font-bold">
          {{ profile ? profile.user.name : 'Profil' }}
        </h1>
        <p class="mt-1 max-w-2xl text-sm text-muted-strong">
          Profil read-only. Rating ditampilkan lebih dulu sebelum detail profil.
        </p>
      </div>
      <DemoTag label="Demo data" />
    </header>

    <p v-if="loading" class="rounded-lg border border-border bg-surface p-5 text-sm text-muted-strong">
      Memuat profil...
    </p>
    <p
      v-else-if="error"
      class="rounded-lg border border-danger-soft bg-danger-soft p-4 text-sm text-danger"
    >
      {{ error }}
    </p>
    <EmptyState
      v-else-if="!profile"
      title="Profil tidak tersedia"
      description="Admin tidak memiliki profil publik. Pengguna lain dapat dibuka setelah login."
    />
    <template v-else>
      <article class="rounded-lg border border-border bg-surface p-5">
        <header class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="font-display text-xl font-bold">{{ profile.user.name }}</h2>
            <p class="text-sm text-muted-strong">
              {{ ROLE_LABELS[profile.user.role] }} · Bergabung {{ formatDate(profile.user.memberSince) }}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-[10px] font-semibold tracking-wide text-muted-strong uppercase">
              Verifikasi profil
            </span>
            <StatusBadge v-bind="statusMeta('verification', profile.verificationStatus)" />
            <span
              v-if="profile.isSelf"
              class="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary"
            >
              Profil saya
            </span>
          </div>
        </header>

        <div class="mt-4 rounded-lg border border-primary/30 bg-primary-soft/20 p-4">
          <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">
            Rating pengguna
          </p>
          <div class="mt-2">
            <RatingSummaryComponent :rating="profile.rating" />
          </div>
        </div>

        <p v-if="profile.summary" class="mt-4 text-sm leading-relaxed text-muted-strong">
          {{ profile.summary }}
        </p>

        <dl v-if="details.length" class="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div v-for="item in details" :key="item.label" class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">{{ item.label }}</dt>
            <dd class="mt-1 font-semibold whitespace-pre-line">{{ item.value }}</dd>
          </div>
        </dl>

        <dl v-if="stats.length" class="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="item in stats" :key="item.label" class="rounded-md border border-border p-3">
            <dt class="text-xs text-muted-strong">{{ item.label }}</dt>
            <dd class="mt-1 font-display text-lg font-bold">{{ item.value }}</dd>
          </div>
        </dl>

        <div class="mt-4 rounded-md border border-border p-3 text-sm">
          <p class="text-xs font-semibold tracking-wide text-muted-strong uppercase">Kontak</p>
          <dl v-if="profile.contact" class="mt-2 grid gap-1.5 sm:grid-cols-3">
            <div>
              <dt class="text-xs text-muted-strong">Contact person</dt>
              <dd class="font-semibold">{{ profile.contact.contactPerson || '-' }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-strong">Telepon</dt>
              <dd class="font-semibold">{{ profile.contact.phone || '-' }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-strong">Alamat</dt>
              <dd class="font-semibold">{{ profile.contact.address || '-' }}</dd>
            </div>
          </dl>
          <p v-else class="mt-2 text-muted-strong">
            Kontak dan alamat detail hanya tersedia untuk diri sendiri atau counterparty dengan
            hubungan transaksi.
          </p>
        </div>
      </article>

      <article class="rounded-lg border border-border bg-surface p-5">
        <h2 class="font-display text-lg font-bold">Rating yang diterima</h2>
        <EmptyState
          v-if="ratings.length === 0"
          class="mt-3"
          title="Belum ada rating"
          description="Rating bersifat opsional dan hanya dapat diberikan setelah transaksi selesai."
        />
        <ul v-else class="mt-3 grid gap-3">
          <li
            v-for="rating in ratings"
            :key="rating.id"
            class="rounded-md border border-border p-3"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="text-sm font-semibold">
                {{ rating.reviewerName }}
                <span class="font-normal text-muted-strong">
                  · {{ ROLE_LABELS[rating.reviewerRole] }} → {{ reviewTypeLabels[rating.reviewType] }}
                </span>
              </p>
              <span class="text-xs text-muted-strong">{{ formatDate(rating.createdAt) }}</span>
            </div>
            <div class="mt-1.5 flex items-center gap-2">
              <RatingStars :score="rating.score" :label="`Rating ${rating.score} dari 5`" />
              <span class="text-sm font-semibold">{{ rating.score }}/5</span>
            </div>
            <p v-if="rating.message" class="mt-2 text-sm text-muted-strong">
              {{ rating.message }}
            </p>
          </li>
        </ul>
      </article>
    </template>
  </section>
</template>
