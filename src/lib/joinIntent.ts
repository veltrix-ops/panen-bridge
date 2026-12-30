/** State kecil buat landing page: CTA mana pun bisa set role lalu lompat ke form join. */
import { reactive } from 'vue'
import type { AudienceRole } from '../content/landing'

export interface JoinIntent {
  role: AudienceRole | null
}

// reactive global, form join tinggal baca tanpa perlu Pinia
export const joinIntent = reactive<JoinIntent>({ role: null })

// aman dipanggil di environment tanpa window (test/SSR)
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// scroll halus, tapi hormati setting reduced motion
export function scrollToSection(id: string): void {
  if (typeof document === 'undefined') return
  const target = document.getElementById(id)
  if (!target) return
  target.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'start',
  })
}

export function selectRole(role: AudienceRole): void {
  joinIntent.role = role
}

// dipakai tombol CTA: pilih role sekalian antar ke form
export function selectRoleAndScroll(role: AudienceRole): void {
  selectRole(role)
  scrollToSection('join')
}
