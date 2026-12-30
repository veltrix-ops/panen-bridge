<script setup lang="ts">
/** Form "Gabung" di landing (mode demo): validasi, anti-bot, dan notifikasi hasil. */
import { nextTick, reactive, ref, watch } from 'vue'
import { Check } from '@lucide/vue'
import { content } from '../../content/landing'
import RoleIcon from '../illustrations/RoleIcon.vue'
import { joinIntent } from '../../lib/joinIntent'
import {
  emptyJoinForm,
  hasErrors,
  validateJoinForm,
  type JoinField,
  type JoinFormErrors,
  type JoinFormInput,
} from '../../lib/validateForm'
import { submitJoin } from '../../lib/submitJoin'
import AppButton from '../ui/AppButton.vue'
import { useUnsavedGuard } from '../../lib/unsaved'

const copy = content.join
const form = reactive<JoinFormInput>(emptyJoinForm())
const errors = ref<JoinFormErrors>({})
const state = ref<'idle' | 'submitting' | 'result'>('idle')
const formRef = ref<HTMLFormElement | null>(null)
// field jebakan: manusia gak lihat, bot biasanya ngisi.
const honeypot = ref('')

watch(
  // role yang dipilih di section lain auto-kepilih di form.
  () => joinIntent.role,
  (role) => {
    if (role) form.role = role
  },
  { immediate: true },
)

// Kode error validator ke teks Indonesia dari content.
function errorMessage(field: JoinField): string {
  const code = errors.value[field]
  if (!code) return ''

  switch (field) {
    case 'name':
      return copy.errors.name
    case 'organisation':
      return copy.errors.organisation
    case 'email':
      return code === 'format' ? copy.errors.emailFormat : copy.errors.emailRequired
    case 'role':
      return copy.errors.role
    case 'work':
      return copy.errors.work
    default:
      return ''
  }
}

// border merah kalau field error.
function fieldClass(field: JoinField): string[] {
  return [
    'w-full rounded-xl border bg-surface px-3 text-sm text-text placeholder:text-muted',
    errors.value[field] ? 'border-danger' : 'border-border',
  ]
}

function clearError(field: JoinField) {
  if (errors.value[field]) delete errors.value[field]
}

// Gagal validasi = fokus lompat ke field pertama yang salah.
async function onSubmit() {
  if (state.value === 'submitting') return
  if (honeypot.value) return

  errors.value = validateJoinForm(form)

  if (hasErrors(errors.value)) {
    const firstInvalid = Object.keys(errors.value)[0] as JoinField
    await nextTick()
    formRef.value?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus()
    return
  }

  state.value = 'submitting'
  await submitJoin({ ...form })
  state.value = 'result'
}

useUnsavedGuard(
  () => state.value !== 'result' && JSON.stringify(form) !== JSON.stringify(emptyJoinForm()),
)
</script>

