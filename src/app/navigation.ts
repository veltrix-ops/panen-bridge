/** Sumber tunggal menu sidebar per role; dipakai layout dan breadcrumb. */
import type { Component } from 'vue'
import {
  Briefcase,
  CalendarCheck2,
  ChartNoAxesCombined,
  ClipboardList,
  History,
  LayoutDashboard,
  ListChecks,
  MessageSquare,
  PackageCheck,
  Search,
  UserRound,
  FileText,
} from '@lucide/vue'
import type { Role } from '../../shared/roles'

export interface AppNavItem {
  label: string
  to: string
  exact?: boolean
  icon: Component
  description?: string
  /** Turunan menu; induk hanya membuka/menutup daftar. */
  children?: { label: string; to: string }[]
}

export interface AppNavGroup {
  id: string
  label: string
  items: AppNavItem[]
}

/** menu dikelompokkan per section */
export const NAV_GROUPS_BY_ROLE: Record<Role, AppNavGroup[]> = {
  buyer: [
    {
      id: 'overview',
      label: 'Utama',
      items: [{ label: 'Dashboard', to: '/app/buyer', exact: true, icon: LayoutDashboard }],
    },
    {
      id: 'transactions',
      label: 'Transaksi',
      items: [
        {
          label: 'Permintaan',
          to: '/app/buyer/requests',
          icon: ClipboardList,
          children: [
            { label: 'Daftar permintaan', to: '/app/buyer/requests' },
            { label: 'Buat permintaan', to: '/app/buyer/requests/create' },
          ],
        },
        {
          label: 'Layanan',
          to: '/app/buyer/partners',
          icon: Briefcase,
          children: [
            { label: 'Mitra layanan', to: '/app/buyer/partners' },
            { label: 'Booking', to: '/app/buyer/bookings' },
          ],
        },
      ],
    },
    {
      id: 'communication',
      label: 'Komunikasi',
      items: [{ label: 'Chat', to: '/app/buyer/chats', icon: MessageSquare }],
    },
    {
      id: 'account',
      label: 'Akun',
      items: [
        { label: 'Riwayat', to: '/app/buyer/history', icon: History },
        { label: 'Profil', to: '/app/profile', exact: true, icon: UserRound },
      ],
    },
  ],
  supplier: [
    {
      id: 'overview',
      label: 'Pasar',
      items: [
        { label: 'Dashboard', to: '/app/supplier', exact: true, icon: LayoutDashboard },
        { label: 'Cari permintaan', to: '/app/supplier/requests', icon: Search },
      ],
    },
    {
      id: 'transactions',
      label: 'Transaksi',
      items: [
        { label: 'Kontribusi saya', to: '/app/supplier/contributions', icon: ListChecks },
        { label: 'Batch dan mutu', to: '/app/supplier/batches', icon: PackageCheck },
      ],
    },
    {
      id: 'communication',
      label: 'Komunikasi',
      items: [{ label: 'Chat', to: '/app/supplier/chats', icon: MessageSquare }],
    },
    {
      id: 'account',
      label: 'Akun',
      items: [
        { label: 'Riwayat', to: '/app/supplier/history', icon: History },
        { label: 'Profil', to: '/app/profile', exact: true, icon: UserRound },
      ],
    },
  ],
  service_provider: [
    {
      id: 'overview',
      label: 'Operasional',
      items: [
        {
          label: 'Dashboard',
          to: '/app/provider',
          exact: true,
          icon: LayoutDashboard,
        },
      ],
    },
    {
      id: 'services',
      label: 'Layanan',
      items: [
        {
          label: 'Permintaan layanan',
          to: '/app/provider/requests',
          icon: FileText,
        },
        {
          label: 'Booking',
          to: '/app/provider/bookings',
          icon: CalendarCheck2,
        },
      ],
    },
    {
      id: 'communication',
      label: 'Komunikasi',
      items: [{ label: 'Chat', to: '/app/provider/chats', icon: MessageSquare }],
    },
    {
      id: 'account',
      label: 'Akun',
      items: [
        {
          label: 'Riwayat',
          to: '/app/provider/history',
          icon: History,
        },
        {
          label: 'Profil',
          to: '/app/profile',
          exact: true,
          icon: UserRound,
        },
      ],
    },
  ],
  admin: [
    {
      id: 'platform',
      label: 'Platform',
      items: [
        {
          label: 'Ringkasan',
          to: '/app/admin',
          exact: true,
          icon: ChartNoAxesCombined,
        },
      ],
    },
  ],
}

/** versi datar tanpa grup, buat lookup */
const flatten = (role: Role): AppNavItem[] =>
  NAV_GROUPS_BY_ROLE[role].flatMap((group) => group.items)

export const NAV_BY_ROLE: Record<Role, AppNavItem[]> = {
  buyer: flatten('buyer'),
  supplier: flatten('supplier'),
  service_provider: flatten('service_provider'),
  admin: flatten('admin'),
}
