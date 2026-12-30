/** Test daftar route: semua halaman MVP terdaftar dan role meta-nya benar. */
import { describe, expect, it } from 'vitest'
import { router } from './index'
import { NAV_GROUPS_BY_ROLE } from '../app/navigation'

// kalau nambah atau hapus halaman, update list ini juga
const expectedPaths = [
  '/',
  '/login',
  '/403',
  '/app/buyer',
  '/app/buyer/requests',
  '/app/buyer/requests/create',
  '/app/buyer/requests/:id',
  '/app/buyer/pools/:id',
  '/app/buyer/proof/:id',
  '/app/buyer/partners',
  '/app/buyer/partners/:id',
  '/app/buyer/bookings',
  '/app/buyer/bookings/:id',
  '/app/buyer/chats',
  '/app/buyer/chats/:id',
  '/app/buyer/chats/private',
  '/app/buyer/chats/private/:id',
  '/app/supplier',
  '/app/supplier/requests',
  '/app/supplier/requests/:id',
  '/app/supplier/contributions',
  '/app/supplier/contributions/:id',
  '/app/supplier/batches',
  '/app/supplier/batches/:id',
  '/app/supplier/chats',
  '/app/supplier/chats/:id',
  '/app/supplier/chats/private',
  '/app/supplier/chats/private/:id',
  '/app/provider',
  '/app/provider/assignments',
  '/app/provider/assignments/:id',
  '/app/provider/requests',
  '/app/provider/requests/:id',
  '/app/provider/bookings',
  '/app/provider/bookings/:id',
  '/app/provider/chats',
  '/app/provider/chats/:id',
  '/app/provider/chats/private',
  '/app/provider/chats/private/:id',
  '/app/admin',
]

describe('router template', () => {
  it('registers every MVP route template', () => {
    const registered = router.getRoutes().map((route) => route.path)

    for (const path of expectedPaths) {
      expect(registered, `route ${path} missing`).toContain(path)
    }
  })

  it('protects dashboard routes with role metadata', () => {
    const buyer = router.getRoutes().find((route) => route.path === '/app/buyer')
    expect(buyer?.meta.requiresAuth).toBe(true)
    expect(buyer?.meta.roles).toEqual(['buyer'])

    const supplier = router.getRoutes().find((route) => route.path === '/app/supplier')
    expect(supplier?.meta.roles).toEqual(['supplier'])

    const provider = router.getRoutes().find((route) => route.path === '/app/provider')
    expect(provider?.meta.roles).toEqual(['service_provider'])
  })

  it('keeps private and group chat routes separate and role-scoped', () => {
    const privateBuyer = router
      .getRoutes()
      .find((route) => route.path === '/app/buyer/chats/private')
    const groupSupplier = router
      .getRoutes()
      .find((route) => route.path === '/app/supplier/chats/:id')

    expect(privateBuyer?.meta.roles).toEqual(['buyer'])
    expect(groupSupplier?.meta.roles).toEqual(['supplier'])
    expect(
      NAV_GROUPS_BY_ROLE.buyer
        .find((group) => group.id === 'communication')
        ?.items.map((item) => item.label),
    ).toEqual(['Chat'])
    expect(
      NAV_GROUPS_BY_ROLE.buyer
        .find((group) => group.id === 'communication')
        ?.items[0]?.to,
    ).toBe('/app/buyer/chats')
    for (const role of ['supplier', 'service_provider'] as const) {
      expect(
        NAV_GROUPS_BY_ROLE[role]
          .find((group) => group.id === 'communication')
          ?.items.map((item) => item.label),
      ).toEqual(['Chat'])
    }
  })
})
