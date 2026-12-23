export type Role = 'buyer' | 'supplier' | 'service_provider' | 'admin'

export interface SessionUser {
  id: string
  name: string
  email: string
  role: Role
}

export const ROLE_LABELS: Record<Role, string> = {
  buyer: 'Pembeli',
  supplier: 'Pemasok',
  service_provider: 'Mitra Layanan',
  admin: 'Admin',
}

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
    description: 'Pembeli — membuat RFQ dan memantau pool',
  },
  {
    email: 'tani.makmur@demo.panenbridge.id',
    role: 'supplier',
    actor: 'Tani Makmur',
    description: 'Pemasok A — kontribusi 500 kg',
  },
  {
    email: 'sejahtera@demo.panenbridge.id',
    role: 'supplier',
    actor: 'Kelompok Tani Sejahtera',
    description: 'Pemasok B — kontribusi 700 kg',
  },
  {
    email: 'agro.mandiri@demo.panenbridge.id',
    role: 'supplier',
    actor: 'Koperasi Agro Mandiri',
    description: 'Pemasok C — kontribusi 800 kg',
  },
  {
    email: 'qc@demo.panenbridge.id',
    role: 'service_provider',
    actor: 'FreshCheck QC Services',
    description: 'Mitra layanan — QC Inspection',
  },
  {
    email: 'hub@demo.panenbridge.id',
    role: 'service_provider',
    actor: 'AgroHub Collection Center',
    description: 'Mitra layanan â€” Collection Hub & Packing',
  },
  {
    email: 'logistik@demo.panenbridge.id',
    role: 'service_provider',
    actor: 'CV Logistik Tani',
    description: 'Mitra layanan - Transportasi & Logistik',
  },
  {
    email: 'pengering@demo.panenbridge.id',
    role: 'service_provider',
    actor: 'CV Pengering Nusantara',
    description: 'Mitra layanan - Pengeringan',
  },
  {
    email: 'admin@demo.panenbridge.id',
    role: 'admin',
    actor: 'Admin PanenBridge',
    description: 'Admin — ringkasan platform (P1)',
  },
]
