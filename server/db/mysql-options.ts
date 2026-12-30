/* Racik opsi koneksi MySQL (host, TLS, public key retrieval) dari DATABASE_URL + env. */
import { readFileSync } from 'node:fs'

export interface MysqlEnvironment {
  DOCKER_MYSQL_NETWORK?: string
  MYSQL_SSL?: string
  MYSQL_SSL_CA?: string
  MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL?: string
}

export interface MysqlSslOptions {
  rejectUnauthorized: boolean
  ca?: string
}

export interface MysqlConnectionOptions {
  host: string
  port: number
  user: string
  password: string
  database: string
  allowPublicKeyRetrieval: boolean
  ssl?: MysqlSslOptions
}

const DEFAULT_DATABASE = 'panenbridge'
const DEFAULT_PORT = 3306

/* rapikan hostname, termasuk buang kurung siku IPv6 */
export function normalizeHostname(hostname: string): string {
  const normalized = hostname.trim().toLowerCase()
  if (normalized.startsWith('[') && normalized.endsWith(']')) {
    return normalized.slice(1, -1)
  }
  return normalized
}

/* host "db" cuma dianggap lokal kalau memang jalan di network Docker */
export function isLocalDatabaseHost(hostname: string, dockerNetworkEnabled = false): boolean {
  const normalized = normalizeHostname(hostname)
  return (
    normalized === 'localhost' ||
    normalized === '127.0.0.1' ||
    normalized === '::1' ||
    (dockerNetworkEnabled && normalized === 'db')
  )
}

export function shouldAllowPublicKeyRetrieval(
  hostname: string,
  dockerNetworkEnabled = false,
): boolean {
  return isLocalDatabaseHost(hostname, dockerNetworkEnabled)
}

/* parse flag env; kosong = undefined (pakai default), nilai ngaco langsung error */
function parseBooleanFlag(name: string, value: string | undefined): boolean | undefined {
  if (value === undefined || value.trim() === '') return undefined
  const normalized = value.trim().toLowerCase()
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true
  if (['false', '0', 'no', 'off'].includes(normalized)) return false
  throw new Error(`${name} harus bernilai true atau false (diterima: "${value}").`)
}

type SslMode = 'auto' | 'enabled' | 'disabled'

function parseSslMode(value: string | undefined): SslMode {
  if (value === undefined || value.trim() === '') return 'auto'
  const normalized = value.trim().toLowerCase()
  if (normalized === 'auto') return 'auto'
  if (['true', '1', 'yes', 'on', 'require', 'required'].includes(normalized)) return 'enabled'
  if (['false', '0', 'no', 'off', 'disable', 'disabled'].includes(normalized)) return 'disabled'
  throw new Error(`MYSQL_SSL harus bernilai auto, true, atau false (diterima: "${value}").`)
}

/* boleh isi PEM langsung atau path ke file CA */
function loadSslCa(value: string): string {
  const trimmed = value.trim()
  if (trimmed.includes('-----BEGIN')) return trimmed
  try {
    return readFileSync(trimmed, 'utf8')
  } catch {
    throw new Error(`MYSQL_SSL_CA tidak dapat dibaca sebagai file maupun isi PEM: "${trimmed}".`)
  }
}

/* auto: TLS nyala buat host remote atau kalau CA dikasih */
export function resolveMysqlSsl(
  hostname: string,
  env: MysqlEnvironment = process.env,
): MysqlSslOptions | undefined {
  const mode = parseSslMode(env.MYSQL_SSL)
  const caValue = env.MYSQL_SSL_CA?.trim()
  const isLocal = isLocalDatabaseHost(hostname, env.DOCKER_MYSQL_NETWORK === 'true')
  const useTls =
    mode === 'enabled' || (mode === 'auto' && (!isLocal || Boolean(caValue)))

  if (!useTls) return undefined
  if (caValue) return { ca: loadSslCa(caValue), rejectUnauthorized: true }
  // Sertifikat server MySQL kelola sendiri (mis. Railway) umumnya self-signed; koneksi tetap terenkripsi.
  return { rejectUnauthorized: false }
}

/* env override menang; kalau kosong cuma diizinkan buat DB lokal */
export function resolveAllowPublicKeyRetrieval(
  hostname: string,
  env: MysqlEnvironment = process.env,
): boolean {
  const override = parseBooleanFlag(
    'MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL',
    env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL,
  )
  if (override !== undefined) return override
  return shouldAllowPublicKeyRetrieval(hostname, env.DOCKER_MYSQL_NETWORK === 'true')
}

/* pintu utama: URL string jadi object opsi siap dipakai driver */
export function resolveMysqlConnectionOptions(
  databaseUrl: string,
  env: MysqlEnvironment = process.env,
): MysqlConnectionOptions {
  let parsed: URL
  try {
    parsed = new URL(databaseUrl)
  } catch {
    throw new Error(
      'Format DATABASE_URL tidak valid. Contoh: mysql://user:password@127.0.0.1:3306/panenbridge',
    )
  }

  if (parsed.protocol !== 'mysql:' && parsed.protocol !== 'mysql2:') {
    throw new Error(
      `Protokol DATABASE_URL tidak didukung: "${parsed.protocol}". Gunakan mysql://user:password@host:port/database`,
    )
  }

  const host = normalizeHostname(parsed.hostname)
  if (!host) {
    throw new Error('Host pada DATABASE_URL kosong.')
  }

  const database = decodeURIComponent(parsed.pathname.replace(/^\//, '')) || DEFAULT_DATABASE
  const ssl = resolveMysqlSsl(host, env)

  return {
    host,
    port: Number(parsed.port || DEFAULT_PORT),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database,
    allowPublicKeyRetrieval: resolveAllowPublicKeyRetrieval(host, env),
    ...(ssl ? { ssl } : {}),
  }
}
