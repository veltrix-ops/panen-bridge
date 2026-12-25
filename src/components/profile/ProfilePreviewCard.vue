<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { ProfilePreviewDto } from '../../../shared/dto'
import { ROLE_LABELS } from '../../../shared/roles'
import { statusMeta } from '../../../shared/status'
import RatingSummary from '../rating/RatingSummary.vue'
import StatusBadge from '../ui/StatusBadge.vue'

const props = withDefaults(
  defineProps<{
    profile: ProfilePreviewDto | null
    showLink?: boolean
    compact?: boolean
  }>(),
  { showLink: true, compact: false },
)

const roleLabel = computed(() => (props.profile ? ROLE_LABELS[props.profile.role] : ''))
</script>

<template>
  <div
    v-if="profile"
    class="rounded-lg border border-border bg-surface p-3"
    :class="compact ? 'text-sm' : 'p-4'"
  >
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <p class="truncate font-semibold text-text">{{ profile.name }}</p>
        <p class="text-xs text-muted-strong">{{ roleLabel }}</p>
      </div>
      <div class="flex flex-col items-end gap-1">
        <span class="text-[10px] font-semibold tracking-wide text-muted-strong uppercase">
          Verifikasi profil
        </span>
        <StatusBadge v-bind="statusMeta('verification', profile.verificationStatus)" />
      </div>
    </div>

    <div class="mt-2">
      <RatingSummary :rating="profile.rating" />
    </div>

    <p v-if="profile.subtitle" class="mt-2 line-clamp-2 text-sm text-muted-strong">
      {{ profile.subtitle }}
    </p>

    <RouterLink
      v-if="showLink"
      :to="`/app/profile/${profile.userId}`"
      class="mt-3 inline-flex text-sm font-semibold text-primary underline-offset-4 hover:underline"
    >
      Lihat profil
    </RouterLink>
  </div>
</template>
