import 'dotenv/config'
import mysql from 'mysql2/promise'
import { drizzle } from 'drizzle-orm/mysql2'
import * as schema from './schema'
import { shouldAllowPublicKeyRetrieval } from './mysql-options'

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  throw new Error(
    'DATABASE_URL belum diatur. Salin .env.example ke .env lalu jalankan `npm run db:up` dan `npm run db:init`.',
  )
}

const parsed = new URL(databaseUrl)

export const pool = mysql.createPool({
  host: parsed.hostname,
  port: Number(parsed.port || 3306),
  user: decodeURIComponent(parsed.username),
  password: decodeURIComponent(parsed.password),
  allowPublicKeyRetrieval: shouldAllowPublicKeyRetrieval(
    parsed.hostname,
    process.env.DOCKER_MYSQL_NETWORK === 'true',
  ),
  database: parsed.pathname.replace(/^\//, ''),
  waitForConnections: true,
  connectionLimit: 5,
  timezone: 'Z',
})

// Sesi MySQL harus UTC agar cocok dengan `timezone: 'Z'`; tanpa ini kolom TIMESTAMP meleset sebesar offset server.
pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'")
})

export const db = drizzle(pool, { schema, mode: 'default' })
