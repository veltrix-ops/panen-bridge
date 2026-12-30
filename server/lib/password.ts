// Urusan password pakai Argon2, plain text tidak pernah disimpan.
import { hash, verify } from '@node-rs/argon2'

/** Hash password sebelum masuk DB. */
export function hashPassword(plain: string): Promise<string> {
  return hash(plain)
}

/** Cocokkan password dengan hash. Hash rusak dianggap salah, bukan bikin request crash. */
export async function verifyPassword(hashed: string, plain: string): Promise<boolean> {
  try {
    return await verify(hashed, plain)
  } catch {
    return false
  }
}
