/** Guard buat animasi scroll GSAP. */
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

/* Flag biar plugin cuma didaftarin sekali. */
let registered = false

/**
 * True when scroll animation can run. Registers ScrollTrigger lazily, because
 * registering it at import time calls matchMedia, which jsdom does not provide.
 */
export function canScrollAnimate(): boolean {
  if (typeof window.matchMedia !== 'function') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  if (!registered) {
    gsap.registerPlugin(ScrollTrigger)
    registered = true
  }
  return true
}
