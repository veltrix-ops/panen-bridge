/** Smooth scroll Lenis untuk landing, dijalankan lewat ticker GSAP biar sinkron dengan ScrollTrigger. */
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { canScrollAnimate } from './scroll'

export function initSmoothScroll(): () => void {
  if (!canScrollAnimate()) return () => {}

  const lenis = new Lenis({
    anchors: true,
    // scroll di dalam dialog tetap native, halaman di belakangnya tidak ikut digerakkan Lenis
    prevent: (node) => node.nodeName === 'DIALOG',
  })
  lenis.on('scroll', ScrollTrigger.update)

  // ticker GSAP pakai detik, Lenis minta milidetik
  const raf = (time: number) => lenis.raf(time * 1000)
  gsap.ticker.add(raf)

  return () => {
    gsap.ticker.remove(raf)
    lenis.destroy()
  }
}
