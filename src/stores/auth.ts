/* Pinia store auth: user yang sedang login, role, dan home path-nya. */
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Role, SessionUser } from '../../shared/roles'
import { ROLE_HOME } from '../../shared/roles'
import { authService } from '../services/auth'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<SessionUser | null>(null)
  const initialized = ref(false)
  const loading = ref(false)

  const isAuthenticated = computed(() => user.value !== null)
  const role = computed<Role | null>(() => user.value?.role ?? null)
  const homePath = computed(() => (user.value ? ROLE_HOME[user.value.role] : '/login'))

  /* cek session sekali saja kecuali dipaksa; gagal berarti belum login */
  async function fetchMe(force = false): Promise<void> {
    if (initialized.value && !force) return
    loading.value = true
    try {
      const response = await authService.me()
      user.value = response.user
    } catch {
      user.value = null
    } finally {
      initialized.value = true
      loading.value = false
    }
  }

  async function login(email: string, password: string): Promise<SessionUser> {
    const response = await authService.login(email, password)
    user.value = response.user
    initialized.value = true
    return response.user
  }

  /* state lokal tetap dibersihkan walau API logout gagal */
  async function logout(): Promise<void> {
    try {
      await authService.logout()
    } finally {
      user.value = null
      initialized.value = true
    }
  }

  return {
    user,
    initialized,
    loading,
    isAuthenticated,
    role,
    homePath,
    fetchMe,
    login,
    logout,
  }
})
