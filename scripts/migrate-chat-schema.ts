// Migrasi tambahan untuk fitur chat di DB yang sudah terisi, tanpa drop data.
import 'dotenv/config'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import type { RowDataPacket } from 'mysql2'
import { pool } from '../server/db/client'

// Urutan penting: bikin tabel private chat dulu, baru longgarkan jadi free chat.
const migrationPaths = [
  fileURLToPath(new URL('../database/migrations/20261229_private_chats.sql', import.meta.url)),
  fileURLToPath(new URL('../database/migrations/20261230_free_chats.sql', import.meta.url)),
]

try {
    // Pre-check: tabel dasar harus sudah ada sebelum migrasi jalan.
  const [existingTables] = await pool.query<RowDataPacket[]>(
    `SELECT TABLE_NAME AS tableName
     FROM information_schema.tables
     WHERE table_schema = DATABASE()
       AND table_name IN ('users', 'group_chats')`,
  )
  const tableNames = new Set(existingTables.map((row) => row.tableName))
  if (!tableNames.has('users') || !tableNames.has('group_chats')) {
    throw new Error(
      'Migrasi chat membutuhkan tabel users dan group_chats. Inisialisasi skema dasar terlebih dahulu.',
    )
  }

  for (const migrationPath of migrationPaths) {
        // Split naif per ';' cukup karena file migrasi isinya DDL sederhana.
    const migration = await readFile(migrationPath, 'utf8')
    const statements = migration
      .split(';')
      .map((statement) => statement.trim())
      .filter(Boolean)

    for (const statement of statements) {
      await pool.query(statement)
    }
  }

    // Post-check: pastikan tabel baru benar-benar kebentuk.
  const [createdTables] = await pool.query<RowDataPacket[]>(
    `SELECT TABLE_NAME AS tableName
     FROM information_schema.tables
     WHERE table_schema = DATABASE()
       AND table_name IN ('private_chats', 'private_chat_messages')`,
  )
  const createdTableNames = new Set(createdTables.map((row) => row.tableName))
  if (!createdTableNames.has('private_chats') || !createdTableNames.has('private_chat_messages')) {
    throw new Error('Migrasi chat tidak membuat seluruh tabel yang diperlukan.')
  }

    // Post-check kedua: kolom konteks harus sudah nullable supaya chat bebas bisa dibuat.
  const [nullableColumns] = await pool.query<RowDataPacket[]>(
    `SELECT TABLE_NAME AS tableName, COLUMN_NAME AS columnName, IS_NULLABLE AS isNullable
     FROM information_schema.columns
     WHERE table_schema = DATABASE()
       AND ((table_name = 'group_chats' AND column_name = 'buyer_request_id')
         OR (table_name = 'private_chats' AND column_name = 'group_chat_id'))`,
  )
  const nullableColumnNames = new Set(
    nullableColumns
      .filter((row) => row.isNullable === 'YES')
      .map((row) => `${row.tableName}.${row.columnName}`),
  )
  if (
    !nullableColumnNames.has('group_chats.buyer_request_id') ||
    !nullableColumnNames.has('private_chats.group_chat_id')
  ) {
    throw new Error('Migrasi free chat belum mengubah kolom konteks menjadi opsional.')
  }

  console.log('Migrasi chat berhasil; percakapan dan data yang sudah ada tetap dipertahankan.')
} finally {
  await pool.end()
}
