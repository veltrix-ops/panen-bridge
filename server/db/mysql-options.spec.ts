/** Test parsing DATABASE_URL jadi opsi koneksi MySQL: TLS, public key retrieval, dan env override. */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import {
  isLocalDatabaseHost,
  resolveMysqlConnectionOptions,
  shouldAllowPublicKeyRetrieval,
} from './mysql-options.js'

/* Public key retrieval cuma aman di loopback atau network Docker lokal. */
describe('shouldAllowPublicKeyRetrieval', () => {
  it.each(['localhost', '127.0.0.1', '::1', '[::1]', 'LOCALHOST'])(
    'allows loopback host %s',
    (host) => {
      expect(shouldAllowPublicKeyRetrieval(host)).toBe(true)
    },
  )

  it('allows the Docker Compose database hostname only when enabled', () => {
    expect(shouldAllowPublicKeyRetrieval('db')).toBe(false)
    expect(shouldAllowPublicKeyRetrieval('db', true)).toBe(true)
  })

  it('does not allow public key retrieval for remote hosts', () => {
    expect(shouldAllowPublicKeyRetrieval('db.example.com', true)).toBe(false)
  })
})

describe('isLocalDatabaseHost', () => {
  it('recognizes IPv6 loopback with brackets', () => {
    expect(isLocalDatabaseHost('[::1]')).toBe(true)
  })
})

describe('resolveMysqlConnectionOptions', () => {
  /* Folder temp buat fixture file CA, dibersihin setelah suite selesai. */
  const tempDir = mkdtempSync(path.join(tmpdir(), 'panenbridge-mysql-options-'))
  afterAll(() => rmSync(tempDir, { recursive: true, force: true }))

  it('parses local URLs and keeps public key retrieval enabled without TLS', () => {
    const options = resolveMysqlConnectionOptions(
      'mysql://panen:secret%40x@127.0.0.1:3307/db_demo',
      {},
    )
    expect(options).toEqual({
      host: '127.0.0.1',
      port: 3307,
      user: 'panen',
      password: 'secret@x',
      database: 'db_demo',
      allowPublicKeyRetrieval: true,
    })
  })

  it('uses defaults for port and database name', () => {
    const options = resolveMysqlConnectionOptions('mysql://root:pw@localhost/', {})
    expect(options.port).toBe(3306)
    expect(options.database).toBe('panenbridge')
  })

  it('normalizes IPv6 loopback hosts', () => {
    const options = resolveMysqlConnectionOptions('mysql://root:pw@[::1]:3306/app', {})
    expect(options.host).toBe('::1')
    expect(options.allowPublicKeyRetrieval).toBe(true)
    expect(options.ssl).toBeUndefined()
  })

  it('allows the Docker host `db` without TLS when the Docker network flag is on', () => {
    const options = resolveMysqlConnectionOptions('mysql://user:pw@db:3306/app', {
      DOCKER_MYSQL_NETWORK: 'true',
    })
    expect(options.allowPublicKeyRetrieval).toBe(true)
    expect(options.ssl).toBeUndefined()
  })

  /* Host remote default-nya TLS nyala tapi tanpa verifikasi cert, kecuali CA dikasih. */
  it('enables TLS by default for remote hosts (Railway)', () => {
    const options = resolveMysqlConnectionOptions(
      'mysql://root:pw@sakura.proxy.rlwy.net:58439/railway',
      {},
    )
    expect(options.host).toBe('sakura.proxy.rlwy.net')
    expect(options.port).toBe(58439)
    expect(options.database).toBe('railway')
    expect(options.ssl).toEqual({ rejectUnauthorized: false })
    expect(options.allowPublicKeyRetrieval).toBe(false)
  })

  it('verifies the certificate when MYSQL_SSL_CA is an inline PEM', () => {
    const pem = '-----BEGIN CERTIFICATE-----\nabc\n-----END CERTIFICATE-----'
    const options = resolveMysqlConnectionOptions('mysql://root:pw@db.example.com:3306/app', {
      MYSQL_SSL_CA: pem,
    })
    expect(options.ssl).toEqual({ ca: pem, rejectUnauthorized: true })
  })

  it('reads MYSQL_SSL_CA from a file path and enables TLS on local hosts', () => {
    const pem = '-----BEGIN CERTIFICATE-----\nfile\n-----END CERTIFICATE-----'
    const caPath = path.join(tempDir, 'ca.pem')
    writeFileSync(caPath, pem)
    const options = resolveMysqlConnectionOptions('mysql://root:pw@127.0.0.1:3306/app', {
      MYSQL_SSL_CA: caPath,
    })
    expect(options.ssl).toEqual({ ca: pem, rejectUnauthorized: true })
  })

  it('allows disabling TLS on remote hosts and opting into public key retrieval explicitly', () => {
    const url = 'mysql://root:pw@db.example.com:3306/app'
    expect(resolveMysqlConnectionOptions(url, { MYSQL_SSL: 'false' }).ssl).toBeUndefined()
    expect(
      resolveMysqlConnectionOptions(url, { MYSQL_SSL: 'false' }).allowPublicKeyRetrieval,
    ).toBe(false)
    expect(
      resolveMysqlConnectionOptions(url, {
        MYSQL_SSL: 'false',
        MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL: 'true',
      }).allowPublicKeyRetrieval,
    ).toBe(true)
  })

  it('allows overriding public key retrieval off on localhost', () => {
    const options = resolveMysqlConnectionOptions('mysql://root:pw@localhost:3306/app', {
      MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL: 'false',
    })
    expect(options.allowPublicKeyRetrieval).toBe(false)
  })

  it('can force TLS on local hosts', () => {
    const options = resolveMysqlConnectionOptions('mysql://root:pw@localhost:3306/app', {
      MYSQL_SSL: 'true',
    })
    expect(options.ssl).toEqual({ rejectUnauthorized: false })
  })

  it('rejects invalid SSL and boolean env values', () => {
    expect(() =>
      resolveMysqlConnectionOptions('mysql://root:pw@localhost:3306/app', { MYSQL_SSL: 'mungkin' }),
    ).toThrow(/MYSQL_SSL/)
    expect(() =>
      resolveMysqlConnectionOptions('mysql://root:pw@localhost:3306/app', {
        MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL: 'yakin',
      }),
    ).toThrow(/MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL/)
  })

  it('rejects invalid URLs and unsupported protocols', () => {
    expect(() => resolveMysqlConnectionOptions('bukan-url', {})).toThrow(/DATABASE_URL/)
    expect(() =>
      resolveMysqlConnectionOptions('postgres://user:pw@localhost:5432/app', {}),
    ).toThrow(/Protokol DATABASE_URL/)
  })
})
