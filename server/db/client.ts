import 'dotenv/config'
import mysql from 'mysql2/promise'
import { drizzle } from 'drizzle-orm/mysql2'
import * as schema from './schema'
import { resolveMysqlConnectionOptions } from './mysql-options'

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  throw new Error(
    'DATABASE_URL belum diatur. Salin .env.example ke .env lalu jalankan `npm run db:up` dan `npm run db:init`.',
  )
}

export const pool = mysql.createPool({
  ...resolveMysqlConnectionOptions(databaseUrl, process.env),
  waitForConnections: true,
  connectionLimit: 5,
  timezone: 'Z',
})

// Sesi MySQL harus UTC agar cocok dengan `timezone: 'Z'`; tanpa ini kolom TIMESTAMP meleset sebesar offset server.
pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'")
})

export const db = drizzle(pool, { schema, mode: 'default' })
