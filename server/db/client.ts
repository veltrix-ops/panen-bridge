// Pintu tunggal ke MySQL: pool koneksi + instance Drizzle, dibuat lazy.
import mysql from 'mysql2/promise'
import { drizzle } from 'drizzle-orm/mysql2'
import * as schema from './schema.js'
import { resolveMysqlConnectionOptions } from './mysql-options.js'

/** Ukuran pool dari env, default 5 (aman untuk serverless). Nilai ngawur langsung ditolak. */
function connectionLimit(): number {
  const raw = process.env.MYSQL_CONNECTION_LIMIT
  if (raw === undefined || raw.trim() === '') return 5
  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`MYSQL_CONNECTION_LIMIT harus bilangan bulat positif (diterima: "${raw}").`)
  }
  return parsed
}

/** Rakit pool baru dari DATABASE_URL, plus paksa sesi ke UTC. */
function createPool(): mysql.Pool {
  const databaseUrl = process.env.DATABASE_URL

  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL belum diatur. Salin .env.example ke .env lalu jalankan `npm run db:up` dan `npm run db:init`.',
    )
  }

  const pool = mysql.createPool({
    ...resolveMysqlConnectionOptions(databaseUrl, process.env),
    waitForConnections: true,
    connectionLimit: connectionLimit(),
    timezone: 'Z',
  })

  // Sesi MySQL harus UTC agar cocok dengan `timezone: 'Z'`; tanpa ini kolom TIMESTAMP meleset sebesar offset server.
  pool.on('connection', (connection) => {
    connection.query("SET time_zone = '+00:00'")
  })

  return pool
}

/** Bungkus pool dengan Drizzle supaya query-nya type-safe sesuai schema. */
function createDb(pool: mysql.Pool) {
  return drizzle(pool, { schema, mode: 'default' })
}

type Database = ReturnType<typeof createDb>

// Singleton per proses: satu pool dipakai rame-rame.
let poolInstance: mysql.Pool | null = null
let dbInstance: Database | null = null

export function getPool(): mysql.Pool {
  if (!poolInstance) poolInstance = createPool()
  return poolInstance
}

export function getDb(): Database {
  if (!dbInstance) dbInstance = createDb(getPool())
  return dbInstance
}

// Proxy yang baru resolve objek aslinya saat properti disentuh. bind() menjaga `this` method tetap benar.
function lazyProxy<T extends object>(resolve: () => T): T {
  return new Proxy({} as T, {
    get(_target, property) {
      const target = resolve()
      const value = Reflect.get(target, property, target)
      return typeof value === 'function' ? value.bind(target) : value
    },
  })
}

// Pool dan db baru dibuat saat pertama kali dipakai, bukan saat modul diimpor.
// Dengan begitu /api/health tetap hidup meski konfigurasi database bermasalah,
// dan error konfigurasi hanya muncul di endpoint yang memang membutuhkan database.
export const pool = lazyProxy(getPool)
export const db = lazyProxy(getDb)
