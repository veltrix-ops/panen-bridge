import { reactive } from 'vue'
import type { AudienceRole } from '../content/landing'

export interface JoinIntent {
  role: AudienceRole | null
}

export const joinIntent = reactive<JoinIntent>({ role: null })

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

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

export function selectRoleAndScroll(role: AudienceRole): void {
  selectRole(role)
  scrollToSection('join')
}
