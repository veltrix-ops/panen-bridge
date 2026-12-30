<script setup lang="ts">
/** Login demo: pilih akun siap pakai atau ketik sendiri. */
import { LogIn } from '@lucide/vue'
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AuthLayout from '../layouts/AuthLayout.vue'
import AppInput from '../components/ui/AppInput.vue'
import { DEMO_ACCOUNTS, DEMO_PASSWORD, ROLE_HOME, ROLE_LABELS } from '../../shared/roles'
import { useAuthStore } from '../stores/auth'
import { ApiError } from '../lib/http'
import { confirmDiscard, useUnsavedGuard } from '../lib/unsaved'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const email = ref(DEMO_ACCOUNTS[0]?.email ?? '')
const password = ref(DEMO_PASSWORD)
const error = ref('')
const fields = ref<Record<string, string>>({})
const submitting = ref(false)

/** Akun demo yang terakhir dipilih; isian dianggap milik pengguna bila berbeda darinya. */
const picked = ref(email.value)
const loggedIn = ref(false)
/* Dirty check buat unsaved guard, dimatiin setelah login sukses. */
const typed = () => !loggedIn.value && (email.value !== picked.value || password.value !== DEMO_PASSWORD)
useUnsavedGuard(typed)

/* Autofill kredensial dari daftar, konfirmasi dulu kalau ada ketikan user. */
async function pickAccount(accountEmail: string) {
  if (typed() && !(await confirmDiscard())) return
  picked.value = accountEmail
  email.value = accountEmail
  password.value = DEMO_PASSWORD
  error.value = ''
  fields.value = {}
}

/* Login lalu redirect. */
async function submit() {
  error.value = ''
  fields.value = {}
  submitting.value = true

  try {
    const user = await auth.login(email.value.trim(), password.value)
    /* Redirect cuma boleh ke path /app, biar nggak jadi open redirect. */
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/app')
      ? route.query.redirect
      : ROLE_HOME[user.role]
    loggedIn.value = true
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
    <div class="grid gap-6 lg:h-full lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:grid-rows-[minmax(0,1fr)]">
      <!-- Daftar akun demo. -->
      <section class="flex min-h-0 flex-col">
        <h1 class="font-display text-2xl font-bold md:text-3xl">Masuk ke area demo</h1>
        <p class="mt-1 text-sm text-muted-strong">Pilih akun sesuai peran yang ingin dilihat.</p>
        <p class="mt-3 rounded-lg bg-primary-soft/60 px-4 py-2.5 text-sm text-primary">
          Password semua akun demo: <span class="font-mono font-semibold">{{ DEMO_PASSWORD }}</span>
        </p>

        <ul
          class="card mt-3 max-h-96 divide-y divide-border overflow-y-auto lg:max-h-none lg:min-h-0"
          aria-label="Akun demo"
          tabindex="0"
        >
          <li v-for="account in DEMO_ACCOUNTS" :key="account.email">
            <button
              type="button"
              class="block w-full px-4 py-3 text-left transition-colors duration-150 hover:bg-primary-soft/40"
              :class="email === account.email ? 'bg-primary-soft/60' : ''"
              :aria-pressed="email === account.email"
              @click="pickAccount(account.email)"
            >
              <span class="flex flex-wrap items-center gap-2">
                <span class="font-semibold">{{ account.actor }}</span>
                <span class="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                  {{ ROLE_LABELS[account.role] }}
                </span>
              </span>
              <span class="block text-sm text-muted-strong">{{ account.description }}</span>
              <span class="block text-xs text-muted">{{ account.email }}</span>
            </button>
          </li>
        </ul>
      </section>

      <!-- Form login. -->
      <section class="card self-start p-6 md:p-8">
        <h2 class="font-display text-xl font-bold">Masuk</h2>
        <p class="mt-1 text-sm text-muted-strong">Gunakan email demo atau ketik sendiri.</p>

        <form class="mt-5 space-y-4" novalidate @submit.prevent="submit">
          <AppInput
            id="login-email"
          placeholder="Contoh: buyer@demo.panenbridge.id"
            v-model="email"
            label="Email"
            type="email"
            autocomplete="username"
            :error="fields.email ?? ''"
          />

          <AppInput
            id="login-password"
          placeholder="Masukkan password"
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

          <button type="submit" class="btn btn-primary !h-11 w-full" :disabled="submitting">
            <LogIn class="size-4" aria-hidden="true" />
            {{ submitting ? 'Memproses…' : 'Masuk' }}
          </button>
        </form>
      </section>
    </div>
  </AuthLayout>
</template>
