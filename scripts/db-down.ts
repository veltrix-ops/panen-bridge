// Matikan MySQL lokal lewat query SHUTDOWN, pakai koneksi dari DATABASE_URL.
import 'dotenv/config'
import mysql from 'mysql2/promise'
import { resolveMysqlConnectionOptions } from '../server/db/mysql-options'

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  console.error('DATABASE_URL belum diatur. Salin .env.example ke .env lalu isi koneksi MySQL.')
  process.exit(1)
}

// Parse URL koneksi; kalau format salah langsung exit dengan pesan yang kebaca.
function resolveOptions(databaseUrl: string) {
  try {
    return resolveMysqlConnectionOptions(databaseUrl, process.env)
  } catch (error) {
    console.error((error as Error).message)
    process.exit(1)
  }
}

const options = resolveOptions(databaseUrl)
const { host, port } = options

try {
  // database sengaja dikosongkan: yang dimatikan server-nya, bukan satu schema.
  const connection = await mysql.createConnection({
    ...options,
    database: undefined,
    connectTimeout: 5000,
  })

  try {
    await connection.query('SHUTDOWN')
    console.log(`Perintah SHUTDOWN dikirim ke MySQL di ${host}:${port}.`)
  } catch (error) {
    const message = (error as Error).message
    // Koneksi putus setelah SHUTDOWN itu wajar (tandanya server beneran mati), jadi bukan error.
    if (!/lost connection|shutdown|closed/i.test(message)) throw error
    console.log(`MySQL di ${host}:${port} dihentikan.`)
  } finally {
    await connection.end().catch(() => undefined)
  }
} catch (error) {
  // Ditolak = memang sudah mati, anggap sukses.
  if ((error as NodeJS.ErrnoException).code === 'ECONNREFUSED') {
    console.log(`MySQL tidak berjalan di ${host}:${port}.`)
  } else {
    console.error(`Gagal menghentikan MySQL di ${host}:${port}.`)
    console.error(`Detail: ${(error as Error).message}`)
    process.exitCode = 1
  }
}
