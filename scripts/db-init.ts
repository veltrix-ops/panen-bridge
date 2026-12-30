/** Init database: jalanin schema.sql + seed.sql. Pakai flag --reset kalau mau drop dan mulai dari nol. */
import 'dotenv/config'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mysql from 'mysql2/promise'
import { resolveMysqlConnectionOptions } from '../server/db/mysql-options'
import { applyDatabaseName, quoteMysqlIdentifier } from '../server/db/sql-script'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  console.error('DATABASE_URL belum diatur. Salin .env.example ke .env lalu jalankan `npm run db:up`.')
  process.exit(1)
}

const reset = process.argv.includes('--reset')

/** Wrapper biar config DB yang salah langsung exit dengan pesan jelas, bukan stack trace. */
function resolveOptions(databaseUrl: string) {
  try {
    return resolveMysqlConnectionOptions(databaseUrl, process.env)
  } catch (error) {
    console.error((error as Error).message)
    process.exit(1)
  }
}

const { database: databaseName, ...connectionOptions } = resolveOptions(databaseUrl)

function readSql(file: string): Promise<string> {
  return readFile(path.join(root, 'database', file), 'utf8')
}

/* validasi nama database dulu sebelum dipakai di query SQL mentah */
try {
  quoteMysqlIdentifier(databaseName)
} catch (error) {
  console.error((error as Error).message)
  process.exit(1)
}

/** multipleStatements dibutuhkan karena file .sql isinya banyak statement */
const connection = await mysql.createConnection({
  ...connectionOptions,
  multipleStatements: true,
})

try {
  if (reset) {
    await connection.query(`DROP DATABASE IF EXISTS ${quoteMysqlIdentifier(databaseName)}`)
    console.log(`Database \`${databaseName}\` dihapus (mode reset).`)
  }

  const [databaseRows] = await connection.query<mysql.RowDataPacket[]>(
    'SHOW DATABASES LIKE ?',
    [databaseName],
  )
  /** kalau database sudah ada, schema jangan bikin CREATE DATABASE lagi */
  const databaseExists = databaseRows.length > 0

  console.log(`Menjalankan database/schema.sql (database \`${databaseName}\`) ...`)
  await connection.query(
    applyDatabaseName(await readSql('schema.sql'), databaseName, {
      createDatabase: !databaseExists,
    }),
  )

  console.log(`Menjalankan database/seed.sql (database \`${databaseName}\`) ...`)
  await connection.query(applyDatabaseName(await readSql('seed.sql'), databaseName))

  /** hitung jumlah data seed buat ringkasan di terminal */
  const quotedDatabase = quoteMysqlIdentifier(databaseName)
  const [userRows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM ${quotedDatabase}.users`,
  )
  const [offerRows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM ${quotedDatabase}.supplier_offers`,
  )
  const [batchRows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM ${quotedDatabase}.supply_batches`,
  )
  const [regionRows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM ${quotedDatabase}.regions`,
  )
  const [assignmentRows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM ${quotedDatabase}.request_service_assignments`,
  )
  const [chatRows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM ${quotedDatabase}.group_chats`,
  )
  const [ratingRows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM ${quotedDatabase}.ratings`,
  )
  const [closedRows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM ${quotedDatabase}.panen_pools WHERE closed_at IS NOT NULL`,
  )

  console.log(
    `Selesai: ${userRows[0]?.total ?? 0} user demo, ${offerRows[0]?.total ?? 0} offer, ${batchRows[0]?.total ?? 0} batch, ` +
      `${regionRows[0]?.total ?? 0} wilayah, ${assignmentRows[0]?.total ?? 0} penugasan, ${chatRows[0]?.total ?? 0} group chat, ` +
      `${ratingRows[0]?.total ?? 0} rating, ${closedRows[0]?.total ?? 0} transaksi tertutup.`,
  )
} finally {
  await connection.end()
}
