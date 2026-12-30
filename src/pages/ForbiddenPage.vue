<script setup lang="ts">
/** Halaman 403 kalau role user nggak cocok sama route. */
import { RouterLink } from 'vue-router'
import { ShieldAlert } from '@lucide/vue'
import AuthLayout from '../layouts/AuthLayout.vue'
import { ROLE_LABELS } from '../../shared/roles'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
</script>

<template>
  <AuthLayout>
    <div class="mx-auto max-w-lg rounded-lg border border-border bg-surface p-6 text-center shadow-card md:p-8">
      <span class="mx-auto flex size-12 items-center justify-center rounded-full bg-warning-soft text-text">
        <ShieldAlert class="size-6" aria-hidden="true" />
      </span>
      <p class="mt-4 text-xs font-semibold tracking-wide text-muted-strong uppercase">403</p>
      <h1 class="mt-1 font-display text-2xl font-bold">Akses ditolak</h1>
      <p class="mt-2 text-sm leading-relaxed text-muted-strong">
        Halaman ini hanya dapat dibuka oleh peran tertentu.
        <template v-if="auth.user">
          Anda masuk sebagai <span class="font-semibold text-text">{{ ROLE_LABELS[auth.user.role] }}</span>.
        </template>
        <template v-else>Anda belum masuk ke akun demo.</template>
      </p>

      <!-- Tombol balik ke dashboard atau ganti akun. -->
      <div class="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <RouterLink
          v-if="auth.user"
          :to="auth.homePath"
          class="inline-flex h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-primary-hover"
        >
          Kembali ke dashboard saya
        </RouterLink>
        <RouterLink
          to="/login"
          class="inline-flex h-11 items-center justify-center rounded-md border border-border px-5 text-sm font-medium text-text hover:bg-bg"
        >
          {{ auth.user ? 'Ganti akun demo' : 'Masuk ke akun demo' }}
        </RouterLink>
      </div>

      <p class="mt-5 text-xs text-muted-strong">
        <RouterLink to="/" class="font-medium text-primary hover:text-primary-hover">
          Kembali ke beranda
        </RouterLink>
      </p>
    </div>
  </AuthLayout>
</template>
