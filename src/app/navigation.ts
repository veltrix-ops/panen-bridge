import type { Component } from 'vue'
import {
  CalendarCheck2,
  ChartNoAxesCombined,
  ClipboardList,
  History,
  LayoutDashboard,
  ListChecks,
  MessageSquare,
  PackageCheck,
  Search,
  Store,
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
}

export interface AppNavGroup {
  id: string
  label: string
  items: AppNavItem[]
}

export interface AppPrimaryAction {
  label: string
  to: string
}

export const NAV_GROUPS_BY_ROLE: Record<Role, AppNavGroup[]> = {
  buyer: [
    {
      id: 'overview',
      label: 'Ringkasan',
      items: [
        {
          label: 'Dashboard',
          to: '/app/buyer',
          exact: true,
          icon: LayoutDashboard,
          description: 'Tindakan dan transaksi aktif',
        },
        {
          label: 'Permintaan (RFQ)',
          to: '/app/buyer/requests',
          icon: ClipboardList,
          description: 'Semua permintaan pembelian',
        },
      ],
    },
    {
      id: 'sourcing',
      label: 'Pengadaan',
      items: [
        {
          label: 'Mitra layanan',
          to: '/app/buyer/partners',
          icon: Store,
          description: 'Direktori penyedia layanan',
        },
        {
          label: 'Booking layanan',
          to: '/app/buyer/bookings',
          icon: CalendarCheck2,
          description: 'Jadwal dan laporan layanan',
        },
      ],
    },
    {
      id: 'communication',
      label: 'Komunikasi',
      items: [
        {
          label: 'Chat',
          to: '/app/buyer/chats',
          icon: MessageSquare,
          description: 'Percakapan per transaksi',
        },
      ],
    },
    {
      id: 'account',
      label: 'Akun',
      items: [
        {
          label: 'Riwayat',
          to: '/app/buyer/history',
          icon: History,
          description: 'Transaksi selesai dan rating',
        },
        {
          label: 'Profil',
          to: '/app/profile',
          exact: true,
          icon: UserRound,
          description: 'Identitas dan reputasi',
        },
      ],
    },
  ],
  supplier: [
    {
      id: 'overview',
      label: 'Pasar',
      items: [
        {
          label: 'Dashboard',
          to: '/app/supplier',
          exact: true,
          icon: LayoutDashboard,
          description: 'Peluang dan tindakan',
        },
        {
          label: 'Cari permintaan',
          to: '/app/supplier/requests',
          icon: Search,
          description: 'RFQ terbuka yang cocok',
        },
      ],
    },
    {
      id: 'transactions',
      label: 'Transaksi',
      items: [
        {
          label: 'Kontribusi saya',
          to: '/app/supplier/contributions',
          icon: ListChecks,
          description: 'Penawaran dan komitmen',
        },
        {
          label: 'Batch & QC',
          to: '/app/supplier/batches',
          icon: PackageCheck,
          description: 'Pengiriman dan hasil mutu',
        },
      ],
    },
    {
      id: 'communication',
      label: 'Komunikasi',
      items: [
        {
          label: 'Chat',
          to: '/app/supplier/chats',
          icon: MessageSquare,
          description: 'Percakapan transaksi',
        },
      ],
    },
    {
      id: 'account',
      label: 'Akun',
      items: [
        {
          label: 'Riwayat',
          to: '/app/supplier/history',
          icon: History,
          description: 'Transaksi selesai dan rating',
        },
        {
          label: 'Profil',
          to: '/app/profile',
          exact: true,
          icon: UserRound,
          description: 'Profil pemasok',
        },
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
          description: 'Penugasan dan pekerjaan aktif',
        },
        {
          label: 'Penugasan',
          to: '/app/provider/assignments',
          icon: ClipboardList,
          description: 'Penugasan dari RFQ Buyer',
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
          description: 'Kebutuhan yang perlu di-quote',
        },
        {
          label: 'Booking',
          to: '/app/provider/bookings',
          icon: CalendarCheck2,
          description: 'Pekerjaan terjadwal dan laporan',
        },
      ],
    },
    {
      id: 'communication',
      label: 'Komunikasi',
      items: [
        {
          label: 'Chat',
          to: '/app/provider/chats',
          icon: MessageSquare,
          description: 'Percakapan transaksi',
        },
      ],
    },
    {
      id: 'account',
      label: 'Akun',
      items: [
        {
          label: 'Riwayat',
          to: '/app/provider/history',
          icon: History,
          description: 'Layanan selesai dan rating',
        },
        {
          label: 'Profil',
          to: '/app/profile',
          exact: true,
          icon: UserRound,
          description: 'Profil perusahaan',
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
          description: 'Monitoring pengguna dan transaksi',
        },
      ],
    },
  ],
}

export const NAV_BY_ROLE: Record<Role, AppNavItem[]> = {
  buyer: NAV_GROUPS_BY_ROLE.buyer.flatMap((group) => group.items),
  supplier: NAV_GROUPS_BY_ROLE.supplier.flatMap((group) => group.items),
  service_provider: NAV_GROUPS_BY_ROLE.service_provider.flatMap((group) => group.items),
  admin: NAV_GROUPS_BY_ROLE.admin.flatMap((group) => group.items),
}

export const PRIMARY_ACTION_BY_ROLE: Partial<Record<Role, AppPrimaryAction>> = {
  buyer: { label: 'Buat permintaan', to: '/app/buyer/requests/create' },
}

export const ROLE_WORKSPACE_LABEL: Record<Role, string> = {
  buyer: 'Ruang kerja pembeli',
  supplier: 'Ruang kerja pemasok',
  service_provider: 'Ruang kerja mitra layanan',
  admin: 'Ruang kerja admin',
}