<template>
  <form
    ref="formRef"
    novalidate
    :aria-label="copy.formLabel"
    class="space-y-5"
    @submit.prevent="onSubmit"
  >
    <!-- honeypot, sengaja disembunyikan. -->
    <div class="sr-only" aria-hidden="true">
      <label for="company-website">Website</label>
      <input
        id="company-website"
        v-model="honeypot"
        name="website"
        type="text"
        tabindex="-1"
        autocomplete="off"
      />
    </div>

    <!-- Dua kolom hanya bila form cukup lebar agar placeholder tidak terpotong. -->
    <div class="@container">
      <div class="grid gap-5 sm:@min-[29rem]:grid-cols-2">
        <div>
          <label for="join-name" class="mb-1.5 block text-sm font-medium text-text">
            {{ copy.fields.name }}
          </label>
          <input
            id="join-name"
            v-model="form.name"
            name="name"
            type="text"
            autocomplete="name"
            :placeholder="copy.placeholders.name"
            :class="fieldClass('name')"
            :aria-invalid="Boolean(errors.name)"
            :aria-describedby="errors.name ? 'join-name-error' : undefined"
            class="h-11"
            @input="clearError('name')"
          />
          <p v-if="errors.name" id="join-name-error" class="mt-1 text-xs font-medium text-danger">
            {{ errorMessage('name') }}
          </p>
        </div>

        <div>
          <label for="join-organisation" class="mb-1.5 block text-sm font-medium text-text">
            {{ copy.fields.organisation }}
          </label>
          <input
            id="join-organisation"
            v-model="form.organisation"
            name="organisation"
            type="text"
            autocomplete="organization"
            :placeholder="copy.placeholders.organisation"
            :class="fieldClass('organisation')"
            :aria-invalid="Boolean(errors.organisation)"
            :aria-describedby="errors.organisation ? 'join-organisation-error' : undefined"
            class="h-11"
            @input="clearError('organisation')"
          />
          <p
            v-if="errors.organisation"
            id="join-organisation-error"
            class="mt-1 text-xs font-medium text-danger"
          >
            {{ errorMessage('organisation') }}
          </p>
        </div>
      </div>
    </div>

    <div>
      <label for="join-email" class="mb-1.5 block text-sm font-medium text-text">
        {{ copy.fields.email }}
      </label>
      <input
        id="join-email"
        v-model="form.email"
        name="email"
        type="email"
        autocomplete="email"
        :placeholder="copy.placeholders.email"
        :class="fieldClass('email')"
        :aria-invalid="Boolean(errors.email)"
        :aria-describedby="errors.email ? 'join-email-error' : undefined"
        class="h-11"
        @input="clearError('email')"
      />
      <p v-if="errors.email" id="join-email-error" class="mt-1 text-xs font-medium text-danger">
        {{ errorMessage('email') }}
      </p>
    </div>

    <!-- pilih peran pakai radio berbentuk card. -->
    <fieldset>
      <legend class="mb-2 block text-sm font-medium text-text">{{ copy.fields.role }}</legend>
      <div class="grid gap-2 sm:grid-cols-3">
        <label
          v-for="role in copy.roles"
          :key="role.id"
          class="cursor-pointer rounded-xl border bg-bg p-4 transition-colors duration-150 has-[:checked]:border-primary has-[:checked]:bg-primary-soft/50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary"
          :class="errors.role ? 'border-danger' : 'border-border'"
        >
          <input
            v-model="form.role"
            type="radio"
            name="role"
            :value="role.id"
            class="sr-only"
            @change="clearError('role')"
          />
          <RoleIcon :role="role.id" class="mb-3 text-primary" />
          <span class="block text-sm font-semibold text-text">{{ role.label }}</span>
          <span class="mt-0.5 block text-xs text-muted-strong">{{ role.hint }}</span>
        </label>
      </div>
      <p v-if="errors.role" class="mt-1 text-xs font-medium text-danger">
        {{ errorMessage('role') }}
      </p>
    </fieldset>

    <div>
      <label for="join-work" class="mb-1.5 block text-sm font-medium text-text">
        {{ copy.fields.work }}
      </label>
      <input
        id="join-work"
        v-model="form.work"
        name="work"
        type="text"
        :placeholder="copy.placeholders.work"
        :class="fieldClass('work')"
        :aria-invalid="Boolean(errors.work)"
        :aria-describedby="errors.work ? 'join-work-error' : undefined"
        class="h-11"
        @input="clearError('work')"
      />
      <p v-if="errors.work" id="join-work-error" class="mt-1 text-xs font-medium text-danger">
        {{ errorMessage('work') }}
      </p>
    </div>

    <div>
      <label for="join-message" class="mb-1.5 block text-sm font-medium text-text">
        {{ copy.fields.message }}
      </label>
      <textarea
        id="join-message"
        v-model="form.message"
        name="message"
        rows="3"
        :placeholder="copy.placeholders.message"
        class="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text placeholder:text-muted"
      />
    </div>

    <p class="rounded-xl border border-border bg-bg px-3 py-2.5 text-xs leading-relaxed text-muted-strong">
      {{ copy.demoNotice }}
    </p>

    <!-- tombol kirim + status hasil. -->
    <AppButton type="submit" size="lg" :disabled="state === 'submitting'" class="w-full">
      {{ state === 'submitting' ? copy.submitting : copy.submit }}
    </AppButton>

    <p
      v-if="state === 'result'"
      class="flex items-start gap-2 rounded-xl border border-primary/30 bg-primary-soft/60 px-3 py-2.5 text-sm text-primary"
      role="status"
      aria-live="polite"
    >
      <Check class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {{ copy.demoResult }}
    </p>

    <p class="text-xs leading-relaxed text-muted-strong">{{ copy.privacyNote }}</p>
  </form>
</template>
