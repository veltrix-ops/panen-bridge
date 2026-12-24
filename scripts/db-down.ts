import 'dotenv/config'
import mysql from 'mysql2/promise'
import { shouldAllowPublicKeyRetrieval } from '../server/db/mysql-options'

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  console.error('DATABASE_URL belum diatur. Salin .env.example ke .env lalu isi koneksi MySQL.')
  process.exit(1)
}

let parsed: URL
try {
  parsed = new URL(databaseUrl)
} catch {
  console.error('Format DATABASE_URL tidak valid. Contoh: mysql://user:password@127.0.0.1:3306/panenbridge')
  process.exit(1)
}

const host = parsed.hostname
const port = Number(parsed.port || 3306)
const user = decodeURIComponent(parsed.username)
const password = decodeURIComponent(parsed.password)

try {
  const connection = await mysql.createConnection({
    host,
    port,
    user,
    password,
    allowPublicKeyRetrieval: shouldAllowPublicKeyRetrieval(
      host,
      process.env.DOCKER_MYSQL_NETWORK === 'true',
    ),
    connectTimeout: 5000,
  })

  try {
    await connection.query('SHUTDOWN')
    console.log(`Perintah SHUTDOWN dikirim ke MySQL di ${host}:${port}.`)
  } catch (error) {
    const message = (error as Error).message
    if (!/lost connection|shutdown|closed/i.test(message)) throw error
    console.log(`MySQL di ${host}:${port} dihentikan.`)
  } finally {
    await connection.end().catch(() => undefined)
  }
} catch (error) {
  if ((error as NodeJS.ErrnoException).code === 'ECONNREFUSED') {
    console.log(`MySQL tidak berjalan di ${host}:${port}.`)
  } else {
    console.error(`Gagal menghentikan MySQL di ${host}:${port}.`)
    console.error(`Detail: ${(error as Error).message}`)
    process.exitCode = 1
  }
}
