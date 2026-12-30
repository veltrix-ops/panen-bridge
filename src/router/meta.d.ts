/** Nambah tipe field meta route vue-router, dipakai route guard dan layout. */
import type { Role } from '../../shared/roles'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    requiresAuth?: boolean
    guestOnly?: boolean
    roles?: Role[]
    /** Halaman turunan: tanpa sidebar, dengan breadcrumb dan tombol kembali. */
    focus?: boolean
  }
}

export {}
