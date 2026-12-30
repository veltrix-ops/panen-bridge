/** Bikin breadcrumb dari path + menu navigasi per role. */
import type { Role } from '../../shared/roles'
import { NAV_BY_ROLE } from './navigation'

export interface Crumb {
  label: string
  to: string
}

/** halaman dashboard tiap role */
const HOME: Record<Role, string> = {
  buyer: '/app/buyer',
  supplier: '/app/supplier',
  service_provider: '/app/provider',
  admin: '/app/admin',
}

/** Halaman turunan yang induknya bukan sekadar segmen pertama URL. */
const SECTION_ALIAS: Record<string, string> = { pools: 'requests', proof: 'requests', assignments: 'requests' }

/** Dashboard › Menu › Halaman saat ini. Semua crumb dapat diklik. */
/** pools/proof/assignments numpang di menu Permintaan lewat SECTION_ALIAS */
export function buildBreadcrumbs(role: Role, path: string, title: string): Crumb[] {
  const home = HOME[role]
  const crumbs: Crumb[] = [{ label: 'Dashboard', to: home }]
  if (path === home) return crumbs

  if (path.startsWith('/app/profile')) return [...crumbs, { label: 'Profil', to: path }]

  const segment = path.slice(home.length + 1).split('/')[0] ?? ''
  const sectionPath = `${home}/${SECTION_ALIAS[segment] ?? segment}`
  const pages = NAV_BY_ROLE[role].flatMap((item) => item.children ?? [item])
  const section = pages.find((item) => item.to === sectionPath)
  if (section) crumbs.push({ label: section.label, to: section.to })
  if (path !== sectionPath) {
    const own = pages.find((item) => item.to === path)
    crumbs.push({ label: own?.label ?? title, to: path })
  }
  return crumbs
}
