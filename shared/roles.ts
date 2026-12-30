/** Definisi role, label UI, landing page per role, dan akun demo. Dipakai server dan client. */
export type Role = 'buyer' | 'supplier' | 'service_provider' | 'admin'

export interface SessionUser {
  id: string
  name: string
  email: string
  role: Role
}

/* Label role yang tampil di UI. */
export const ROLE_LABELS: Record<Role, string> = {
  buyer: 'Pembeli',
  supplier: 'Pemasok',
  service_provider: 'Mitra Layanan',
  admin: 'Admin',
}

/* Redirect tujuan setelah login. */
export const ROLE_HOME: Record<Role, string> = {
  buyer: '/app/buyer',
  supplier: '/app/supplier',
  service_provider: '/app/provider',
  admin: '/app/admin',
}

export interface DemoAccount {
  email: string
  role: Role
  actor: string
  description: string
}

export const DEMO_PASSWORD = 'Demo1234!'

/** Akun demo — nama fiktif, label Demo Data. Sama dengan database/seed.sql. */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: 'buyer@demo.panenbridge.id',
    role: 'buyer',
    actor: 'Nusantara Fresh Export',
    description: 'Membuat RFQ dan memantau pool',
  },
  {
    email: 'tani.makmur@demo.panenbridge.id',
    role: 'supplier',
    actor: 'Tani Makmur',
    description: 'Kontribusi 500 kg',
  },
  {
    email: 'sejahtera@demo.panenbridge.id',
    role: 'supplier',
    actor: 'Kelompok Tani Sejahtera',
    description: 'Kontribusi 700 kg',
  },
  {
    email: 'agro.mandiri@demo.panenbridge.id',
    role: 'supplier',
    actor: 'Koperasi Agro Mandiri',
    description: 'Kontribusi 800 kg',
  },
  {
    email: 'qc@demo.panenbridge.id',
    role: 'service_provider',
    actor: 'FreshCheck QC Services',
    description: 'QC Inspection',
  },
  {
    email: 'hub@demo.panenbridge.id',
    role: 'service_provider',
    actor: 'AgroHub Collection Center',
    description: 'Collection Hub dan Packing House',
  },
  {
    email: 'logistik@demo.panenbridge.id',
    role: 'service_provider',
    actor: 'CV Logistik Tani',
    description: 'Transportasi dan Logistik',
  },
  {
    email: 'pengering@demo.panenbridge.id',
    role: 'service_provider',
    actor: 'CV Pengering Nusantara',
    description: 'Pengeringan pascapanen',
  },
]
