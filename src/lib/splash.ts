/** Keluarkan splash logo: logo terbang ke posisinya di navbar sambil halaman fade in. */

/** Logo minimal tampil selama ini sejak halaman dibuka, agar fade in-nya sempat terlihat. */
const MIN_VISIBLE_MS = 900
const TIMING: KeyframeAnimationOptions = { duration: 800, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' }

export function dismissSplash() {
  const splash = document.getElementById('splash')
  const logo = splash?.querySelector('img')
  if (!splash || !logo) return
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduced || !logo.animate) return splash.remove()

  setTimeout(() => {
    const target = document.querySelector<HTMLElement>('header img[src^="/images/logo"]')
    const from = logo.getBoundingClientRect()
    const to = target?.getBoundingClientRect()
    splash.style.pointerEvents = 'none'
    splash.animate([{ backgroundColor: '#fafafa' }, { backgroundColor: 'rgb(250 250 250 / 0)' }], TIMING)

    // Halaman tanpa logo di header: cukup memudar.
    let move: Keyframe[] = [{ opacity: 1 }, { opacity: 0 }]
    if (target && to?.width) {
      const x = to.left + to.width / 2 - (from.left + from.width / 2)
      const y = to.top + to.height / 2 - (from.top + from.height / 2)
      move = [{ transform: 'none' }, { transform: `translate(${x}px, ${y}px) scale(${to.width / from.width})` }]
      target.style.visibility = 'hidden' // jangan sampai ada dua logo selama terbang
    }

    const done = () => {
      if (target) target.style.visibility = ''
      splash.remove()
    }
    logo.animate(move, TIMING).finished.then(done, done)
  }, Math.max(MIN_VISIBLE_MS - performance.now(), 0))
}
