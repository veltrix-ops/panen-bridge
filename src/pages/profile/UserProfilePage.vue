<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import AvatarInitials from '../../components/ui/AvatarInitials.vue'
import ConfirmDialog from '../../components/ui/ConfirmDialog.vue'
import VerifiedIcon from '../../components/ui/VerifiedIcon.vue'
import type { RatingDto, UserProfileDto } from '../../../shared/dto'
import { ROLE_LABELS } from '../../../shared/roles'
import { statusMeta } from '../../../shared/status'
import { apiFetch, ApiError } from '../../lib/http'
import { formatDate, formatNumber, formatPercent } from '../../lib/format'
import EmptyState from '../../components/ui/EmptyState.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import LoadingState from '../../components/ui/LoadingState.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import RatingStars from '../../components/rating/RatingStars.vue'
import RatingSummaryComponent from '../../components/rating/RatingSummary.vue'
import AddressBook from '../../components/buyer/AddressBook.vue'

const route = useRoute()
const auth = useAuthStore()
const editing = ref(false)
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
    entries.push({ label: 'Tingkat lolos', value: formatPercent(value.passRate) })
  }
  if (value.bookingsCompleted !== undefined) {
    entries.push({ label: 'Booking selesai', value: String(value.bookingsCompleted) })
  }
  return entries
})

/** Email hanya untuk pemilik akun; API tidak membagikan email pengguna lain. */
const identity = computed(() => {
  const value = profile.value
  if (!value) return [] as { label: string; value: string }[]
  return [
    { label: 'Email', value: value.isSelf ? (auth.user?.email ?? '') : '' },
    { label: 'Narahubung', value: value.contact?.contactPerson ?? '' },
    { label: 'Telepon', value: value.contact?.phone ?? '' },
    // Alamat pemasok sudah tampil sebagai Lokasi di "Tentang".
    { label: 'Alamat', value: value.contact?.address === value.profile.location ? '' : (value.contact?.address ?? '') },
  ].filter((item) => item.value)
})

const editFields = computed(() => [
  { label: 'Nama', value: profile.value?.user.name ?? '' },
  ...identity.value,
])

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
  <section class="space-y-4">
    <LoadingState v-if="loading" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <EmptyState v-else-if="!profile" title="Profil tidak tersedia" />

    <div v-else class="grid grid-cols-1 items-start gap-4 lg:grid-cols-[19rem_minmax(0,1fr)]">
      <aside class="card overflow-hidden text-sm">
        <div class="h-20 bg-primary-soft" aria-hidden="true" />
        <div class="-mt-12 flex flex-col items-center px-5 pb-5 text-center">
          <AvatarInitials :name="profile.user.name" size="lg" class="ring-4 ring-surface" />
          <h1 class="mt-3 font-display text-xl font-bold">
            {{ profile.user.name }}
            <VerifiedIcon v-if="profile.verificationStatus === 'verified'" class="-mt-1 align-middle" />
          </h1>
          <p class="text-muted-strong">{{ ROLE_LABELS[profile.user.role] }}</p>
          <p class="text-muted">Bergabung {{ formatDate(profile.user.memberSince) }}</p>
          <RatingSummaryComponent class="mt-2" :rating="profile.rating" />
          <StatusBadge
            v-if="profile.verificationStatus !== 'verified'"
            class="mt-2"
            v-bind="statusMeta('verification', profile.verificationStatus)"
          />
          <button v-if="profile.isSelf" type="button" class="btn btn-primary mt-4 w-full" @click="editing = true">
            Edit profil
          </button>
        </div>
        <div class="border-t border-border p-5">
          <h2 class="mb-3 font-display text-base font-bold">Kontak</h2>
          <dl class="space-y-3">
            <div v-for="item in identity" :key="item.label">
              <dt class="text-muted">{{ item.label }}</dt>
              <dd class="font-semibold break-words">{{ item.value }}</dd>
            </div>
          </dl>
          <p v-if="!profile.contact && !profile.isSelf" class="text-muted">
            Tersedia setelah ada transaksi bersama.
          </p>
        </div>
      </aside>

      <div class="min-w-0 space-y-4">
        <dl v-if="stats.length" class="card flex flex-wrap gap-x-12 gap-y-3 p-5">
          <div v-for="item in stats" :key="item.label">
            <dd class="font-display text-2xl font-bold text-primary tabular-nums">{{ item.value }}</dd>
            <dt class="text-sm text-muted-strong">{{ item.label }}</dt>
          </div>
        </dl>

        <div v-if="details.length" class="card p-5 text-sm">
          <h2 class="mb-3 font-display text-base font-bold">Tentang</h2>
          <dl class="grid gap-4 sm:grid-cols-2">
            <div v-for="item in details" :key="item.label">
              <dt class="text-muted">{{ item.label }}</dt>
              <dd class="font-semibold whitespace-pre-line">{{ item.value }}</dd>
            </div>
          </dl>
        </div>

        <AddressBook v-if="profile.isSelf && profile.user.role === 'buyer'" />

        <h2 class="pt-2 font-display text-lg font-bold">Ulasan</h2>
        <EmptyState v-if="ratings.length === 0" title="Belum ada ulasan" />
        <ul v-else class="card divide-y divide-border text-sm">
          <li v-for="rating in ratings" :key="rating.id" class="flex gap-3 p-4">
            <AvatarInitials :name="rating.reviewerName" size="sm" />
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <p class="font-semibold">{{ rating.reviewerName }}</p>
                <time class="text-muted">{{ formatDate(rating.createdAt) }}</time>
              </div>
              <RatingStars :score="rating.score" />
              <p v-if="rating.message" class="mt-1">{{ rating.message }}</p>
            </div>
          </li>
        </ul>
      </div>
    </div>

    <ConfirmDialog
      :open="editing"
      title="Edit profil"
      message="Akun demo tidak dapat diubah."
      readonly
      @cancel="editing = false"
    >
      <div class="space-y-3">
        <label v-for="item in editFields" :key="item.label" class="block">
          <span class="field-label">{{ item.label }}</span>
          <input class="field-input" :value="item.value" disabled />
        </label>
      </div>
    </ConfirmDialog>
  </section>
</template>
