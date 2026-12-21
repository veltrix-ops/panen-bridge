import type { Role } from '../../shared/roles'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    requiresAuth?: boolean
    guestOnly?: boolean
    roles?: Role[]
  }
}

export {}
