import { canScrollAnimate } from './scroll'

/**
 * Animasi pembuka peta, sekali saat halaman dibuka: heksagon menjalar dari tengah,
 * lalu kartu negara naik dari arah pulau. Memakai Web Animations API agar tampilan
 * akhirnya tetap persis CSS statis dan tidak bentrok dengan efek hover.
 */
export function playMapIntro(root: HTMLElement): void {
  if (!canScrollAnimate() || typeof root.animate !== 'function') return

  const hexes = [...root.querySelectorAll<SVGGraphicsElement>('.hx')]
  const points = hexes.map((hex) => {
    const box = hex.getBBox()
    return { hex, x: box.x + box.width / 2, y: box.y + box.height / 2 }
  })
  if (!points.length) return

  // Titik awal: tengah peta yang berwarna (heksagon samar tidak dihitung).
  const solid = points.filter((point) => !point.hex.classList.contains('faint'))
  const middle = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2
  const cx = middle(solid.map((point) => point.x))
  const cy = middle(solid.map((point) => point.y))
  const far = Math.max(...points.map((point) => Math.hypot(point.x - cx, point.y - cy)))

  const SPREAD = 1500
  for (const { hex, x, y } of points) {
    // Sedikit acak supaya tepinya menjalar tidak rata.
    const delay = (Math.hypot(x - cx, y - cy) / far) * SPREAD + Math.random() * 160
    hex.animate(
      [
        { opacity: 0, transform: 'scale(0)' },
        { opacity: 1, transform: 'scale(1.25)', fill: '#2fbf55', offset: 0.6 },
        { offset: 1 },
      ],
      { duration: 520, delay, easing: 'ease-out', fill: 'backwards' },
    )
  }

  const rise = (selector: string, delay: number) => {
    root.querySelector(selector)?.animate(
      [{ opacity: 0, transform: 'translateY(70px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 700, delay, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' },
    )
  }
  ;['Indonesia', 'Singapura', 'Malaysia'].forEach((name, index) => rise(`[data-c="${name}"]`, SPREAD + 200 + index * 220))

  for (const element of root.querySelectorAll('.arc, .leg')) {
    element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: SPREAD + 800, fill: 'backwards' })
  }
}
