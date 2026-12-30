/** Test rewrite nama database di script SQL sebelum dieksekusi (misal buat Railway). */
import { describe, expect, it } from 'vitest'
import { applyDatabaseName, quoteMysqlIdentifier } from './sql-script.js'

/* Mini schema buat fixture. */
const SCHEMA_FIXTURE = `-- komentar
CREATE DATABASE IF NOT EXISTS panenbridge
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE panenbridge;

CREATE TABLE users (email VARCHAR(255));
`

describe('quoteMysqlIdentifier', () => {
  it('wraps safe names in backticks', () => {
    expect(quoteMysqlIdentifier('railway')).toBe('`railway`')
    expect(quoteMysqlIdentifier('panen_bridge_2')).toBe('`panen_bridge_2`')
  })

  /* Nama database masuk ke SQL mentah, jadi input aneh wajib ditolak (anti injection). */
  it.each(['bad-name', 'db name', 'x`; DROP DATABASE y', ''])('rejects unsafe name %j', (name) => {
    expect(() => quoteMysqlIdentifier(name)).toThrow(/Nama database tidak valid/)
  })
})

describe('applyDatabaseName', () => {
  it('points CREATE DATABASE and USE at the configured database', () => {
    const result = applyDatabaseName(SCHEMA_FIXTURE, 'railway')
    expect(result).toContain('CREATE DATABASE IF NOT EXISTS `railway`;')
    expect(result).toContain('USE `railway`;')
    expect(result).not.toMatch(/panenbridge/)
  })

  it('keeps the same output when the target database is panenbridge', () => {
    const result = applyDatabaseName('USE panenbridge;\n', 'panenbridge')
    expect(result).toBe('USE `panenbridge`;\n')
  })

  it('removes CREATE DATABASE when createDatabase is false but keeps USE', () => {
    const result = applyDatabaseName(SCHEMA_FIXTURE, 'railway', { createDatabase: false })
    expect(result).not.toContain('CREATE DATABASE')
    expect(result).not.toContain('CHARACTER SET')
    expect(result).toContain('USE `railway`;')
  })

  /* Replace cuma boleh kena statement database, bukan domain email di seed. */
  it('does not touch email addresses or other occurrences of panenbridge', () => {
    const seed = `USE panenbridge;
INSERT INTO users (email) VALUES ('buyer@demo.panenbridge.id');
`
    const result = applyDatabaseName(seed, 'railway')
    expect(result).toContain("('buyer@demo.panenbridge.id')")
    expect(result).toContain('USE `railway`;')
  })

  it('throws for unsafe database names', () => {
    expect(() => applyDatabaseName(SCHEMA_FIXTURE, 'railway; DROP DATABASE x')).toThrow(
      /Nama database tidak valid/,
    )
  })
})
