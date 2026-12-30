/* Helper buat ganti nama database di script SQL, aman dari injection. */
/* whitelist karakter, karena identifier tidak bisa di-bind sebagai parameter */
const SAFE_IDENTIFIER = /^[A-Za-z0-9_]+$/

export function quoteMysqlIdentifier(name: string): string {
  if (!SAFE_IDENTIFIER.test(name)) {
    throw new Error(
      `Nama database tidak valid: "${name}". Gunakan hanya huruf, angka, dan underscore.`,
    )
  }
  return `\`${name}\``
}

export interface ApplyDatabaseNameOptions {
  /**
   * `false` untuk melewati `CREATE DATABASE` (mis. database sudah ada dan user
   * tidak punya hak CREATE). `USE` tetap diarahkan ke database target.
   */
  createDatabase?: boolean
}

/* tukar nama default "panenbridge" di CREATE DATABASE dan USE ke database target */
export function applyDatabaseName(
  sql: string,
  databaseName: string,
  options: ApplyDatabaseNameOptions = {},
): string {
  const quoted = quoteMysqlIdentifier(databaseName)
  const createDatabase = options.createDatabase !== false
  const withoutCreate = sql.replace(
    /CREATE DATABASE IF NOT EXISTS `?panenbridge`?[^;]*;\s*/i,
    () => (createDatabase ? `CREATE DATABASE IF NOT EXISTS ${quoted};\n\n` : ''),
  )
  return withoutCreate.replace(/USE `?panenbridge`?;/i, () => `USE ${quoted};`)
}
