<script setup lang="ts">
/** Preview profil ringkas: nama, centang verifikasi, rating. */
import { RouterLink } from 'vue-router'
import type { ProfilePreviewDto } from '../../../shared/dto'
import RatingSummary from '../rating/RatingSummary.vue'
import VerifiedIcon from '../ui/VerifiedIcon.vue'

/** Baris identitas tanpa bingkai sendiri, agar tidak menjadi card di dalam card. */
withDefaults(
  defineProps<{
    profile: ProfilePreviewDto | null
    showLink?: boolean
  }>(),
  { showLink: true },
)
</script>

<template>
  <div v-if="profile" class="flex flex-wrap items-center gap-x-3 gap-y-1">
    <RouterLink
      v-if="showLink"
      :to="`/app/profile/${profile.userId}`"
      class="font-semibold text-text underline-offset-4 hover:text-primary hover:underline"
    >
      {{ profile.name }}
    </RouterLink>
    <span v-else class="font-semibold text-text">{{ profile.name }}</span>
    <VerifiedIcon v-if="profile.verificationStatus === 'verified'" class="-ml-1.5" />
    <RatingSummary :rating="profile.rating" />
  </div>
</template>
