export function shouldAllowPublicKeyRetrieval(
  hostname: string,
  dockerNetworkEnabled = false,
): boolean {
  const normalizedHost = hostname.toLowerCase()
  return (
    normalizedHost === 'localhost' ||
    normalizedHost === '127.0.0.1' ||
    normalizedHost === '::1' ||
    normalizedHost === '[::1]' ||
    (dockerNetworkEnabled && normalizedHost === 'db')
  )
}
