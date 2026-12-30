/* Mapping tone status ke class Tailwind untuk card. */
import type { StatusTone } from '../../shared/status'

/** Warna container mengikuti warna status agar cepat dibedakan. */
export const TONE_CARD: Record<StatusTone, string> = {
  success: 'border-primary/25 bg-primary-soft/30',
  warning: 'border-warning/40 bg-warning-soft/35',
  danger: 'border-danger/25 bg-danger-soft/30',
  neutral: 'border-border bg-surface',
}

/** Permintaan yang sudah ditutup tampil abu-abu. */
export const CLOSED_CARD = 'border-border-strong bg-surface-muted'
