import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { formatNumber } from './format'

let registered = false
const EASE = 'power3.out'

function canAnimate(): boolean {
  // ScrollTrigger needs matchMedia; environments without it (e.g. jsdom) get the static page.
  if (typeof window.matchMedia !== 'function') return false
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Scroll motion for the landing page. Returns a cleanup function.
 * Sections cross-fade into each other on scroll, numbers count up from 0,
 * and the timeline line fills as the user scrolls, lighting each dot.
 */
export function initLandingMotion(root: HTMLElement): () => void {
  if (!canAnimate()) return () => {}
  if (!registered) {
    gsap.registerPlugin(ScrollTrigger)
    registered = true
  }

  const ctx = gsap.context(() => {
    // Section transitions: each section eases in as it enters. The pinned stepper section is excluded,
    // because a transform on an ancestor breaks position: fixed used by the pin.
    gsap.utils.toArray<HTMLElement>('main > section:not(#top):not(#how-it-works), footer').forEach((section) => {
      gsap.fromTo(
        section,
        { autoAlpha: 0.3, y: 80 },
        {
          autoAlpha: 1,
          y: 0,
          ease: 'none',
          scrollTrigger: { trigger: section, start: 'top 96%', end: 'top 55%', scrub: true },
        },
      )
    })

    gsap.fromTo(
      '[data-hero-bg]',
      { scale: 1.08 },
      {
        scale: 1,
        ease: 'none',
        scrollTrigger: { trigger: '#top', start: 'top top', end: 'bottom top', scrub: true },
      },
    )

    // Counters: count from 0 to the demo value when they scroll into view.
    gsap.utils.toArray<HTMLElement>('[data-count]').forEach((el) => {
      const target = Number(el.dataset.count ?? 0)
      const suffix = el.dataset.suffix ?? ''
      const counter = { value: 0 }
      el.textContent = `${formatNumber(0)}${suffix}`
      gsap.to(counter, {
        value: target,
        duration: 1.8,
        ease: 'power2.out',
        onUpdate: () => {
          el.textContent = `${formatNumber(Math.round(counter.value))}${suffix}`
        },
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      })
    })

    gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
      gsap.fromTo(
        el,
        { autoAlpha: 0, y: 32 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 1,
          ease: EASE,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        },
      )
    })

    gsap.utils.toArray<HTMLElement>('[data-reveal-group]').forEach((group) => {
      gsap.fromTo(
        group.children,
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.9,
          ease: EASE,
          stagger: 0.12,
          scrollTrigger: { trigger: group, start: 'top 85%', once: true },
        },
      )
    })

    // Timeline: the line fills with scroll; each item and its dot activate as the line reaches them.
    gsap.utils.toArray<HTMLElement>('[data-timeline]').forEach((timeline) => {
      const line = timeline.querySelector<HTMLElement>('[data-timeline-line]')
      if (line) {
        gsap.fromTo(
          line,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            transformOrigin: 'top',
            scrollTrigger: { trigger: timeline, start: 'top 75%', end: 'bottom 65%', scrub: true },
          },
        )
      }

      timeline.querySelectorAll<HTMLElement>('[data-timeline-item]').forEach((item) => {
        const dot = item.querySelector<HTMLElement>('[data-dot]')
        const trigger = { trigger: item, start: 'top 70%', once: true }
        gsap.fromTo(item, { autoAlpha: 0.2, x: -12 }, { autoAlpha: 1, x: 0, duration: 0.8, ease: EASE, scrollTrigger: trigger })
        // Points appear one by one as they scroll into view, like the module above them.
        item.querySelectorAll<HTMLElement>('[data-point]').forEach((point) => {
          gsap.fromTo(point, { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.7, ease: EASE, scrollTrigger: { trigger: point, start: 'top 90%', once: true } })
        })
        if (dot) {
          gsap.fromTo(
            dot,
            { backgroundColor: '#e2d9c8', scale: 0.6 },
            { backgroundColor: '#166534', scale: 1, duration: 0.6, ease: 'back.out(2)', scrollTrigger: trigger },
          )
        }
      })
    })
  }, root)

  return () => ctx.revert()
}
