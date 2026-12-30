/** Merapikan nomor saat diketik: hanya angka (dan + di depan), dipisah tanda hubung. */
export function formatPhone(value: string): string {
  const plus = value.trim().startsWith('+')
  const digits = value.replace(/\D/g, '').slice(0, 15)
  if (!digits) return plus ? '+' : ''
  /** potong digit sesuai ukuran grup, sisanya jadi grup terakhir */
  const groups = (text: string, sizes: number[]) => {
    const parts: string[] = []
    let rest = text
    for (const size of sizes) {
      if (!rest) break
      parts.push(rest.slice(0, size))
      rest = rest.slice(size)
    }
    if (rest) parts.push(rest)
    return parts.join('-')
  }
  if (!plus) return groups(digits, [4, 4, 4])
  if (digits.startsWith('62') && digits.length > 2) return `+62 ${groups(digits.slice(2), [3, 4, 4])}`
  return `+${groups(digits, [4, 4, 4])}`
}
