<script setup lang="ts">
import { KeyRound, LogIn, ShieldCheck } from '@lucide/vue'
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AuthLayout from '../layouts/AuthLayout.vue'
import AppInput from '../components/ui/AppInput.vue'
import { DEMO_ACCOUNTS, DEMO_PASSWORD, ROLE_HOME, ROLE_LABELS } from '../../shared/roles'
import { useAuthStore } from '../stores/auth'
import DemoTag from '../components/ui/DemoTag.vue'
import { ApiError } from '../lib/http'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const email = ref(DEMO_ACCOUNTS[0]?.email ?? '')
const password = ref(DEMO_PASSWORD)
const error = ref('')
const fields = ref<Record<string, string>>({})
const submitting = ref(false)

function pickAccount(accountEmail: string) {
  email.value = accountEmail
  password.value = DEMO_PASSWORD
  error.value = ''
  fields.value = {}
}

async function submit() {
  error.value = ''
  fields.value = {}
  submitting.value = true

  try {
    const user = await auth.login(email.value.trim(), password.value)
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/app')
      ? route.query.redirect
      : ROLE_HOME[user.role]
    await router.push(redirect)
  } catch (err) {
    if (err instanceof ApiError) {
      error.value = err.message
      fields.value = err.fields ?? {}
    } else {
      error.value = 'Gagal masuk. Coba lagi.'
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <AuthLayout>
    <div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <section>
        <div class="flex items-center gap-2">
          <DemoTag label="Login demo" />
        </div>
        <h1 class="mt-4 font-display text-3xl font-bold md:text-4xl">Masuk ke area demo</h1>
        <p class="mt-3 max-w-xl text-sm leading-relaxed text-muted-strong md:text-base">
          Pilih salah satu akun demo di bawah untuk melihat dashboard sesuai peran. Autentikasi ini
          memakai sesi nyata di server lokal, tetapi akun dan datanya adalah data demo — bukan akun produksi.
        </p>

        <div class="mt-6 rounded-lg border border-border bg-surface">
          <div class="flex items-center gap-2 border-b border-border px-4 py-3">
            <KeyRound class="size-4 text-primary" aria-hidden="true" />
            <p class="text-sm font-semibold">Akun demo tersedia</p>
          </div>
          <ul class="divide-y divide-border">
            <li v-for="account in DEMO_ACCOUNTS" :key="account.email">
              <button
                type="button"
                class="flex w-full flex-col gap-0.5 px-4 py-3 text-left transition-colors duration-150 hover:bg-primary-soft/40"
                @click="pickAccount(account.email)"
              >
                <span class="flex flex-wrap items-center gap-2">
                  <span class="text-sm font-semibold">{{ account.actor }}</span>
                  <span class="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                    {{ ROLE_LABELS[account.role] }}
                  </span>
                </span>
                <span class="text-xs text-muted-strong">{{ account.description }}</span>
                <span class="mt-0.5 font-mono text-xs text-muted-strong">{{ account.email }}</span>
              </button>
            </li>
          </ul>
          <p class="border-t border-border px-4 py-2.5 text-xs text-muted-strong">
            Password semua akun demo: <span class="font-mono font-semibold text-text">{{ DEMO_PASSWORD }}</span>
          </p>
        </div>
      </section>

      <section class="rounded-lg border border-border bg-surface p-6 shadow-card md:p-8">
        <h2 class="font-display text-xl font-bold">Masuk</h2>
        <p class="mt-1 text-sm text-muted-strong">Gunakan email demo atau ketik sendiri.</p>

        <form class="mt-5 space-y-4" novalidate @submit.prevent="submit">
          <AppInput
            id="login-email"
            v-model="email"
            label="Email"
            type="email"
            autocomplete="username"
            :error="fields.email ?? ''"
          />

          <AppInput
            id="login-password"
            v-model="password"
            label="Password"
            type="password"
            autocomplete="current-password"
            :error="fields.password ?? ''"
          />

          <p
            v-if="error"
            class="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger"
            role="alert"
          >
            {{ error }}
          </p>

          <button
            type="submit"
            class="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60"
            :disabled="submitting"
          >
            <LogIn class="size-4" aria-hidden="true" />
            {{ submitting ? 'Memproses…' : 'Masuk' }}
          </button>
        </form>

        <p class="mt-5 flex gap-2 rounded-md border border-border bg-bg p-3 text-xs leading-relaxed text-muted-strong">
          <ShieldCheck class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          Sesi disimpan di cookie httpOnly. Tidak ada data produksi; seluruh aktor bersifat fiktif.
        </p>
      </section>
    </div>
  </AuthLayout>
</template>
