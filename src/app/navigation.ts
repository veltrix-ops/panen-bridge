import type { Role } from '../../shared/roles'

export interface AppNavItem {
  label: string
  to: string
  exact?: boolean
}

export const NAV_BY_ROLE: Record<Role, AppNavItem[]> = {
  buyer: [
    { label: 'Dashboard', to: '/app/buyer', exact: true },
    { label: 'Permintaan (RFQ)', to: '/app/buyer/requests' },
    { label: 'Buat permintaan', to: '/app/buyer/requests/create' },
    { label: 'Mitra layanan', to: '/app/buyer/partners' },
    { label: 'Booking layanan', to: '/app/buyer/bookings' },
    { label: 'Chat', to: '/app/buyer/chats' },
    { label: 'Riwayat', to: '/app/buyer/history' },
    { label: 'Profil', to: '/app/profile' },
  ],
  supplier: [
    { label: 'Dashboard', to: '/app/supplier', exact: true },
    { label: 'Cari permintaan', to: '/app/supplier/requests' },
    { label: 'Kontribusi saya', to: '/app/supplier/contributions' },
    { label: 'Batch & QC', to: '/app/supplier/batches' },
    { label: 'Chat', to: '/app/supplier/chats' },
    { label: 'Riwayat', to: '/app/supplier/history' },
    { label: 'Profil', to: '/app/profile' },
  ],
  service_provider: [
    { label: 'Dashboard', to: '/app/provider', exact: true },
    { label: 'Penugasan', to: '/app/provider/assignments' },
    { label: 'Permintaan layanan', to: '/app/provider/requests' },
    { label: 'Booking', to: '/app/provider/bookings' },
    { label: 'Riwayat', to: '/app/provider/history' },
    { label: 'Profil', to: '/app/profile' },
  ],
  admin: [{ label: 'Ringkasan', to: '/app/admin', exact: true }],
}
