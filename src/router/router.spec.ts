import { describe, expect, it } from 'vitest'
import { router } from './index'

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
  '/app/supplier',
  '/app/supplier/requests',
  '/app/supplier/requests/:id',
  '/app/supplier/contributions',
  '/app/supplier/contributions/:id',
  '/app/supplier/batches',
  '/app/supplier/batches/:id',
  '/app/provider',
  '/app/provider/assignments',
  '/app/provider/assignments/:id',
  '/app/provider/requests',
  '/app/provider/requests/:id',
  '/app/provider/bookings',
  '/app/provider/bookings/:id',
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
})
