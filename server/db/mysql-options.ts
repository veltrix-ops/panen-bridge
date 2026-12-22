export function isLoopbackHost(hostname: string): boolean {
  const normalizedHost = hostname.toLowerCase()
  return (
    normalizedHost === 'localhost' ||
    normalizedHost === '127.0.0.1' ||
    normalizedHost === '::1' ||
    normalizedHost === '[::1]'
  )
}
