/** Health check MySQL: cek koneksi dan apakah database-nya sudah ada. Gak mengubah apa pun. */
import 'dotenv/config'
import mysql from 'mysql2/promise'
import { resolveMysqlConnectionOptions } from '../server/db/mysql-options'

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  console.error('DATABASE_URL belum diatur. Salin .env.example ke .env lalu isi koneksi MySQL.')
  process.exit(1)
}

function resolveOptions(databaseUrl: string) {
  try {
    return resolveMysqlConnectionOptions(databaseUrl, process.env)
  } catch (error) {
    console.error((error as Error).message)
    process.exit(1)
  }
}

const options = resolveOptions(databaseUrl)
const { host, port, user, database } = options
const tlsActive = Boolean(options.ssl)

/* timeout pendek biar gak nunggu lama kalau server MySQL mati */
try {
  const connection = await mysql.createConnection({
    ...options,
    connectTimeout: 5000,
  })

  const [rows] = await connection.query<mysql.RowDataPacket[]>('SHOW DATABASES LIKE ?', [database])
  await connection.end()

  console.log(
    `MySQL terhubung di ${host}:${port} sebagai '${user}' (${tlsActive ? 'TLS' : 'tanpa TLS'}).`,
  )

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
