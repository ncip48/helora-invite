import argon2 from 'argon2'

export const hashPassword = (plain: string) => argon2.hash(plain, { type: argon2.argon2id })

export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try { return await argon2.verify(hash, plain) } catch { return false }
}

let dummy: Promise<string> | undefined
/** Hash palsu agar waktu respons login sama baik email ada maupun tidak (anti user-enumeration via timing). */
export const dummyHash = () => (dummy ??= hashPassword('helora-dummy-password-1'))
