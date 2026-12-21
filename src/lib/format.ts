const numberFormatter = new Intl.NumberFormat('id-ID')

export function formatNumber(value: number): string {
  return numberFormatter.format(value)
}

export function formatKg(value: number): string {
  return `${formatNumber(value)} kg`
}

export function formatPercent(value: number): string {
  return `${formatNumber(value)}%`
}
