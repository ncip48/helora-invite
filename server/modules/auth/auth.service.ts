import type { H3Event } from 'h3'
import { prisma } from '../../utils/prisma'
import { buildAuthUser, type AuthContext } from '../../utils/auth'
import { createSession, hashToken, newToken } from '../../utils/session'
import { dummyHash, hashPassword, verifyPassword } from '../../utils/password'
import type { z } from 'zod'
import type { loginSchema, registerSchema, changePasswordSchema } from '#shared/schemas/auth'

const roleSelect = { id: true, slug: true, name: true } as const

export async function login(event: H3Event, input: z.output<typeof loginSchema>) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true, passwordHash: true, disabledAt: true, roles: { select: { role: { select: roleSelect } } } }
  })
  const valid = await verifyPassword(user?.passwordHash ?? (await dummyHash()), input.password)
  if (!user || !valid || user.disabledAt) throw httpError(401, 'Email atau password salah.')

  const roles = user.roles.map((r) => r.role)
  if (roles.length === 0) throw httpError(403, 'Akun belum memiliki role. Hubungi administrator.')

  // 1 role → langsung aktif. >1 role → user memilih di /select-role.
  const activeRoleId = roles.length === 1 ? roles[0]!.id : null
  await createSession(event, user.id, activeRoleId, input.remember)
  return buildAuthUser(user.id, activeRoleId)
}

export async function register(event: H3Event, input: z.output<typeof registerSchema>) {
  const role = await prisma.role.findUnique({ where: { slug: 'invitation-owner' }, select: { id: true } })
  if (!role) throw httpError(500, 'Konfigurasi sistem belum lengkap.')
  if (await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } })) {
    throw httpError(409, 'Email sudah terdaftar.')
  }
  const user = await prisma.user.create({
    data: { name: input.name, email: input.email, passwordHash: await hashPassword(input.password), roles: { create: { roleId: role.id } } },
    select: { id: true }
  })
  await createSession(event, user.id, role.id)
  return buildAuthUser(user.id, role.id)
}

export async function switchRole(ctx: AuthContext, roleId: string) {
  // Hanya role yang benar-benar dimiliki user yang boleh aktif.
  const owned = await prisma.userRole.findUnique({ where: { userId_roleId: { userId: ctx.user.id, roleId } }, select: { roleId: true } })
  if (!owned) throw forbidden()
  await prisma.session.update({ where: { id: ctx.sessionId }, data: { activeRoleId: roleId } })
  return buildAuthUser(ctx.user.id, roleId)
}

export async function updateProfile(ctx: AuthContext, name: string) {
  await prisma.user.update({ where: { id: ctx.user.id }, data: { name } })
  return buildAuthUser(ctx.user.id, ctx.activeRole?.id ?? null)
}

export async function changePassword(ctx: AuthContext, input: z.output<typeof changePasswordSchema>) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: ctx.user.id }, select: { passwordHash: true } })
  if (!(await verifyPassword(user.passwordHash, input.currentPassword))) {
    throw createError({ statusCode: 422, statusMessage: 'Data tidak valid.', message: 'Data tidak valid.', data: { fieldErrors: { currentPassword: ['Password saat ini salah.'] } } })
  }
  const passwordHash = await hashPassword(input.newPassword)
  await prisma.$transaction([
    prisma.user.update({ where: { id: ctx.user.id }, data: { passwordHash } }),
    // Sesi lain dicabut; sesi saat ini tetap aktif.
    prisma.session.deleteMany({ where: { userId: ctx.user.id, id: { not: ctx.sessionId } } })
  ])
}

const RESET_TTL_MS = 60 * 60 * 1000

/** Selalu sukses dari sisi pemanggil agar tidak membocorkan email terdaftar. */
export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, disabledAt: true } })
  if (!user || user.disabledAt) return
  const token = newToken()
  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } }),
    prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + RESET_TTL_MS) } })
  ])
  // TODO(email): kirim lewat Resend. Tautan hanya dicetak di development, tidak pernah di production.
  if (process.env.NODE_ENV !== 'production') {
    console.info(`[dev] Tautan reset password: ${useRuntimeConfig().public.siteUrl}/reset-password?token=${token}`)
  }
}

export async function resetPassword(token: string, password: string) {
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashToken(token) } })
  if (!record || record.usedAt || record.expiresAt < new Date()) throw httpError(400, 'Tautan reset tidak valid atau sudah kedaluwarsa.')
  const passwordHash = await hashPassword(password)
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.session.deleteMany({ where: { userId: record.userId } })
  ])
}
