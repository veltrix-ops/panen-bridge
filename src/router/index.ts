/** Semua route app + guard login/role. */
import { createRouter, createWebHistory } from 'vue-router'
import type { RouterHistory } from 'vue-router'
import type { Role } from '../../shared/roles'
import { ROLE_HOME } from '../../shared/roles'
import { useAuthStore } from '../stores/auth'
import AppLayout from '../layouts/AppLayout.vue'

// hormati setting aksesibilitas; aman juga di test tanpa matchMedia.
function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// shortcut meta buat route yang butuh login.
const appMeta = (roles: Role[], title: string) => ({ requiresAuth: true, roles, title })

// factory, biar test bisa pakai memory history.
export function createAppRouter(history: RouterHistory = createWebHistory()) {
  const router = createRouter({
  history,
  // back = posisi lama, hash = scroll ke anchor, selain itu ke atas.
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) {
      return { el: to.hash, behavior: prefersReducedMotion() ? 'auto' : 'smooth' }
    }
    return { top: 0 }
  },
  routes: [
    {
      path: '/',
      name: 'landing',
      component: () => import('../pages/LandingPage.vue'),
      meta: { title: 'Panen Bersama, Tumbuh Merata' },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../pages/LoginPage.vue'),
      meta: { guestOnly: true, title: 'Masuk demo' },
    },
    {
      path: '/403',
      name: 'forbidden',
      component: () => import('../pages/ForbiddenPage.vue'),
      meta: { title: 'Akses ditolak' },
    },
    {
      // area pembeli. meta.focus = halaman detail.
      path: '/app/buyer',
      component: AppLayout,
      meta: appMeta(['buyer'], 'Dashboard pembeli'),
      children: [
        {
          path: '',
          name: 'buyer-dashboard',
          component: () => import('../pages/buyer/BuyerDashboardPage.vue'),
          meta: appMeta(['buyer'], 'Dashboard pembeli'),
        },
        {
          path: 'requests',
          name: 'buyer-requests',
          component: () => import('../pages/buyer/BuyerRequestsPage.vue'),
          meta: appMeta(['buyer'], 'Permintaan pembeli'),
        },
        {
          path: 'requests/create',
          name: 'buyer-request-create',
          component: () => import('../pages/buyer/BuyerRequestCreatePage.vue'),
          meta: appMeta(['buyer'], 'Buat permintaan'),
        },
        {
          path: 'requests/:id',
          name: 'buyer-request-detail',
          component: () => import('../pages/buyer/BuyerRequestDetailPage.vue'),
          meta: { ...appMeta(['buyer'], 'Detail permintaan'), focus: true },
        },
        {
          path: 'pools/:id',
          name: 'buyer-pool-detail',
          component: () => import('../pages/buyer/BuyerPoolDetailPage.vue'),
          meta: { ...appMeta(['buyer'], 'Detail PanenPool'), focus: true },
        },
        {
          path: 'proof/:id',
          name: 'buyer-proof-detail',
          component: () => import('../pages/buyer/BuyerProofDetailPage.vue'),
          meta: { ...appMeta(['buyer'], 'Detail PanenProof'), focus: true },
        },
        {
          path: 'partners',
          name: 'buyer-partners',
          component: () => import('../pages/buyer/BuyerPartnersPage.vue'),
          meta: appMeta(['buyer'], 'Mitra layanan'),
        },
        {
          path: 'partners/:id',
          name: 'buyer-partner-detail',
          component: () => import('../pages/buyer/BuyerPartnerDetailPage.vue'),
          meta: { ...appMeta(['buyer'], 'Detail mitra layanan'), focus: true },
        },
        {
          path: 'bookings',
          name: 'buyer-bookings',
          component: () => import('../pages/buyer/BuyerBookingsPage.vue'),
          meta: appMeta(['buyer'], 'Booking layanan'),
        },
        {
          path: 'bookings/:id',
          name: 'buyer-booking-detail',
          component: () => import('../pages/buyer/BuyerBookingDetailPage.vue'),
          meta: { ...appMeta(['buyer'], 'Detail booking'), focus: true },
        },
        {
          path: 'chats',
          name: 'buyer-chats',
          component: () => import('../pages/chat/ChatListPage.vue'),
          meta: appMeta(['buyer'], 'Chat grup'),
        },
        {
          path: 'chats/private',
          name: 'buyer-private-chats',
          component: () => import('../pages/chat/ChatListPage.vue'),
          meta: appMeta(['buyer'], 'Chat pribadi'),
        },
        {
          path: 'chats/private/:id',
          name: 'buyer-private-chat-detail',
          component: () => import('../pages/chat/ChatDetailPage.vue'),
          meta: { ...appMeta(['buyer'], 'Chat pribadi'), focus: true },
        },
        {
          path: 'chats/:id',
          name: 'buyer-chat-detail',
          component: () => import('../pages/chat/ChatDetailPage.vue'),
          meta: { ...appMeta(['buyer'], 'Percakapan'), focus: true },
        },
        {
          path: 'history',
          name: 'buyer-history',
          component: () => import('../pages/buyer/BuyerHistoryPage.vue'),
          meta: appMeta(['buyer'], 'Riwayat pembeli'),
        },
        {
          path: 'history/reviews',
          name: 'buyer-reviews',
          component: () => import('../pages/buyer/BuyerReviewsPage.vue'),
          meta: { ...appMeta(['buyer'], 'Tinjau ulasan'), focus: true },
        },
      ],
    },
    {
      // area pemasok.
      path: '/app/supplier',
      component: AppLayout,
      meta: appMeta(['supplier'], 'Dashboard pemasok'),
      children: [
        {
          path: '',
          name: 'supplier-dashboard',
          component: () => import('../pages/supplier/SupplierDashboardPage.vue'),
          meta: appMeta(['supplier'], 'Dashboard pemasok'),
        },
        {
          path: 'requests',
          name: 'supplier-requests',
          component: () => import('../pages/supplier/SupplierRequestsPage.vue'),
          meta: appMeta(['supplier'], 'Cari permintaan'),
        },
        {
          path: 'requests/:id',
          name: 'supplier-request-detail',
          component: () => import('../pages/supplier/SupplierRequestDetailPage.vue'),
          meta: { ...appMeta(['supplier'], 'Detail permintaan'), focus: true },
        },
        {
          path: 'contributions',
          name: 'supplier-contributions',
          component: () => import('../pages/supplier/SupplierContributionsPage.vue'),
          meta: appMeta(['supplier'], 'Kontribusi saya'),
        },
        {
          path: 'contributions/:id',
          name: 'supplier-contribution-detail',
          component: () => import('../pages/supplier/SupplierContributionDetailPage.vue'),
          meta: { ...appMeta(['supplier'], 'Detail kontribusi'), focus: true },
        },
        {
          path: 'batches',
          name: 'supplier-batches',
          component: () => import('../pages/supplier/SupplierBatchesPage.vue'),
          meta: appMeta(['supplier'], 'Batch & QC'),
        },
        {
          path: 'batches/:id',
          name: 'supplier-batch-detail',
          component: () => import('../pages/supplier/SupplierBatchDetailPage.vue'),
          meta: { ...appMeta(['supplier'], 'Detail batch'), focus: true },
        },
        {
          path: 'chats',
          name: 'supplier-chats',
          component: () => import('../pages/chat/ChatListPage.vue'),
          meta: appMeta(['supplier'], 'Chat grup'),
        },
        {
          path: 'chats/private',
          name: 'supplier-private-chats',
          component: () => import('../pages/chat/ChatListPage.vue'),
          meta: appMeta(['supplier'], 'Chat pribadi'),
        },
        {
          path: 'chats/private/:id',
          name: 'supplier-private-chat-detail',
          component: () => import('../pages/chat/ChatDetailPage.vue'),
          meta: { ...appMeta(['supplier'], 'Chat pribadi'), focus: true },
        },
        {
          path: 'chats/:id',
          name: 'supplier-chat-detail',
          component: () => import('../pages/chat/ChatDetailPage.vue'),
          meta: { ...appMeta(['supplier'], 'Percakapan'), focus: true },
        },
        {
          path: 'history',
          name: 'supplier-history',
          component: () => import('../pages/supplier/SupplierHistoryPage.vue'),
          meta: appMeta(['supplier'], 'Riwayat pemasok'),
        },
      ],
    },
    {
      // area mitra layanan.
      path: '/app/provider',
      component: AppLayout,
      meta: appMeta(['service_provider'], 'Dashboard mitra layanan'),
      children: [
        {
          path: '',
          name: 'provider-dashboard',
          component: () => import('../pages/provider/ProviderDashboardPage.vue'),
          meta: appMeta(['service_provider'], 'Dashboard mitra layanan'),
        },
        {
          path: 'assignments',
          name: 'provider-assignments',
          redirect: '/app/provider/requests',
        },
        {
          path: 'assignments/:id',
          name: 'provider-assignment-detail',
          component: () => import('../pages/provider/ProviderAssignmentDetailPage.vue'),
          meta: { ...appMeta(['service_provider'], 'Detail penugasan'), focus: true },
        },
        {
          path: 'requests',
          name: 'provider-requests',
          component: () => import('../pages/provider/ProviderRequestsPage.vue'),
          meta: appMeta(['service_provider'], 'Permintaan layanan'),
        },
        {
          path: 'requests/:id',
          name: 'provider-request-detail',
          component: () => import('../pages/provider/ProviderRequestDetailPage.vue'),
          meta: { ...appMeta(['service_provider'], 'Detail permintaan layanan'), focus: true },
        },
        {
          path: 'bookings',
          name: 'provider-bookings',
          component: () => import('../pages/provider/ProviderBookingsPage.vue'),
          meta: appMeta(['service_provider'], 'Booking'),
        },
        {
          path: 'bookings/:id',
          name: 'provider-booking-detail',
          component: () => import('../pages/provider/ProviderBookingDetailPage.vue'),
          meta: { ...appMeta(['service_provider'], 'Detail booking'), focus: true },
        },
        {
          path: 'chats',
          name: 'provider-chats',
          component: () => import('../pages/chat/ChatListPage.vue'),
          meta: appMeta(['service_provider'], 'Chat grup'),
        },
        {
          path: 'chats/private',
          name: 'provider-private-chats',
          component: () => import('../pages/chat/ChatListPage.vue'),
          meta: appMeta(['service_provider'], 'Chat pribadi'),
        },
        {
          path: 'chats/private/:id',
          name: 'provider-private-chat-detail',
          component: () => import('../pages/chat/ChatDetailPage.vue'),
          meta: { ...appMeta(['service_provider'], 'Chat pribadi'), focus: true },
        },
        {
          path: 'chats/:id',
          name: 'provider-chat-detail',
          component: () => import('../pages/chat/ChatDetailPage.vue'),
          meta: { ...appMeta(['service_provider'], 'Percakapan'), focus: true },
        },
        {
          path: 'history',
          name: 'provider-history',
          component: () => import('../pages/provider/ProviderHistoryPage.vue'),
          meta: appMeta(['service_provider'], 'Riwayat mitra layanan'),
        },
      ],
    },
    {
      // profil, bisa diakses semua role.
      path: '/app/profile',
      component: AppLayout,
      meta: appMeta(
        ['buyer', 'supplier', 'service_provider', 'admin'],
        'Profil pengguna',
      ),
      children: [
        {
          path: '',
          name: 'profile-me',
          component: () => import('../pages/profile/UserProfilePage.vue'),
          meta: appMeta(
            ['buyer', 'supplier', 'service_provider', 'admin'],
            'Profil saya',
          ),
        },
        {
          path: ':userId',
          name: 'profile-detail',
          component: () => import('../pages/profile/UserProfilePage.vue'),
          meta: { ...appMeta(
            ['buyer', 'supplier', 'service_provider', 'admin'],
            'Profil pengguna',
          ), focus: true },
        },
      ],
    },
    {
      // area admin.
      path: '/app/admin',
      component: AppLayout,
      meta: appMeta(['admin'], 'Ringkasan admin'),
      children: [
        {
          path: '',
          name: 'admin-overview',
          component: () => import('../pages/admin/AdminOverviewPage.vue'),
          meta: appMeta(['admin'], 'Ringkasan admin'),
        },
      ],
    },
    {
      // catch-all 404, taruh paling bawah.
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../pages/NotFoundPage.vue'),
      meta: { title: 'Halaman tidak ditemukan' },
    },
  ],
  })

  // guard: cek sesi, redirect ke login / 403 / home role.
  router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.fetchMe()

  if (to.meta.requiresAuth) {
    if (!auth.user) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }

    const allowed = to.meta.roles
    if (allowed && allowed.length > 0 && !allowed.includes(auth.user.role)) {
      return { name: 'forbidden' }
    }
  }

  if (to.meta.guestOnly && auth.user) {
    return ROLE_HOME[auth.user.role]
  }

  return true
  })

  // judul tab ikut halaman.
  router.afterEach((to) => {
    const title = to.meta.title
    document.title = `PanenBridge — ${title ?? 'Panen Bersama, Tumbuh Merata'}`
  })

  return router
}

export const router = createAppRouter()
