import 'dotenv/config'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mysql from 'mysql2/promise'
import { shouldAllowPublicKeyRetrieval } from '../server/db/mysql-options'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  console.error('DATABASE_URL belum diatur. Salin .env.example ke .env lalu jalankan `npm run db:up`.')
  process.exit(1)
}

const url = new URL(databaseUrl)
const databaseName = url.pathname.replace(/^\//, '') || 'panenbridge'
const reset = process.argv.includes('--reset')

function readSql(file: string): Promise<string> {
  return readFile(path.join(root, 'database', file), 'utf8')
}

const connection = await mysql.createConnection({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  allowPublicKeyRetrieval: shouldAllowPublicKeyRetrieval(
    url.hostname,
    process.env.DOCKER_MYSQL_NETWORK === 'true',
  ),
  multipleStatements: true,
})

try {
  if (reset) {
    await connection.query(`DROP DATABASE IF EXISTS \`${databaseName}\``)
    console.log(`Database \`${databaseName}\` dihapus (mode reset).`)
  }

  console.log('Menjalankan database/schema.sql ...')
  await connection.query(await readSql('schema.sql'))

  console.log('Menjalankan database/seed.sql ...')
  await connection.query(await readSql('seed.sql'))

  const [userRows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM \`${databaseName}\`.users`,
  )
  const [offerRows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM \`${databaseName}\`.supplier_offers`,
  )
  const [batchRows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM \`${databaseName}\`.supply_batches`,
  )
  const [regionRows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM \`${databaseName}\`.regions`,
  )
  const [assignmentRows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM \`${databaseName}\`.request_service_assignments`,
  )
  const [chatRows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM \`${databaseName}\`.group_chats`,
  )
  const [ratingRows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM \`${databaseName}\`.ratings`,
  )
  const [closedRows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM \`${databaseName}\`.panen_pools WHERE closed_at IS NOT NULL`,
  )

  console.log(
    `Selesai: ${userRows[0]?.total ?? 0} user demo, ${offerRows[0]?.total ?? 0} offer, ${batchRows[0]?.total ?? 0} batch, ` +
      `${regionRows[0]?.total ?? 0} wilayah, ${assignmentRows[0]?.total ?? 0} penugasan, ${chatRows[0]?.total ?? 0} group chat, ` +
      `${ratingRows[0]?.total ?? 0} rating, ${closedRows[0]?.total ?? 0} transaksi tertutup.`,
  )
} finally {
  await connection.end()
}
