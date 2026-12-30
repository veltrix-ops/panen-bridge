<script setup lang="ts">
/* Halaman profil (sendiri atau orang lain): info, statistik, ulasan, chat, dan buat grup. */
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { MessageCircle, UsersRound, X } from '@lucide/vue'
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
import ProfileSkeleton from '../../components/skeleton/ProfileSkeleton.vue'
import { useSkeleton } from '../../lib/useSkeleton'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import RatingStars from '../../components/rating/RatingStars.vue'
import RatingSummaryComponent from '../../components/rating/RatingSummary.vue'
import AddressBook from '../../components/buyer/AddressBook.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const editing = ref(false)
/* tanpa param userId berarti profil sendiri */
const userId = computed(() => (route.params.userId ? String(route.params.userId) : null))
const directChatPending = ref(false)
const creatingGroup = ref(false)
const groupTitle = ref('')
const profileActionError = ref('')
const groupDialog = ref<HTMLDialogElement | null>(null)

const profile = ref<UserProfileDto | null>(null)
const ratings = ref<RatingDto[]>([])
const loading = ref(true)
const skeleton = useSkeleton(loading)
const error = ref('')

/* field "Tentang", cuma yang terisi */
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

/* statistik beda per role, tampilkan yang ada saja */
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

/* field di dialog edit (read-only di demo) */
const editFields = computed(() => [
  { label: 'Nama', value: profile.value?.user.name ?? '' },
  ...identity.value,
])

/* tidak bisa chat diri sendiri atau dengan/sebagai admin */
const canStartConversation = computed(
  () =>
    Boolean(
      profile.value &&
        !profile.value.isSelf &&
        profile.value.user.role !== 'admin' &&
        auth.user &&
        auth.user.role !== 'admin',
    ),
)
/* segmen URL chat sesuai role yang login */
const chatArea = computed(() => {
  if (auth.user?.role === 'supplier') return 'supplier'
  if (auth.user?.role === 'service_provider') return 'provider'
  return 'buyer'
})

/* profil dulu, baru ulasan pakai user id hasilnya */
async function load() {
  loading.value = true
  error.value = ''
  profile.value = null
  ratings.value = []
  profileActionError.value = ''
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

/* buka chat pribadi lalu redirect ke sana */
async function startDirectChat() {
  const target = profile.value?.user
  if (!target || !canStartConversation.value || directChatPending.value) return
  directChatPending.value = true
  profileActionError.value = ''
  try {
    const result = await apiFetch<{ data: { id: string } }>('/private-chats', {
      method: 'POST',
      body: JSON.stringify({ userId: target.id }),
    })
    await router.push(`/app/${chatArea.value}/chats/private/${result.data.id}`)
  } catch (caught) {
    profileActionError.value =
      caught instanceof ApiError ? caught.message : 'Chat pribadi gagal dibuka.'
  } finally {
    directChatPending.value = false
  }
}

/* isi default nama grup */
function openGroupDialog() {
  const target = profile.value?.user
  if (!target || !canStartConversation.value || !groupDialog.value) return
  groupTitle.value = `Grup dengan ${target.name}`
  profileActionError.value = ''
  groupDialog.value.showModal()
}

function closeGroupDialog() {
  groupDialog.value?.close()
}

/* klik backdrop menutup dialog, kecuali lagi submit */
function closeGroupDialogOnBackdrop(event: MouseEvent) {
  if (event.target === groupDialog.value && !creatingGroup.value) closeGroupDialog()
}

/* buat grup chat baru dengan user ini */
async function createGroupWithProfile() {
  const target = profile.value?.user
  const title = groupTitle.value.trim()
  if (!target || !canStartConversation.value || !title || creatingGroup.value) return
  creatingGroup.value = true
  profileActionError.value = ''
  try {
    const result = await apiFetch<{ data: { id: string } }>('/group-chats', {
      method: 'POST',
      body: JSON.stringify({ userId: target.id, title }),
    })
    closeGroupDialog()
    await router.push(`/app/${chatArea.value}/chats/${result.data.id}`)
  } catch (caught) {
    profileActionError.value =
      caught instanceof ApiError ? caught.message : 'Grup gagal dibuat.'
  } finally {
    creatingGroup.value = false
  }
}

watch(userId, load)
onMounted(load)
</script>

<template>
  <section class="space-y-4">
    <ProfileSkeleton v-if="skeleton" :address="!userId && auth.user?.role === 'buyer'" />
    <ErrorState v-else-if="error" :message="error" @retry="load" />
    <EmptyState v-else-if="!profile" title="Profil tidak tersedia" />

    <div v-else class="grid grid-cols-1 items-start gap-4 lg:grid-cols-[19rem_minmax(0,1fr)]">
      <!-- sidebar identitas -->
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
          <div v-if="canStartConversation" class="mt-4 grid w-full gap-2">
            <button
              type="button"
              class="btn btn-primary w-full"
              :disabled="directChatPending"
              :aria-busy="directChatPending"
              @click="startDirectChat"
            >
              <MessageCircle class="size-4" aria-hidden="true" />
              {{ directChatPending ? 'Membuka chat...' : 'Chat' }}
            </button>
            <button type="button" class="btn btn-secondary w-full" @click="openGroupDialog">
              <UsersRound class="size-4" aria-hidden="true" />
              Buat grup
            </button>
          </div>
          <p v-if="profileActionError" class="mt-3 text-left text-sm text-danger" role="alert">
            {{ profileActionError }}
          </p>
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

      <!-- konten utama: statistik, tentang, alamat, ulasan -->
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

    <!-- dialog buat grup -->
    <dialog
      ref="groupDialog"
      class="m-auto w-[min(30rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-surface p-0 text-text shadow-lift backdrop:bg-text/40"
      aria-labelledby="create-profile-group-title"
      @keydown.esc.stop.prevent="closeGroupDialog"
      @click="closeGroupDialogOnBackdrop"
    >
      <form class="space-y-4 p-5" @submit.prevent="createGroupWithProfile">
        <div class="flex items-start gap-3">
          <span class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <UsersRound class="size-5" aria-hidden="true" />
          </span>
          <div class="min-w-0 flex-1">
            <h2 id="create-profile-group-title" class="font-display text-lg font-bold">
              Buat grup bersama
            </h2>
            <p class="mt-1 text-sm text-muted-strong">
              Anda dan {{ profile?.user.name }} akan menjadi anggota grup baru.
            </p>
          </div>
          <button
            type="button"
            class="btn btn-ghost !h-10 !w-10 !min-h-10 !p-0"
            aria-label="Tutup dialog buat grup"
            :disabled="creatingGroup"
            @click="closeGroupDialog"
          >
            <X class="size-4" aria-hidden="true" />
          </button>
        </div>
        <label class="block">
          <span class="field-label">Nama grup</span>
          <input
            v-model="groupTitle"
            class="field-input"
            maxlength="160"
            required
            autofocus
          />
        </label>
        <p v-if="profileActionError" class="text-sm text-danger" role="alert">
          {{ profileActionError }}
        </p>
        <div class="flex justify-end gap-2 border-t border-border pt-3">
          <button type="button" class="btn btn-secondary" :disabled="creatingGroup" @click="closeGroupDialog">
            Batal
          </button>
          <button type="submit" class="btn btn-primary" :disabled="creatingGroup || !groupTitle.trim()">
            {{ creatingGroup ? 'Membuat grup...' : 'Buat grup' }}
          </button>
        </div>
      </form>
    </dialog>

    <!-- dialog edit profil, sengaja disabled -->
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
