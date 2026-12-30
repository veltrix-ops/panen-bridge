/* Session login berbasis DB: token asli di cookie, di DB cuma hash-nya. */
import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt } from 'drizzle-orm'
import type { SessionUser } from '../../shared/roles.js'
import { db } from '../db/client.js'
import { sessions, users } from '../db/schema.js'

/* session hidup 7 hari */
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000

/* kalau DB bocor, hash ini tidak bisa dipakai login */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/* bikin token random lalu simpan hash-nya */
export async function createSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS)

  await db.insert(sessions).values({
    id: hashToken(token),
    userId,
    expiresAt,
  })

  return { token, expiresAt }
}

/* null kalau token tidak ada, expired, atau akunnya tidak active */
export async function findSessionUser(token: string): Promise<SessionUser | null> {
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      accountStatus: users.accountStatus,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1)

  const row = rows[0]
  if (!row || row.accountStatus !== 'active') return null

  return { id: row.id, name: row.name, email: row.email, role: row.role }
}

/* dipakai saat logout */
export async function deleteSession(token: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.id, hashToken(token)))
}
