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
const database = parsed.pathname.replace(/^\//, '') || 'panenbridge'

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

  const [rows] = await connection.query<mysql.RowDataPacket[]>('SHOW DATABASES LIKE ?', [database])
  await connection.end()

  console.log(`MySQL terhubung di ${host}:${port} sebagai '${user}'.`)

  if (rows.length === 0) {
    console.log(`Database '${database}' belum ada. Jalankan: npm run db:init`)
  } else {
    console.log(`Database '${database}' tersedia.`)
  }
} catch (error) {
  console.error(`Tidak dapat terhubung ke MySQL di ${host}:${port}.`)
  console.error('Pastikan server MySQL sudah berjalan dan DATABASE_URL di .env sudah benar.')
  console.error(`Detail: ${(error as Error).message}`)
  process.exitCode = 1
}
