import { createHash, randomBytes } from 'node:crypto'
import type { H3Event } from 'h3'
import { prisma } from './prisma'

export const SESSION_COOKIE = 'helora_session'
const DAY = 24 * 60 * 60 * 1000
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')
export const newToken = () => randomBytes(32).toString('base64url')

export async function createSession(event: H3Event, userId: string, activeRoleId: string | null, remember = false) {
  const token = newToken()
  const ttl = remember ? 30 * DAY : DAY
  await prisma.session.create({
    data: {
      userId,
      activeRoleId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + ttl),
      userAgent: getHeader(event, 'user-agent')?.slice(0, 255),
      ipAddress: getRequestIP(event, { xForwardedFor: useRuntimeConfig().trustProxy === 'true' }) ?? null
    }
  })
  setCookie(event, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    ...(remember ? { maxAge: ttl / 1000 } : {})
  })
}

export async function destroySession(event: H3Event) {
  const token = getCookie(event, SESSION_COOKIE)
  if (token) await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } })
  deleteCookie(event, SESSION_COOKIE, { path: '/' })
}
